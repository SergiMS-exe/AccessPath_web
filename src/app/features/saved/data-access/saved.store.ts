import { isPlatformBrowser } from '@angular/common';
import { Injectable, PLATFORM_ID, computed, effect, inject, signal } from '@angular/core';

import { AuthStore } from '../../../core/auth/auth.store';
import { NavigationCountsService } from '../../../core/layout/navigation-counts.service';
import { apiErrorMessage } from '../../../core/http/api-error';
import { ToastService } from '../../../core/ui/toast.service';
import { findDemoPlace, SavedHttp, type Collection, type Place } from '../../places';

interface SavedSnapshot {
  readonly place: Place;
  readonly savedAt: string;
}

/**
 * Sitios guardados. Usa las colecciones del backend cuando hay sesión real;
 * en modo demo / sin red mantiene una lista local por usuario, de modo que la
 * web sigue siendo usable y nunca pierde lo que el usuario marcó.
 */
@Injectable({ providedIn: 'root' })
export class SavedStore {
  private readonly auth = inject(AuthStore);
  private readonly http = inject(SavedHttp);
  private readonly toasts = inject(ToastService);
  private readonly counts = inject(NavigationCountsService);
  private readonly isBrowser = isPlatformBrowser(inject(PLATFORM_ID));

  private readonly _snapshots = signal<readonly SavedSnapshot[]>([]);
  private readonly _collections = signal<readonly Collection[]>([]);
  private readonly _activeCollectionId = signal<number | null>(null);
  private readonly _loading = signal(false);
  private readonly _offline = signal(false);
  private loadedFor: string | null = null;

  readonly collections = this._collections.asReadonly();
  readonly activeCollectionId = this._activeCollectionId.asReadonly();
  readonly loading = this._loading.asReadonly();
  readonly offline = this._offline.asReadonly();
  readonly places = computed(() => this._snapshots().map((snapshot) => snapshot.place));
  readonly count = computed(() => this._snapshots().length);
  readonly isEmpty = computed(() => !this._loading() && this._snapshots().length === 0);

  readonly activeCollection = computed(
    () =>
      this._collections().find((collection) => collection.id === this._activeCollectionId()) ??
      this._collections()[0] ??
      null,
  );

  constructor() {
    effect(() => this.counts.setSaved(this._snapshots().length));

    // Al entrar/salir de una cuenta, recarga la lista correcta.
    effect(() => {
      const user = this.auth.user();
      const demo = this.auth.isDemo();
      const key = user ? `user-${user.id}` : demo ? 'demo' : 'guest';
      if (key !== this.loadedFor) {
        void this.refresh();
      }
    });
  }

  isSaved(placeId: string): boolean {
    return this._snapshots().some((snapshot) => snapshot.place.id === placeId);
  }

  async refresh(): Promise<void> {
    const user = this.auth.user();
    if (user) {
      this.adoptGuestSnapshots();
    }
    const demo = this.auth.isDemo();
    this.loadedFor = user ? `user-${user.id}` : demo ? 'demo' : 'guest';

    const local = this.readLocal();
    if (!user || demo) {
      this._snapshots.set(local);
      this._collections.set([]);
      this._activeCollectionId.set(null);
      this._offline.set(true);
      return;
    }

    this._loading.set(true);
    try {
      let collections = await this.http.listCollections(user.id);
      if (collections.length === 0) {
        this._snapshots.set(local);
        this._collections.set([]);
        this._activeCollectionId.set(null);
        this._offline.set(false);
        return;
      }
      const active = collections.find((collection) => collection.isDefault) ?? collections[0];
      const remote = await this.http.places(active.id);
      const merged = mergeSnapshots(remote, local);
      this._snapshots.set(merged);
      this._collections.set(collections);
      this._activeCollectionId.set(active.id);
      this._offline.set(false);
      this.writeLocal(merged);
    } catch (error) {
      this._snapshots.set(local);
      this._collections.set([]);
      this._activeCollectionId.set(null);
      this._offline.set(true);
      if (local.length === 0) {
        this.toasts.error(apiErrorMessage(error, 'No se pudieron cargar tus sitios guardados.'));
      }
    } finally {
      this._loading.set(false);
    }
  }

  async toggle(place: Place): Promise<boolean> {
    if (this.isSaved(place.id)) {
      await this.remove(place.id);
      return false;
    }
    await this.save(place);
    return true;
  }

  async save(place: Place): Promise<void> {
    if (this.isSaved(place.id)) {
      return;
    }
    const snapshot: SavedSnapshot = { place, savedAt: new Date().toISOString() };
    const next = [snapshot, ...this._snapshots()];
    this._snapshots.set(next);
    this.writeLocal(next);

    const user = this.auth.user();
    if (!user || this.auth.isDemo()) {
      return;
    }

    try {
      const collection = await this.ensureCollection(user.id);
      await this.http.addPlace(collection.id, place.id);
    } catch (error) {
      // Mantenemos el guardado local: no perdemos la intención del usuario.
      this.toasts.show('Guardado en este navegador; el servidor no respondió.');
      console.warn('No se pudo sincronizar el sitio guardado', error);
    }
  }

