import {
  ChangeDetectionStrategy,
  Component,
  computed,
  effect,
  inject,
  signal,
  untracked,
  viewChild,
} from '@angular/core';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';

import { Icon } from '../../../../shared/ui/icon/icon';
import { delayedLoading } from '../../../../shared/ui/skeleton/loading-state';
import { Skeleton } from '../../../../shared/ui/skeleton/skeleton';
import {
  ACCESSIBILITY_STATE_META,
  ACCESSIBILITY_STATES,
  DEFAULT_MAP_CENTER,
  FIT_RESULT_META,
  FitStore,
  PlacePin,
  filtersFromQueryParams,
  filtersToQueryParams,
  fitLabelText,
  hasServerFilters,
  type AccessibilityState,
  type Place,
} from '../../../places';
import { AuthStore } from '../../../../core/auth/auth.store';
import { DrawerService } from '../../../../core/layout/drawer.service';
import { ViewportService } from '../../../../core/layout/viewport.service';
import { ThemeService } from '../../../../core/config/theme.service';
import { ExploreStore } from '../../data-access/explore.store';
import { FiltersPanel } from '../../components/filters-panel';
import { MapCanvas } from '../../components/map-canvas';
import { MapControls } from '../../components/map-controls';
import { PlaceSheet } from '../../components/place-sheet';
import { SearchBar } from '../../components/search-bar';

/**
 * Pantalla principal. En móvil, mapa a pantalla completa con el buscador arriba
 * y, abajo, la barra «n sitios en esta zona · Ver lista» o la ficha del sitio
 * elegido. En escritorio, columna fija con buscador y lista a la izquierda.
 */
@Component({
  selector: 'app-explore-page',
  imports: [
    Icon,
    RouterLink,
    PlacePin,
    FiltersPanel,
    MapCanvas,
    MapControls,
    PlaceSheet,
    SearchBar,
    Skeleton,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './explore.page.html',
})
export class ExplorePage {
  protected readonly store = inject(ExploreStore);
  protected readonly fit = inject(FitStore);
  protected readonly theme = inject(ThemeService);
  private readonly auth = inject(AuthStore);
  protected readonly defaultCenter = DEFAULT_MAP_CENTER;
  private readonly drawer = inject(DrawerService);
  private readonly router = inject(Router);
  private readonly searchBar = viewChild(SearchBar);
  protected readonly mobile = inject(ViewportService).isMobile;
  protected readonly filtersOpen = signal(false);

  protected readonly loadingSkeleton = delayedLoading(
    () => this.store.loading() && this.store.visiblePlaces().length === 0,
  );
  protected readonly countText = computed(() => {
    const count = this.store.visiblePlaces().length;
    if (count === 0 && (this.store.loading() || this.loadingSkeleton())) {
      return 'Cargando sitios…';
    }
    if (count === 0 && this.store.error()) {
      return 'No se pudo cargar la zona';
    }
    return count === 1 ? '1 sitio en esta zona' : `${count} sitios en esta zona`;
  });

  private readonly route = inject(ActivatedRoute);

  /** Parámetros para saltar a la lista manteniendo filtros y texto buscado. */
  protected readonly listQueryParams = computed<Record<string, string>>(() => {
    const params: Record<string, string> = {};
    const raw = filtersToQueryParams(this.store.serverFilters());
    for (const [key, value] of Object.entries(raw)) {
      if (value) {
        params[key] = value;
      }
    }
    const query = this.store.filter().query.trim();
    if (query) {
      params['q'] = query;
    }
    const states = [...this.store.filter().states].sort().join(',');
    if (states) {
      params['estados'] = states;
    }
    const bounds = this.store.loadedBounds();
    if (bounds) {
      params['min_lat'] = String(bounds.minLat);
      params['max_lat'] = String(bounds.maxLat);
      params['min_lng'] = String(bounds.minLng);
      params['max_lng'] = String(bounds.maxLng);
    }
    return params;
  });

  constructor() {
    // Los filtros normales viajan en la URL para compartir la búsqueda
    // (criterios, parciales, confirmados, categorías). Las necesidades del
    // perfil y «Apto para mí» NUNCA van en la URL.
    const param = (name: string) => this.route.snapshot.queryParamMap.get(name);
    // Al volver de la lista mandan sus filtros aunque no quede ninguno puesto.
    const fromList = this.router.getCurrentNavigation()?.extras.state?.['fromList'] === true;
    const initial = filtersFromQueryParams(param);
    if (fromList || hasServerFilters(initial)) {
      this.store.applyServerFilters(initial);
    }
    const initialQuery = param('q')?.trim() ?? '';
    if (fromList || initialQuery) {
      this.store.setQuery(initialQuery);
    }
    const initialStates = (param('estados') ?? '').split(',');
    const states = ACCESSIBILITY_STATES.filter((state) => initialStates.includes(state));
    if (states.length > 0) {
      this.store.setStates(new Set(states));
    }
    effect(() => {
      const params = {
        ...filtersToQueryParams(this.store.serverFilters()),
        estados: [...this.store.filter().states].sort().join(',') || null,
      };
      untracked(() => {
        void this.router.navigate([], {
          relativeTo: this.route,
          queryParams: params,
          queryParamsHandling: 'merge',
          replaceUrl: true,
        });
      });
    });
    // «Apto para mí» se recalcula si cambia la sesión o la lista de lugares.
    effect(() => {
      const places = this.store.places();
      this.auth.user();
      untracked(() => void this.fit.ensureLoaded(places.map((place) => place.id)));
    });
    void this.store.bootstrap();
  }

  protected retryFit(): void {
    void this.fit.retry(this.store.places().map((place) => place.id));
  }

  protected openMenu(): void {
    this.searchBar()?.deactivate();
    this.drawer.show();
  }

  protected closeSearch(): void {
    this.searchBar()?.blur();
  }

  protected onPlaceSelected(place: Place): void {
    this.store.select(place);
    this.store.selectFromSearch(place);
  }

  protected selectPlace(place: Place): void {
    this.store.select(place);
    this.store.focusOn(place);
  }

  /** Un clic en el mapa (sin arrastrar ni hacer zoom) cierra la ficha. */
  protected onMapClick(): void {
    this.store.clearSelection();
  }

  protected openDetails(place: Place): void {
    void this.router.navigate(['/lugares', place.id]);
  }

  protected searchThisArea(): void {
    const bounds = this.store.mapBounds();
    if (bounds) {
      void this.store.loadArea(bounds);
    }
  }

  protected pinState(place: Place): AccessibilityState {
    const fit = this.fit.resultFor(place.id);
    return fit?.available && fit.result ? FIT_RESULT_META[fit.result].state : place.overallState;
  }

  protected resultText(place: Place): string {
    return (
      fitLabelText(this.fit.resultFor(place.id)) ??
      ACCESSIBILITY_STATE_META[place.overallState].label
    );
  }
}
