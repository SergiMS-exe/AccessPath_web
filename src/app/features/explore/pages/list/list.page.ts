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
  FitBadge,
  PLACE_CATEGORIES,
  PLACE_CATEGORY_META,
  filtersFromQueryParams,
  filtersToQueryParams,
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
    FitBadge,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <app-mobile-header title="Lugares" [subtitle]="countLabel()">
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
      class="mx-auto w-full max-w-page px-4 pb-12 lg:px-8 lg:py-8"
      [attr.aria-busy]="store.loading() || loadingSkeleton() ? 'true' : 'false'"
    >
      <header class="mb-5 hidden items-end justify-between gap-4 lg:flex">
        <div>
          <p class="font-mono text-[12px] text-ink-3">Explorar</p>
          <h1 class="mt-1 text-[28px] font-semibold tracking-tight text-ink">Lugares</h1>
          <p class="mt-1 text-[14px] text-ink-2">
            Lista de sitios verificados con los filtros de accesibilidad del mapa.
          </p>
        </div>
        <a
          routerLink="/mapa"
          [queryParams]="linkParams()"
          class="inline-flex min-h-11 items-center gap-2 rounded-xl border border-line bg-surface px-4 text-[13px] font-semibold text-primary transition-colors hover:bg-surface-variant"
        >
          <app-icon name="map" [size]="18" aria-hidden="true" />
          Ver en el mapa
        </a>
      </header>

      <div class="max-w-xl">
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

      <div class="-mx-4 mt-3 lg:mx-0">
        <fieldset class="px-4">
          <legend class="text-[13px] font-semibold text-ink-2">Categoría</legend>
          <div
            class="mt-1.5 flex gap-2 overflow-x-auto pb-1 thin-scroll"
            role="group"
            aria-label="Filtrar por categoría"
          >
            @for (category of categories; track category) {
              <button
                type="button"
                class="min-h-10 flex-none rounded-lg border px-3 text-[12px] font-medium transition-colors"
                [class]="
                  store.categories().has(category)
                    ? 'border-primary bg-primary text-on-primary'
                    : 'border-line bg-surface text-ink-2 hover:bg-surface-variant'
                "
                [attr.aria-pressed]="store.categories().has(category)"
                (click)="store.toggleCategory(category)"
              >
                {{ categoryLabelOf(category) }}
              </button>
            }
          </div>
        </fieldset>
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
          class="mt-3 inline-flex items-center gap-1.5 rounded-full bg-warning/15 px-2.5 py-1 text-[11px] font-semibold text-warning"
        >
          <span class="size-1.5 rounded-full bg-warning"></span>
          Demo · Oviedo
        </p>
      }

      @if (loadingSkeleton() || (store.loading() && store.places().length === 0)) {
        <div
          class="mt-4 flex flex-col gap-2.5 transition-opacity duration-150"
          [class.opacity-0]="!loadingSkeleton()"
          [class.ap-skeleton-group]="loadingSkeleton()"
          aria-hidden="true"
        >
          @for (row of [1, 2, 3, 4, 5]; track row) {
            <div class="rounded-2xl bg-surface p-4 shadow-e1">
              <div class="flex items-center gap-3">
                <app-skeleton class="size-11 flex-none rounded-xl"></app-skeleton>
                <div class="min-w-0 flex-1 space-y-2">
                  <app-skeleton class="h-4 w-1/2 rounded-md"></app-skeleton>
                  <app-skeleton class="h-3 w-2/3 rounded-md"></app-skeleton>
                </div>
                <app-skeleton class="size-5 flex-none rounded-md"></app-skeleton>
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
                class="mt-3 inline-flex min-h-11 items-center gap-2 rounded-xl bg-primary px-4 text-[13px] font-semibold text-on-primary"
              >
                <app-icon name="map" [size]="18" /> Explorar el mapa
              </a>
            }
          </app-empty-state>
        </div>
      } @else {
        <div class="mt-4 flex flex-wrap items-center justify-between gap-2">
          <p class="text-[13px] text-ink-2">{{ resultsLabel() }}</p>
          @if (store.fit.loading()) {
            <p class="text-[12px] text-ink-3" role="status">Calculando «Apto para mí»…</p>
          }
        </div>

        @if (store.error()) {
          <div
            class="mt-3 flex items-center justify-between gap-3 rounded-xl bg-error-container px-4 py-2.5 text-[13px] text-on-error-container"
            role="alert"
          >
            <span>{{ store.error() }}</span>
            <button
              type="button"
              class="min-h-10 flex-none rounded-lg px-2 font-semibold underline"
              (click)="retry()"
            >
              Reintentar
            </button>
          </div>
        }

        <ul
          class="mt-3 flex flex-col gap-2.5 transition-opacity duration-150"
          [class.opacity-60]="store.loading()"
        >
          @for (place of store.visiblePlaces(); track place.id) {
            <li>
              <a
                [routerLink]="['/lugares', place.id]"
                class="flex items-center gap-3 rounded-2xl bg-surface p-4 shadow-e1 transition-colors hover:bg-surface-variant"
              >
                <span
                  class="grid size-11 flex-none place-items-center rounded-xl bg-primary/10 text-primary"
                  aria-hidden="true"
                >
                  <app-icon [name]="categoryIcon(place)" [size]="22" />
                </span>
                <span class="min-w-0 flex-1">
                  <span class="block truncate text-[15px] font-semibold text-ink">{{
                    place.name
                  }}</span>
                  <span class="mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[12px]">
                    <span class="font-medium text-ink-3">{{ categoryLabel(place) }}</span>
                    @if (place.address) {
                      <span class="text-ink-3" aria-hidden="true">·</span>
                      <span class="min-w-0 truncate text-ink-2">{{ place.address }}</span>
                    }
                  </span>
                  @if (store.fit.resultFor(place.id); as fit) {
                    @if (fit.available && fit.result) {
                      <span class="mt-2 block">
                        <app-fit-badge [fit]="fit" />
                      </span>
                    }
                  }
                </span>
                <app-icon name="chevron_right" [size]="20" class="text-ink-3" aria-hidden="true" />
              </a>
            </li>
          }
        </ul>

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
          <p class="mt-6 text-[10px] leading-relaxed text-ink-3">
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

  protected readonly loadingStatus = computed(() => {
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
    const total = this.store.total();
    if (this.store.fit.filterActive() && shown !== total) {
      return `Mostrando ${shown} de ${total} lugares con «Apto para mí»`;
    }
    if (shown !== total && this.store.places().length < total) {
      return `Mostrando ${shown} de ${total} lugares`;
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

  protected categoryIcon(place: Place): string {
    return PLACE_CATEGORY_META[place.category].icon;
  }

  protected categoryLabel(place: Place): string {
    return PLACE_CATEGORY_META[place.category].label;
  }

  protected categoryLabelOf(category: Place['category']): string {
    return PLACE_CATEGORY_META[category].label;
  }
}