  async remove(placeId: string): Promise<void> {
    const previous = this._snapshots();
    const next = previous.filter((snapshot) => snapshot.place.id !== placeId);
    this._snapshots.set(next);
    this.writeLocal(next);

    const user = this.auth.user();
    const collection = this.activeCollection();
    if (!user || this.auth.isDemo() || !collection) {
      return;
    }
    try {
      await this.http.removePlace(collection.id, placeId);
    } catch (error) {
      this.toasts.error(apiErrorMessage(error, 'No se pudo quitar el sitio.'));
    }
  }

  async selectCollection(id: number): Promise<void> {
    const collection = this._collections().find((item) => item.id === id);
    if (!collection) {
      return;
    }
    this._activeCollectionId.set(id);
    const user = this.auth.user();
    if (!user || this.auth.isDemo()) {
      return;
    }
    this._loading.set(true);
    try {
      const remote = await this.http.places(id);
      this._snapshots.set(mergeSnapshots(remote, this.readLocal()));
      this.writeLocal(this._snapshots());
    } catch (error) {
      this.toasts.error(apiErrorMessage(error, 'No se pudo abrir la lista.'));
    } finally {
      this._loading.set(false);
    }
  }

  async createCollection(name: string): Promise<void> {
    const user = this.auth.user();
    const trimmed = name.trim();
    if (!user || this.auth.isDemo() || !trimmed) {
      this.toasts.show('Inicia sesión para crear listas.');
      return;
    }
    try {
      const collection = await this.http.createCollection(user.id, trimmed);
      this._collections.update((collections) => [...collections, collection]);
      this._activeCollectionId.set(collection.id);
      this._snapshots.set([]);
      this.toasts.show(`Lista «${trimmed}» creada.`);
    } catch (error) {
      this.toasts.error(apiErrorMessage(error, 'No se pudo crear la lista.'));
    }
  }

  private async ensureCollection(userId: number): Promise<Collection> {
    const existing = this.activeCollection();
    if (existing) {
      return existing;
    }
    const created = await this.http.createCollection(userId, 'Sitios guardados', true);
    this._collections.set([created]);
    this._activeCollectionId.set(created.id);
    return created;
  }

  private storageKey(): string {
    const user = this.auth.user();
    if (user) {
      return `ap_saved_user_${user.id}`;
    }
    return this.auth.isDemo() ? 'ap_saved_demo' : 'ap_saved_guest';
  }

  /** Al iniciar sesión, recupera lo que el usuario guardó como invitado. */
  private adoptGuestSnapshots(): void {
    const guest = this.readFrom('ap_saved_guest');
    if (guest.length === 0) {
      return;
    }
    const current = this.readFrom(this.storageKey());
    const merged = [...current];
    for (const snapshot of guest) {
      if (!merged.some((item) => item.place.id === snapshot.place.id)) {
        merged.push(snapshot);
      }
    }
    this.writeLocal(merged);
    if (this.isBrowser) {
      localStorage.removeItem('ap_saved_guest');
    }
  }

  private readLocal(): SavedSnapshot[] {
    return this.readFrom(this.storageKey());
  }

  private readFrom(key: string): SavedSnapshot[] {
    if (!this.isBrowser) {
      return [];
    }
    try {
      const raw = localStorage.getItem(key);
      if (!raw) {
        return [];
      }
      const parsed = JSON.parse(raw) as SavedSnapshot[];
      if (!Array.isArray(parsed)) {
        return [];
      }
      return parsed
        .filter((item) => item?.place?.id)
        .map((item) => {
          const demo = findDemoPlace(item.place.id);
          return {
            ...item,
            place: demo
              ? {
                  ...demo,
                  ...item.place,
                  category: item.place.category === 'other' ? demo.category : item.place.category,
                  overallState: item.place.overallState ?? demo.overallState,
                }
              : item.place,
          };
        });
    } catch {
      return [];
    }
  }

  private writeLocal(snapshots: readonly SavedSnapshot[]): void {
    if (!this.isBrowser) {
      return;
    }
    localStorage.setItem(this.storageKey(), JSON.stringify(snapshots));
  }
}

function mergeSnapshots(
  remote: readonly Place[],
  local: readonly SavedSnapshot[],
): SavedSnapshot[] {
  const byId = new Map(local.map((snapshot) => [snapshot.place.id, snapshot]));
  return remote.map((place) => {
    const cached = byId.get(place.id);
    return {
      place: {
        ...place,
        category: cached?.place.category ?? place.category,
        overallState:
          place.overallState !== 'no_data'
            ? place.overallState
            : (cached?.place.overallState ?? place.overallState),
        dimensions:
          place.dimensions.length > 0 ? place.dimensions : (cached?.place.dimensions ?? []),
      },
      savedAt: cached?.savedAt ?? new Date().toISOString(),
    };
  });
}
