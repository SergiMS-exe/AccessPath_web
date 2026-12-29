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
  ACCESSIBILITY_STATE_META,
  FIT_RESULT_META,
  FitStore,
  PlacePin,
  fitLabelText,
  type AccessibilityState,
  type Place,
} from '../../../places';

/**
 * Sitios guardados: listas del backend y fallback local. Una sola columna con
 * marcador, nombre, dirección (o resultado en móvil) y el estado a la derecha.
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
    PlacePin,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <p class="sr-only" role="status" aria-live="polite" aria-atomic="true">
      {{ loadingStatus() }}
    </p>
    <app-mobile-header title="">
      @if (canCreate()) {
        <button
          type="button"
          class="grid size-11 place-items-center rounded-xl text-icon hover:bg-surface-variant"
          aria-label="Nueva lista"
          (click)="showCreate.set(true)"
        >
          <app-icon name="add" [size]="24" />
        </button>
      }
    </app-mobile-header>

    <div
      class="mx-auto w-full max-w-[860px] px-4 pb-12 lg:px-8 lg:py-12"
      [attr.aria-busy]="store.loading() || loadingSkeleton() ? 'true' : 'false'"
    >
      <!-- Cabecera -->
      <header class="mb-6">
        <h1
          class="m-0 text-[30px] font-semibold leading-[1.12] tracking-[-0.03em] text-ink lg:text-[38px]"
        >
          Sitios guardados
        </h1>
      </header>

      @if (store.offline() && store.count() > 0) {
        <div
          class="mb-4 flex items-start gap-2 rounded-xl bg-surface-variant px-4 py-2.5 text-[15px] leading-relaxed text-ink-2"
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

      @if (store.collections().length > 0) {
        <div
          class="mb-6 flex flex-wrap items-center gap-x-6 gap-y-2 border-b border-line"
          role="group"
          aria-label="Listas"
        >
          <div class="flex items-center gap-6 overflow-x-auto thin-scroll">
            @for (collection of store.collections(); track collection.id) {
              <button
                type="button"
                class="-mb-px min-h-12 flex-none border-b-[3px] px-0 text-[17px] transition-colors"
                [class]="
                  collection.id === store.activeCollectionId()
                    ? 'border-primary font-semibold text-ink'
                    : 'border-transparent font-normal text-ink-2 hover:text-ink'
                "
                [attr.aria-pressed]="collection.id === store.activeCollectionId()"
                (click)="store.selectCollection(collection.id)"
              >
                {{ collection.name }}
              </button>
            }
          </div>
          @if (canCreate()) {
            <button
              type="button"
              class="ml-auto hidden min-h-12 items-center gap-1.5 text-[17px] font-medium text-primary underline underline-offset-4 lg:inline-flex"
              (click)="showCreate.set(true)"
            >
              <app-icon name="add" [size]="20" /> Nueva lista
            </button>
          }
        </div>
      } @else if (canCreate()) {
        <div class="mb-5 hidden justify-end lg:flex">
          <button
            type="button"
            class="inline-flex min-h-12 items-center gap-1.5 text-[17px] font-medium text-primary underline underline-offset-4"
            (click)="showCreate.set(true)"
          >
            <app-icon name="add" [size]="20" /> Nueva lista
          </button>
        </div>
      }

      @if (loadingSkeleton() || (store.loading() && store.count() === 0)) {
        <div
          class="flex flex-col gap-2.5 transition-opacity duration-150"
          [class.opacity-0]="!loadingSkeleton()"
          [class.ap-skeleton-group]="loadingSkeleton()"
          aria-hidden="true"
        >
          @for (row of [1, 2, 3, 4, 5]; track row) {
            <div class="rounded-[14px] bg-surface p-4">
              <div class="flex items-center gap-3.5">
                <app-skeleton class="h-9 w-6 flex-none rounded-full"></app-skeleton>
                <div class="min-w-0 flex-1 space-y-2">
                  <app-skeleton class="h-4 w-1/2 rounded-md"></app-skeleton>
                  <app-skeleton class="h-3 w-2/3 rounded-md"></app-skeleton>
                </div>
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
              class="mt-3 inline-flex min-h-11 items-center gap-2 rounded-xl bg-primary px-4 text-[15px] font-semibold text-on-primary shadow-e1"
            >
              <app-icon name="map" [size]="18" /> Explorar el mapa
            </a>
          </app-empty-state>
        </div>
      } @else {
        <ul
          class="overflow-hidden rounded-[14px] bg-surface transition-opacity duration-150"
          [class.opacity-60]="store.loading()"
        >
          @for (place of store.places(); track place.id) {
            <li class="flex items-center border-t border-line first:border-t-0">
              <a
                [routerLink]="['/lugares', place.id]"
                class="flex min-h-[72px] min-w-0 flex-1 items-center gap-3.5 px-4 py-3 transition-colors hover:bg-surface-variant lg:gap-[18px] lg:px-6"
              >
                <app-place-pin [state]="pinState(place)" [width]="24" />
                <span class="min-w-0 flex-1">
                  <span
                    class="block truncate text-[17px] font-semibold leading-tight text-ink lg:text-[18px]"
                    >{{ place.name }}</span
                  >
                  <span class="mt-0.5 block truncate text-[15px] leading-snug text-ink-2 lg:hidden">
                    {{ rowText(place) }}
                  </span>
                  <span
                    class="mt-0.5 hidden truncate text-[15px] leading-snug text-ink-2 lg:block lg:text-[16px]"
                  >
                    {{ place.address || 'Dirección no disponible' }}
                  </span>
                </span>
                <span
                  class="hidden flex-none text-right text-[15px] text-ink lg:block lg:text-[16px]"
                >
                  {{ rowText(place) }}
                </span>
              </a>
              <button
                type="button"
                class="mr-2 grid size-11 flex-none place-items-center rounded-full text-primary hover:bg-surface-variant"
                [attr.aria-label]="'Quitar ' + place.name + ' de guardados'"
                (click)="remove(place)"
              >
                <app-icon name="bookmark" [size]="20" />
              </button>
            </li>
          }
        </ul>
      }
    </div>

    <app-modal
      [open]="showCreate()"
      title="Nueva lista"
      subtitle="Agrupa sitios por viaje, barrio o tipo de plan."
      (dismiss)="showCreate.set(false)"
    >
      <app-text-field
        label="Nombre de la lista"
        leadingIcon="folder"
        [value]="newCollectionName()"
        (valueChange)="newCollectionName.set($event)"
        (submit)="createCollection()"
      />
      <p class="mt-2 text-[15px] leading-relaxed text-ink-3">
        Las listas se guardan en tu cuenta. En modo demo solo se conserva la lista local.
      </p>
      <div class="mt-4">
        <app-button
          size="lg"
          [block]="true"
          [disabled]="!newCollectionName().trim()"
          (click)="createCollection()"
          >Crear lista</app-button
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

  protected pinState(place: Place): AccessibilityState {
    const fit = this.fit.resultFor(place.id);
    return fit?.available && fit.result ? FIT_RESULT_META[fit.result].state : place.overallState;
  }

  protected rowText(place: Place): string {
    return (
      fitLabelText(this.fit.resultFor(place.id)) ??
      ACCESSIBILITY_STATE_META[place.overallState].label
    );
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
