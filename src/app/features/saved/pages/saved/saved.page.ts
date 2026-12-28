import {
  ChangeDetectionStrategy,
  Component,
  computed,
  effect,
  inject,
  signal,
  untracked,
} from '@angular/core';
import { RouterLink } from '@angular/router';

import { SavedStore } from '../../data-access/saved.store';
import { AuthStore } from '../../../../core/auth/auth.store';
import { ToastService } from '../../../../core/ui/toast.service';
import { MobileHeader } from '../../../../core/layout/mobile-header/mobile-header';
import { Button } from '../../../../shared/ui/button/button';
import { Icon } from '../../../../shared/ui/icon/icon';
import { EmptyState } from '../../../../shared/ui/empty-state/empty-state';
import { Modal } from '../../../../shared/ui/modal/modal';
import { delayedLoading } from '../../../../shared/ui/skeleton/loading-state';
import { Skeleton } from '../../../../shared/ui/skeleton/skeleton';
import { TextField } from '../../../../shared/ui/text-field/text-field';
import {
  AccessibilityChip,
  FitBadge,
  FitStore,
  PLACE_CATEGORY_META,
  type Place,
} from '../../../places';

/**
 * Sitios guardados: colecciones del backend y fallback local. En móvil es una
 * lista apilada; en escritorio, una rejilla de tarjetas con colecciones.
 */
