import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  computed,
  effect,
  inject,
  signal,
  untracked,
} from '@angular/core';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';

import { MobileHeader } from '../../../../core/layout/mobile-header/mobile-header';
import { Button } from '../../../../shared/ui/button/button';
import { EmptyState } from '../../../../shared/ui/empty-state/empty-state';
import { Icon } from '../../../../shared/ui/icon/icon';
import { delayedLoading } from '../../../../shared/ui/skeleton/loading-state';
import { Skeleton } from '../../../../shared/ui/skeleton/skeleton';
import {
  ACCESSIBILITY_STATE_META,
  ACCESSIBILITY_STATES,
  FIT_RESULT_META,
  PlacePin,
  filtersFromQueryParams,
  filtersToQueryParams,
  type AccessibilityState,
  type FitResultKey,
  type MapBounds,
} from '../../../places';
import { FiltersButton } from '../../components/filters-button';
import { FiltersPanel } from '../../components/filters-panel';
import { PlacesListStore } from '../../data-access/places-list.store';

/**
 * Pantalla de lista con los mismos filtros de servidor que el mapa
 * (criterios, parciales, confirmados y categorías), búsqueda por texto y
 * «Apto para mí» por lotes. Enlaza de vuelta al mapa conservando los filtros.
 */
@Component({
  selector: 'app-places-list-page',
  imports: [
    RouterLink,
    MobileHeader,
    Button,
    EmptyState,
    Icon,
    Skeleton,
    FiltersButton,
    FiltersPanel,
    PlacePin,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <app-mobile-header title="Lugares">
      <a
        routerLink="/mapa"
        [queryParams]="linkParams()"
        [state]="{ fromList: true }"
        class="grid size-12 place-items-center rounded-[10px] text-ink hover:bg-surface/60"
        aria-label="Ver en el mapa"
      >
        <app-icon name="map" [size]="24" />
      </a>
    </app-mobile-header>

    <p class="sr-only" role="status" aria-live="polite" aria-atomic="true">
      {{ loadingStatus() }}
    </p>

    <div
      class="mx-auto w-full max-w-[924px] px-4 pb-10 pt-[22px] lg:px-8 lg:py-12"
      [attr.aria-busy]="store.loading() || showSkeleton() ? 'true' : 'false'"
    >
      <header class="mb-7 hidden items-center justify-between gap-4 lg:flex">
        <h1 class="m-0 text-[38px] font-semibold leading-[1.12] tracking-[-0.03em] text-ink">
          Lugares
        </h1>
        <a
          routerLink="/mapa"
          [queryParams]="linkParams()"
          [state]="{ fromList: true }"
          class="inline-flex min-h-11 items-center text-[17px] text-primary underline underline-offset-4"
        >
          Ver en el mapa
        </a>
      </header>

      <div
        class="flex min-h-[52px] items-center rounded-[10px] border border-line-strong bg-surface focus-within:border-primary focus-within:ring-1 focus-within:ring-primary"
        role="search"
      >
        <span class="flex-none pl-4 pr-2 text-ink-2" aria-hidden="true">
          <app-icon name="search" [size]="20" />
        </span>
        <input
          type="text"
          role="searchbox"
          placeholder="Buscar un sitio"
          aria-label="Buscar un sitio"
          autocomplete="off"
          enterkeyhint="search"
          class="h-[50px] min-w-0 flex-1 border-0 bg-transparent px-1 text-[17px] text-ink outline-none placeholder:text-ink-2"
          [value]="queryInput()"
          (input)="onQueryInput($any($event.target).value)"
          (keydown.enter)="applyQueryNow()"
        />
        @if (queryInput()) {
          <button
            type="button"
            class="grid size-11 flex-none place-items-center rounded-[10px] text-ink hover:bg-surface-variant"
            aria-label="Limpiar búsqueda"
            (click)="clearQuery()"
          >
            <app-icon name="close" [size]="20" />
          </button>
        }
        <app-filters-button [count]="store.activeFilterCount()" (click)="filtersOpen.set(true)" />
      </div>

      @if (showSkeleton()) {
        <div
          class="mt-6 flex flex-col gap-2.5 transition-opacity duration-150"
          [class.opacity-0]="
            !loadingSkeleton() &&
            !fitComputing() &&
            !(store.loading() && store.places().length === 0)
          "
          [class.ap-skeleton-group]="loadingSkeleton() || fitComputing()"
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
      } @else if (store.error() && store.places().length === 0) {
        <div class="mt-4">
          <app-empty-state
            icon="cloud_off"
            title="No se pudieron cargar los sitios"
            [description]="store.error()"
          >
            <div class="mt-3">
              <app-button variant="outlined" icon="refresh" (click)="retry()"
                >Reintentar</app-button
              >
            </div>
          </app-empty-state>
        </div>
      } @else if (store.visiblePlaces().length === 0 && !store.loading()) {
        <div class="mt-4">
          <app-empty-state
            icon="location_searching"
            title="No hay sitios con estos filtros"
            description="Prueba a quitar algún filtro o a buscar otra cosa."
          >
            @if (hasAnyFilter()) {
              <div class="mt-3">
                <app-button variant="outlined" (click)="clearAll()">Empezar de cero</app-button>
              </div>
            } @else {
              <a
                routerLink="/mapa"
                class="mt-3 inline-flex min-h-11 items-center gap-2 rounded-[10px] bg-primary px-5 text-[17px] font-medium text-on-primary"
              >
                <app-icon name="map" [size]="18" /> Explorar el mapa
              </a>
            }
          </app-empty-state>
        </div>
      } @else {
        @if (resultsLabel(); as text) {
          <p class="m-0 mt-4 text-[16px] text-ink-2">{{ text }}</p>
        }

        @if (store.error()) {
          <div
            class="mt-3 flex items-center justify-between gap-3 rounded-xl bg-error-container px-4 py-2.5 text-[15px] text-on-error-container"
            role="alert"
          >
            <span>{{ store.error() }}</span>
            <button
              type="button"
              class="min-h-11 flex-none rounded-lg px-2 font-semibold underline"
              (click)="retry()"
            >
              Reintentar
            </button>
          </div>
        }

        @if (store.fit.error() && !store.fit.loading()) {
          <div
            class="mt-3 flex items-center justify-between gap-3 rounded-xl bg-error-container px-4 py-2.5 text-[15px] text-on-error-container"
            role="alert"
          >
            <span>{{ store.fit.error() }}</span>
            <button
              type="button"
              class="min-h-11 flex-none rounded-lg px-2 font-semibold underline"
              (click)="retryFit()"
            >
              Reintentar
            </button>
          </div>
        }

        @if (store.groupsMode()) {
          <div class="mt-6 flex flex-col gap-3.5">
            @for (group of store.groups(); track group.key) {
              <details
                class="group rounded-[14px] p-1 pt-0 lg:px-[5px] lg:pb-[5px]"
                [class]="groupBg(group.key)"
                [open]="group.open"
              >
                <summary
                  class="flex min-h-14 cursor-pointer list-none items-center gap-2.5 rounded-[14px] px-3 text-ink [&::-webkit-details-marker]:hidden lg:px-[19px]"
                >
                  <h2 class="m-0 text-[20px] font-semibold tracking-[-0.01em] lg:text-[22px]">
                    {{ group.label }}
                  </h2>
                  <span class="text-[17px]">{{ group.count }}</span>
                  <app-icon
                    name="expand_more"
                    [size]="22"
                    class="ml-auto text-ink-2 transition-transform group-open:rotate-180"
                  />
                </summary>
                <ul class="m-0 overflow-hidden rounded-[10px] bg-surface">
                  @for (item of group.items; track item.place.id) {
                    <li class="border-t border-line first:border-t-0">
                      <a
                        [routerLink]="['/lugares', item.place.id]"
                        class="flex min-h-[72px] items-center gap-3.5 px-4 py-3 transition-colors hover:bg-surface-variant lg:gap-[18px] lg:px-6"
                      >
                        <app-place-pin [state]="groupState(group.key)" [width]="24" />
                        <span class="min-w-0 flex-1">
                          <span
                            class="block text-[17px] font-semibold leading-tight text-ink lg:text-[18px]"
                            >{{ item.place.name }}</span
                          >
                          <span
                            class="mt-0.5 block text-[15px] leading-snug text-ink-2 lg:text-[16px]"
                          >
                            {{ item.place.address || 'Dirección no disponible' }}
                          </span>
                          @if (item.reason) {
                            <span class="block text-[15px] leading-snug text-ink lg:hidden">
                              {{ item.reason }}
                            </span>
                          }
                        </span>
                        @if (item.reason) {
                          <span
                            class="hidden flex-none text-right text-[15px] text-ink lg:block lg:text-[16px]"
                          >
                            {{ item.reason }}
                          </span>
                        }
                      </a>
                    </li>
                  }
                </ul>
              </details>
            }
          </div>
        } @else {
          <ul
            class="mt-3 overflow-hidden rounded-[14px] border border-line bg-surface transition-opacity duration-150"
            [class.opacity-60]="store.loading()"
          >
            @for (place of store.visiblePlaces(); track place.id) {
              <li class="border-t border-line first:border-t-0">
                <a
                  [routerLink]="['/lugares', place.id]"
                  class="flex min-h-[72px] items-center gap-3.5 px-4 py-3 transition-colors hover:bg-surface-variant lg:gap-[18px] lg:px-6"
                >
                  <app-place-pin [state]="place.overallState" [width]="24" />
                  <span class="min-w-0 flex-1">
                    <span
                      class="block text-[17px] font-semibold leading-tight text-ink lg:text-[18px]"
                      >{{ place.name }}</span
                    >
                    <span
                      class="mt-0.5 block truncate text-[15px] leading-snug text-ink-2 lg:text-[16px]"
                    >
                      {{ place.address || 'Dirección no disponible' }}
                    </span>
                    <span class="mt-0.5 block text-[15px] leading-snug text-ink-2 lg:hidden">
                      {{ stateLabel(place.overallState) }}
                    </span>
                  </span>
                  <span
                    class="hidden flex-none text-right text-[15px] text-ink-2 lg:block lg:text-[16px]"
                  >
                    {{ stateLabel(place.overallState) }}
                  </span>
                </a>
              </li>
            }
          </ul>
        }

        @if (store.places().length < store.total()) {
          <div class="mt-5 flex justify-center">
            <app-button
              variant="outlined"
              [loading]="store.loadingMore()"
              loadingLabel="Cargando más sitios"
              (click)="loadMore()"
            >
              Cargar más sitios
            </app-button>
          </div>
        }

        @if (store.demoMode()) {
          <p class="m-0 mt-6 text-[15px] leading-relaxed text-ink-3">
            Datos de lugares: © Overture Maps Foundation (CDLA-Permissive 2.0).
          </p>
        }
      }
    </div>

    <app-filters-panel
      [open]="filtersOpen()"
      [categories]="store.categories()"
      [criteria]="store.criteria()"
      [includePartial]="store.includePartial()"
      [confirmedOnly]="store.confirmedOnly()"
      [activeCount]="store.activeFilterCount()"
      [resultCount]="resultCount()"
      [loading]="store.loading()"
      (categoryToggle)="store.toggleCategory($event)"
      (criterionToggle)="store.toggleCriterion($event)"
      (includePartialChange)="store.setIncludePartial($event)"
      (confirmedOnlyChange)="store.setConfirmedOnly($event)"
      (clearFilters)="store.clearFilters()"
      (fitRetry)="retryFit()"
      (dismiss)="filtersOpen.set(false)"
    />
  `,
})
export class PlacesListPage {
  protected readonly store = inject(PlacesListStore);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly destroyRef = inject(DestroyRef);

  protected readonly filtersOpen = signal(false);
  protected readonly queryInput = signal('');
  private queryTimer: ReturnType<typeof setTimeout> | null = null;

  protected readonly loadingSkeleton = delayedLoading(
    () => this.store.loading() && this.store.places().length === 0,
  );

  protected readonly fitComputing = computed(
    () => this.store.groupsMode() && this.store.fit.loading(),
  );

  protected readonly showSkeleton = computed(
    () =>
      this.loadingSkeleton() ||
      this.fitComputing() ||
      (this.store.loading() && this.store.places().length === 0),
  );

  /** Con «encajan conmigo» el total no se sabe hasta cargar todas las páginas. */
  protected readonly resultCount = computed(() =>
    this.store.fit.filterActive() ? null : this.store.total(),
  );

  protected readonly loadingStatus = computed(() => {
    if (this.fitComputing()) {
      return 'Calculando «Apto para mí»…';
    }
    if (this.store.loading() || this.loadingSkeleton()) {
      return 'Cargando sitios…';
    }
    if (this.store.error() && this.store.places().length === 0) {
      return 'No se pudieron cargar los sitios';
    }
    const count = this.store.visiblePlaces().length;
    return count === 1 ? '1 sitio disponible' : `${count} sitios disponibles`;
  });

  /** Recuento, solo si no lo dicen ya los grupos. */
  protected readonly resultsLabel = computed(() => {
    const shown = this.store.visiblePlaces().length;
    const loaded = this.store.places().length;
    const total = this.store.total();
    if (this.store.fit.filterActive() && shown !== total) {
      return `Mostrando ${shown} de ${total} sitios: solo los que encajan contigo`;
    }
    if (loaded < total) {
      return `Mostrando ${loaded} de ${total} sitios`;
    }
    if (this.store.groupsMode()) {
      return null;
    }
    const count = shown === 1 ? '1 sitio' : `${shown} sitios`;
    return this.store.demoMode() ? `${count} · Demo · Oviedo` : count;
  });

  protected readonly urlParams = computed<Record<string, string | null>>(() => {
    const params = filtersToQueryParams(this.store.serverFilters());
    const query = this.store.query().trim();
    const states = [...this.store.states()].sort().join(',');
    return { ...params, q: query || null, estados: states || null };
  });

  protected readonly linkParams = computed<Record<string, string>>(() => {
    const params: Record<string, string> = {};
    for (const [key, value] of Object.entries(this.urlParams())) {
      if (value) {
        params[key] = value;
      }
    }
    return params;
  });

  constructor() {
    const param = (name: string) => this.route.snapshot.queryParamMap.get(name);
    const filters = filtersFromQueryParams(param);
    const initialQuery = param('q')?.trim() ?? '';
    const states = (param('estados') ?? '')
      .split(',')
      .map((state) => state.trim())
      .filter((state): state is AccessibilityState =>
        (ACCESSIBILITY_STATES as readonly string[]).includes(state),
      );
    this.queryInput.set(initialQuery);
    this.store.init(filters, initialQuery, boundsFromQueryParams(param), states);

    effect(() => {
      const params = this.urlParams();
      untracked(() => {
        void this.router.navigate([], {
          relativeTo: this.route,
          queryParams: params,
          queryParamsHandling: 'merge',
          replaceUrl: true,
        });
      });
    });

    this.destroyRef.onDestroy(() => {
      if (this.queryTimer) {
        clearTimeout(this.queryTimer);
      }
    });
  }

  protected onQueryInput(value: string): void {
    this.queryInput.set(value);
    if (this.queryTimer) {
      clearTimeout(this.queryTimer);
    }
    this.queryTimer = setTimeout(() => {
      this.queryTimer = null;
      this.store.setQuery(value.trim());
    }, 300);
  }

  protected applyQueryNow(): void {
    if (this.queryTimer) {
      clearTimeout(this.queryTimer);
      this.queryTimer = null;
    }
    this.store.setQuery(this.queryInput().trim());
  }

  protected clearQuery(): void {
    if (this.queryTimer) {
      clearTimeout(this.queryTimer);
      this.queryTimer = null;
    }
    this.queryInput.set('');
    this.store.setQuery('');
  }

  protected clearAll(): void {
    if (this.queryTimer) {
      clearTimeout(this.queryTimer);
      this.queryTimer = null;
    }
    this.queryInput.set('');
    this.store.clearAll();
  }

  protected hasAnyFilter(): boolean {
    return this.store.query().trim().length > 0 || this.store.activeFilterCount() > 0;
  }

  protected retry(): void {
    void this.store.retry();
  }

  protected loadMore(): void {
    void this.store.loadMore();
  }

  protected retryFit(): void {
    void this.store.fit.retry(this.store.places().map((place) => place.id));
  }

  protected groupState(key: FitResultKey): AccessibilityState {
    return FIT_RESULT_META[key].state;
  }

  protected groupBg(key: FitResultKey): string {
    return ACCESSIBILITY_STATE_META[this.groupState(key)].softBgClass;
  }

  protected stateLabel(state: AccessibilityState): string {
    return ACCESSIBILITY_STATE_META[state].label;
  }
}

/** Lee la zona del mapa desde la URL; si falta o no es válida, lista global. */
function boundsFromQueryParams(get: (name: string) => string | null): MapBounds | null {
  const numberParam = (name: string): number | null => {
    const raw = get(name);
    if (raw === null || raw.trim() === '') {
      return null;
    }
    const value = Number(raw);
    return Number.isFinite(value) ? value : null;
  };
  const minLat = numberParam('min_lat');
  const maxLat = numberParam('max_lat');
  const minLng = numberParam('min_lng');
  const maxLng = numberParam('max_lng');
  if (minLat === null || maxLat === null || minLng === null || maxLng === null) {
    return null;
  }
  if (minLat >= maxLat || minLng >= maxLng) {
    return null;
  }
  return { minLat, maxLat, minLng, maxLng };
}
