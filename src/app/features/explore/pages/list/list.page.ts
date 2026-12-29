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
import { TextField } from '../../../../shared/ui/text-field/text-field';
import {
  ACCESSIBILITY_STATE_META,
  FIT_RESULT_META,
  PLACE_CATEGORIES,
  PLACE_CATEGORY_META,
  PlacePin,
  filtersFromQueryParams,
  filtersToQueryParams,
  type AccessibilityState,
  type FitResultKey,
  type Place,
} from '../../../places';
import { CriteriaFilters } from '../../components/criteria-filters';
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
    TextField,
    CriteriaFilters,
    PlacePin,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <app-mobile-header title="">
      <a
        routerLink="/mapa"
        [queryParams]="linkParams()"
        class="grid size-11 place-items-center rounded-full text-icon hover:bg-surface-variant"
        aria-label="Ver en el mapa"
      >
        <app-icon name="map" [size]="20" />
      </a>
    </app-mobile-header>

    <p class="sr-only" role="status" aria-live="polite" aria-atomic="true">
      {{ loadingStatus() }}
    </p>

    <div
      class="mx-auto w-full max-w-[860px] px-4 pb-12 lg:px-8 lg:py-12"
      [attr.aria-busy]="store.loading() || showSkeleton() ? 'true' : 'false'"
    >
      <header class="mb-5 flex items-end justify-between gap-4">
        <h1
          class="m-0 text-[30px] font-semibold leading-[1.12] tracking-[-0.03em] text-ink lg:text-[38px]"
        >
          Lugares
        </h1>
        <a
          routerLink="/mapa"
          [queryParams]="linkParams()"
          class="hidden min-h-11 items-center gap-2 rounded-[10px] border border-line bg-surface px-4 text-[15px] font-semibold text-primary transition-colors hover:bg-surface-variant lg:inline-flex"
        >
          <app-icon name="map" [size]="18" aria-hidden="true" />
          Ver en el mapa
        </a>
      </header>

      <div class="flex flex-col gap-3 sm:flex-row sm:items-center">
        <div class="min-w-0 flex-1">
          <app-text-field
            label="Buscar por nombre o dirección"
            type="search"
            leadingIcon="search"
            [value]="queryInput()"
            [trailingIcon]="queryInput() ? 'close' : null"
            trailingLabel="Limpiar búsqueda"
            (valueChange)="onQueryInput($event)"
            (trailingClick)="clearQuery()"
            (submit)="applyQueryNow()"
          />
        </div>
        <div class="flex-none sm:w-60">
          <label for="places-category" class="sr-only">Tipo de sitio</label>
          <select
            id="places-category"
            aria-label="Tipo de sitio"
            class="min-h-[52px] w-full rounded-[10px] border border-line-strong bg-surface px-3.5 text-[17px] text-ink outline-none focus-visible:ring-2 focus-visible:ring-primary"
            [value]="selectedCategory()"
            (change)="onCategoryChange($any($event.target).value)"
          >
            <option value="" [selected]="selectedCategory() === ''">Todos los tipos</option>
            @if (store.categories().size > 1) {
              <option value="__multiple__" [selected]="true" disabled>Varios tipos</option>
            }
            @for (category of categories; track category) {
              <option [value]="category" [selected]="selectedCategory() === category">
                {{ categoryLabelOf(category) }}
              </option>
            }
          </select>
        </div>
      </div>

      <div class="-mx-4 lg:mx-0">
        <app-criteria-filters
          [criteria]="store.criteria()"
          [includePartial]="store.includePartial()"
          [confirmedOnly]="store.confirmedOnly()"
          [resultCount]="store.visiblePlaces().length"
          [loading]="store.loading()"
          [showMapHint]="false"
          (criterionToggle)="store.toggleCriterion($event)"
          (includePartialChange)="store.setIncludePartial($event)"
          (confirmedOnlyChange)="store.setConfirmedOnly($event)"
          (clearAll)="clearFilters()"
          (fitRetry)="retryFit()"
        />
      </div>

      @if (store.demoMode()) {
        <p
          class="mt-3 inline-flex items-center gap-1.5 rounded-full bg-warning/15 px-2.5 py-1 text-[15px] font-semibold text-warning"
        >
          <span class="size-1.5 rounded-full bg-warning"></span>
          Demo · Oviedo
        </p>
      }

      @if (showSkeleton()) {
        <div
          class="mt-4 flex flex-col gap-2.5 transition-opacity duration-150"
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
            title="No se pudieron cargar los lugares"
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
            title="No hay lugares con estos filtros"
            description="Prueba a quitar algún filtro o a buscar otra cosa."
          >
            @if (hasAnyFilter()) {
              <div class="mt-3">
                <app-button variant="outlined" (click)="clearFilters()">Limpiar filtros</app-button>
              </div>
            } @else {
              <a
                routerLink="/mapa"
                class="mt-3 inline-flex min-h-11 items-center gap-2 rounded-xl bg-primary px-4 text-[15px] font-semibold text-on-primary"
              >
                <app-icon name="map" [size]="18" /> Explorar el mapa
              </a>
            }
          </app-empty-state>
        </div>
      } @else {
        <div class="mt-5 flex flex-wrap items-center justify-between gap-2">
          <p class="m-0 text-[16px] text-ink-2">{{ resultsLabel() }}</p>
        </div>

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
          <div class="mt-3 flex flex-col gap-4">
            @for (group of store.groups(); track group.key) {
              <details class="group" [open]="group.open">
                <summary
                  class="flex min-h-[52px] cursor-pointer list-none items-center gap-2.5 [&::-webkit-details-marker]:hidden"
                >
                  <h2
                    class="m-0 text-[20px] font-semibold tracking-[-0.01em] text-ink lg:text-[22px]"
                  >
                    {{ group.label }}
                  </h2>
                  <span class="text-[17px] text-ink-2">{{ group.count }}</span>
                  <app-icon
                    name="expand_more"
                    [size]="22"
                    class="ml-auto text-ink-2 transition-transform group-open:rotate-180"
                  />
                </summary>
                <ul class="overflow-hidden rounded-[14px] bg-surface">
                  @for (item of group.items; track item.place.id) {
                    <li class="border-t border-line first:border-t-0">
                      <a
                        [routerLink]="['/lugares', item.place.id]"
                        class="flex min-h-[72px] items-center gap-3.5 px-4 py-3 transition-colors hover:bg-surface-variant lg:gap-[18px] lg:px-6"
                      >
                        <app-place-pin [state]="groupState(group.key)" [width]="24" />
                        <span class="min-w-0 flex-1">
                          <span
                            class="block truncate text-[17px] font-semibold leading-tight text-ink lg:text-[18px]"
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
            class="mt-3 overflow-hidden rounded-[14px] bg-surface transition-opacity duration-150"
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
                      class="block truncate text-[17px] font-semibold leading-tight text-ink lg:text-[18px]"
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
              loadingLabel="Cargando más lugares"
              (click)="loadMore()"
            >
              Cargar más lugares
            </app-button>
          </div>
        }

        @if (store.demoMode()) {
          <p class="mt-6 text-[15px] leading-relaxed text-ink-3">
            Datos de lugares: © Overture Maps Foundation (CDLA-Permissive 2.0).
          </p>
        }
      }
    </div>
  `,
})
export class PlacesListPage {
  protected readonly store = inject(PlacesListStore);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly destroyRef = inject(DestroyRef);

  protected readonly categories = PLACE_CATEGORIES;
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

  protected readonly selectedCategory = computed(() => {
    const categories = [...this.store.categories()];
    if (categories.length === 0) {
      return '';
    }
    return categories.length === 1 ? categories[0] : '__multiple__';
  });

  protected readonly loadingStatus = computed(() => {
    if (this.fitComputing()) {
      return 'Calculando «Apto para mí»…';
    }
    if (this.store.loading() || this.loadingSkeleton()) {
      return 'Cargando lugares…';
    }
    if (this.store.error() && this.store.places().length === 0) {
      return 'No se pudieron cargar los lugares';
    }
    const count = this.store.visiblePlaces().length;
    return count === 1 ? '1 lugar disponible' : `${count} lugares disponibles`;
  });

  protected readonly countLabel = computed(() => {
    if (this.store.loading() && this.store.places().length === 0) {
      return 'Cargando…';
    }
    const shown = this.store.visiblePlaces().length;
    const total = this.store.total();
    if (this.store.fit.filterActive() && shown !== total) {
      return `${shown} de ${total} ${total === 1 ? 'lugar' : 'lugares'}`;
    }
    return `${shown} ${shown === 1 ? 'lugar' : 'lugares'}`;
  });

  protected readonly resultsLabel = computed(() => {
    const shown = this.store.visiblePlaces().length;
    const loaded = this.store.places().length;
    const total = this.store.total();
    if (this.store.fit.filterActive() && shown !== total) {
      return `Mostrando ${shown} de ${total} lugares con «Apto para mí»`;
    }
    if (loaded < total) {
      return `Mostrando ${loaded} de ${total} lugares`;
    }
    return shown === 1 ? '1 lugar' : `${shown} lugares`;
  });

  protected readonly urlParams = computed<Record<string, string | null>>(() => {
    const params = filtersToQueryParams(this.store.serverFilters());
    const query = this.store.query().trim();
    return { ...params, q: query || null };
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
    const filters = filtersFromQueryParams((name) => this.route.snapshot.queryParamMap.get(name));
    const initialQuery = this.route.snapshot.queryParamMap.get('q')?.trim() ?? '';
    this.queryInput.set(initialQuery);
    this.store.init(filters, initialQuery);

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

  protected onCategoryChange(value: string): void {
    if (value === '__multiple__') {
      return;
    }
    if (!value) {
      this.store.setCategories(new Set());
      return;
    }
    this.store.setCategories(new Set([value as Place['category']]));
  }

  protected clearFilters(): void {
    if (this.queryTimer) {
      clearTimeout(this.queryTimer);
      this.queryTimer = null;
    }
    this.queryInput.set('');
    this.store.clearFilters();
  }

  protected hasAnyFilter(): boolean {
    return (
      this.store.query().trim().length > 0 ||
      this.store.criteria().size > 0 ||
      this.store.categories().size > 0 ||
      this.store.includePartial() ||
      this.store.confirmedOnly() ||
      this.store.fit.filterActive()
    );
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

  protected stateLabel(state: AccessibilityState): string {
    return ACCESSIBILITY_STATE_META[state].label;
  }

  protected categoryLabelOf(category: Place['category']): string {
    return PLACE_CATEGORY_META[category].label;
  }
}