@Component({
  selector: 'app-saved-page',
  imports: [
    RouterLink,
    MobileHeader,
    Button,
    Icon,
    EmptyState,
    Modal,
    Skeleton,
    TextField,
    AccessibilityChip,
    FitBadge,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <p class="sr-only" role="status" aria-live="polite" aria-atomic="true">
      {{ loadingStatus() }}
    </p>
    <app-mobile-header title="Sitios guardados" [subtitle]="countLabel()">
      @if (canCreate()) {
        <button
          type="button"
          class="grid size-11 place-items-center rounded-full text-primary hover:bg-surface-variant"
          aria-label="Nueva colección"
          (click)="showCreate.set(true)"
        >
          <app-icon name="create_new_folder" [size]="23" />
        </button>
      }
    </app-mobile-header>

    <div
      class="mx-auto w-full max-w-page px-4 pb-12 lg:px-8 lg:py-8"
      [attr.aria-busy]="store.loading() || loadingSkeleton() ? 'true' : 'false'"
    >
      <!-- Cabecera escritorio -->
      <header class="mb-6 hidden items-end justify-between gap-4 lg:flex">
        <div>
          <h1 class="text-[28px] font-semibold tracking-tight text-ink">Sitios guardados</h1>
          <p class="mt-1 text-[14px] text-ink-2">
            Tus lugares de confianza para volver cuando los necesites.
          </p>
        </div>
        <div class="flex items-center gap-3">
          <span
            class="rounded-full bg-surface px-3 py-1.5 text-[12px] font-semibold text-ink-2 shadow-e1"
          >
            {{ countLabel() }}
          </span>
          @if (canCreate()) {
            <app-button icon="create_new_folder" variant="surface" (click)="showCreate.set(true)">
              Nueva colección
            </app-button>
          }
        </div>
      </header>

      @if (store.offline() && store.count() > 0) {
        <div
          class="mb-4 flex items-start gap-2 rounded-xl bg-surface-variant px-4 py-2.5 text-[12px] leading-relaxed text-ink-2"
        >
          <app-icon name="cloud_off" [size]="18" class="mt-0.5" />
          @if (auth.isDemo()) {
            Estás en modo demo: estos sitios se guardan solo en este navegador.
          } @else {
            Guardado en este navegador. Inicia sesión con el servidor para sincronizarlo en todos
            tus dispositivos.
          }
        </div>
      }

      @if (store.collections().length > 1) {
        <div
          class="mb-5 flex gap-2 overflow-x-auto pb-1 thin-scroll"
          role="tablist"
          aria-label="Colecciones"
        >
          @for (collection of store.collections(); track collection.id) {
            <button
              type="button"
              role="tab"
              [attr.aria-selected]="collection.id === store.activeCollectionId()"
              class="min-h-9 flex-none rounded-full border px-4 text-[13px] font-medium transition-colors"
              [class]="
                collection.id === store.activeCollectionId()
                  ? 'border-primary bg-primary text-on-primary'
                  : 'border-line bg-surface text-ink-2 hover:bg-surface-variant'
              "
              (click)="store.selectCollection(collection.id)"
            >
              {{ collection.name }}
            </button>
          }
        </div>
      }

      @if (loadingSkeleton() || (store.loading() && store.count() === 0)) {
        <div
          class="grid grid-cols-1 gap-3 transition-opacity duration-150 sm:grid-cols-2 xl:grid-cols-3"
          [class.opacity-0]="!loadingSkeleton()"
          [class.ap-skeleton-group]="loadingSkeleton()"
          aria-hidden="true"
        >
          @for (card of [1, 2, 3, 4, 5, 6]; track card) {
            <div class="rounded-2xl bg-surface p-4 shadow-e1">
              <div class="flex items-start gap-3">
                <app-skeleton class="size-11 flex-none rounded-xl"></app-skeleton>
                <div class="min-w-0 flex-1">
                  <app-skeleton class="h-4 w-2/3 rounded-md"></app-skeleton>
                  <app-skeleton class="mt-1.5 h-3 w-1/3 rounded-md"></app-skeleton>
                </div>
              </div>
              <div class="mt-2 space-y-2">
                <app-skeleton class="h-3 w-full rounded-md"></app-skeleton>
                <app-skeleton class="h-3 w-2/3 rounded-md"></app-skeleton>
              </div>
              <app-skeleton class="mt-3 h-6 w-24 rounded-xl"></app-skeleton>
              <div class="mt-4 flex items-center justify-between gap-2 border-t border-line pt-3">
                <app-skeleton class="h-4 w-24 rounded-md"></app-skeleton>
                <app-skeleton class="h-3 w-16 rounded-md"></app-skeleton>
              </div>
            </div>
          }
        </div>
      } @else if (store.isEmpty()) {
        <div class="pt-2">
          <app-empty-state
            icon="bookmark_border"
            title="Todavía no has guardado ningún sitio"
            description="Explora el mapa y toca el marcador de un lugar para guardarlo. Aquí lo tendrás siempre a mano."
          >
            <a
              routerLink="/mapa"
              class="mt-3 inline-flex min-h-11 items-center gap-2 rounded-xl bg-primary px-4 text-[13px] font-semibold text-on-primary shadow-e1"
            >
              <app-icon name="map" [size]="18" /> Explorar el mapa
            </a>
          </app-empty-state>
        </div>
      } @else {
        <ul
          class="grid grid-cols-1 gap-3 transition-opacity duration-150 sm:grid-cols-2 xl:grid-cols-3"
          [class.opacity-60]="store.loading()"
        >
          @for (place of store.places(); track place.id) {
            <li>
              <article
                class="group flex h-full flex-col rounded-2xl bg-surface p-4 transition-colors hover:bg-surface-variant"
              >
                <div class="flex items-start gap-3">
                  <span
                    class="grid size-11 flex-none place-items-center rounded-xl bg-surface-variant text-ink-2"
                    aria-hidden="true"
                  >
                    <app-icon [name]="categoryIcon(place)" [size]="23" />
                  </span>
                  <div class="min-w-0 flex-1">
                    <h2 class="truncate text-[15px] font-semibold leading-tight text-ink">
                      {{ place.name }}
                    </h2>
                    <p class="mt-0.5 text-[11px] font-medium text-ink-3">
                      {{ categoryLabel(place) }}
                    </p>
                  </div>
                  <button
                    type="button"
                    class="grid size-9 flex-none place-items-center rounded-full text-primary hover:bg-surface-variant"
                    [attr.aria-label]="'Quitar ' + place.name + ' de guardados'"
                    (click)="remove(place)"
                  >
                    <app-icon name="bookmark" [size]="18" />
                  </button>
                </div>

                <p class="mt-2 line-clamp-2 min-h-9 text-[12px] leading-relaxed text-ink-2">
                  {{ place.address || 'Dirección no disponible' }}
                </p>

                <div class="mt-3 flex flex-wrap items-center gap-2">
                  <app-accessibility-chip [state]="place.overallState" />
                  @if (fit.resultFor(place.id); as placeFit) {
                    <app-fit-badge [fit]="placeFit" />
                  }
                </div>

                <div class="mt-4 flex items-center justify-between gap-2 border-t border-line pt-3">
                  <a
                    [routerLink]="['/lugares', place.id]"
                    class="inline-flex min-h-9 items-center gap-1.5 rounded-lg px-2.5 text-[13px] font-semibold text-primary hover:bg-surface-variant"
                  >
                    Ver detalle
                    <app-icon name="arrow_forward" [size]="16" />
                  </a>
                  <span class="text-[11px] text-ink-3">Guardado</span>
                </div>
              </article>
            </li>
          }
        </ul>
      }
    </div>

    <app-modal
      [open]="showCreate()"
      title="Nueva colección"
      subtitle="Agrupa sitios por viaje, barrio o tipo de plan."
      (dismiss)="showCreate.set(false)"
    >
      <app-text-field
        label="Nombre de la colección"
        leadingIcon="folder"
        [value]="newCollectionName()"
        (valueChange)="newCollectionName.set($event)"
        (submit)="createCollection()"
      />
      <p class="mt-2 text-[12px] leading-relaxed text-ink-3">
        Las colecciones se guardan en tu cuenta. En modo demo solo se conserva la lista local.
      </p>
      <div class="mt-4">
        <app-button
          size="lg"
          [block]="true"
          [disabled]="!newCollectionName().trim()"
          (click)="createCollection()"
          >Crear colección</app-button
        >
      </div>
    </app-modal>
  `,
})
export class SavedPage {
  protected readonly store = inject(SavedStore);
  protected readonly auth = inject(AuthStore);
  protected readonly fit = inject(FitStore);
  private readonly toasts = inject(ToastService);

  protected readonly showCreate = signal(false);
  protected readonly newCollectionName = signal('');

  protected readonly canCreate = computed(() => !!this.auth.user() && !this.auth.isDemo());

  protected readonly loadingSkeleton = delayedLoading(
    () => this.store.loading() && this.store.count() === 0,
  );
  protected readonly loadingStatus = computed(() => {
    if (this.store.loading() || this.loadingSkeleton()) {
      return this.store.loading() && this.store.count() > 0
        ? 'Actualizando sitios guardados…'
        : 'Cargando sitios guardados…';
    }
    if (this.store.isEmpty()) {
      return 'No hay sitios guardados';
    }
    const count = this.store.count();
    return count === 1 ? '1 sitio guardado' : `${count} sitios guardados`;
  });

  protected readonly countLabel = computed(() => {
    const count = this.store.count();
    return `${count} ${count === 1 ? 'sitio' : 'sitios'}`;
  });

  constructor() {
    void this.store.refresh();
    effect(() => {
      const places = this.store.places();
      this.auth.user();
      untracked(() => void this.fit.ensureLoaded(places.map((place) => place.id)));
    });
  }

  protected categoryIcon(place: Place): string {
    return PLACE_CATEGORY_META[place.category].icon;
  }

  protected categoryLabel(place: Place): string {
    return PLACE_CATEGORY_META[place.category].label;
  }

  protected async remove(place: Place): Promise<void> {
    await this.store.remove(place.id);
    this.toasts.show('Quitado de tus sitios.');
  }

  protected async createCollection(): Promise<void> {
    const name = this.newCollectionName().trim();
    if (!name) {
      return;
    }
    await this.store.createCollection(name);
    this.newCollectionName.set('');
    this.showCreate.set(false);
    await this.store.refresh();
  }
}
