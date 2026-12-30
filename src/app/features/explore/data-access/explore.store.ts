import { computed, inject, Injectable, signal } from '@angular/core';

import { AuthStore } from '../../../core/auth/auth.store';
import { APP_CONFIG } from '../../../core/config/app-config';
import { apiErrorMessage } from '../../../core/http/api-error';
import { ToastService } from '../../../core/ui/toast.service';
import {
  DEFAULT_MAP_CENTER,
  countActiveFilters,
  demoPlacesInBounds,
  findDemoPlace,
  FitStore,
  matchesDemoFilters,
  PlacesHttp,
  NO_SERVER_FILTERS,
  type MapBounds,
  type Place,
  type ServerFilters,
} from '../../places';

export interface ExploreFilter {
  readonly query: string;
  readonly categories: ReadonlySet<Place['category']>;
  readonly states: ReadonlySet<Place['overallState']>;
  /** Filtros por criterio (los aplica el servidor en SQL). */
  readonly criteria: ReadonlySet<string>;
  readonly includePartial: boolean;
  readonly confirmedOnly: boolean;
}

const EMPTY_FILTER: ExploreFilter = {
  query: '',
  categories: new Set(),
  states: new Set(),
  criteria: new Set(),
  includePartial: false,
  confirmedOnly: false,
};

/** Estado de la pantalla del mapa. Espejo de `LandingViewModel.kt`. */
@Injectable({ providedIn: 'root' })
export class ExploreStore {
  private readonly config = inject(APP_CONFIG);
  private readonly auth = inject(AuthStore);
  private readonly http = inject(PlacesHttp);
  private readonly fit = inject(FitStore);
  private readonly toasts = inject(ToastService);

  private readonly _places = signal<readonly Place[]>([]);
  private readonly _loadedBounds = signal<MapBounds | null>(null);
  private readonly _mapBounds = signal<MapBounds | null>(null);
  private readonly _mapCenter = signal<{ latitude: number; longitude: number } | null>(null);
  private readonly _zoom = signal(15);
  private readonly _currentLocation = signal<{ latitude: number; longitude: number } | null>(null);
  private readonly _locationDisabled = signal(false);
  private readonly _loading = signal(false);
  private readonly _error = signal<string | null>(null);
  private readonly _filter = signal<ExploreFilter>(EMPTY_FILTER);
  private readonly _searchActive = signal(false);
  private readonly _demoMode = signal(false);
  private readonly _selectedPlace = signal<Place | null>(null);

  readonly places = this._places.asReadonly();
  readonly loadedBounds = this._loadedBounds.asReadonly();
  readonly mapBounds = this._mapBounds.asReadonly();
  readonly mapCenter = this._mapCenter.asReadonly();
  readonly zoom = this._zoom.asReadonly();
  readonly currentLocation = this._currentLocation.asReadonly();
  readonly locationDisabled = this._locationDisabled.asReadonly();
  readonly loading = this._loading.asReadonly();
  readonly error = this._error.asReadonly();
  readonly filter = this._filter.asReadonly();
  readonly searchActive = this._searchActive.asReadonly();
  readonly demoMode = this._demoMode.asReadonly();
  readonly selectedPlace = this._selectedPlace.asReadonly();

  readonly activeFilterCount = computed(() =>
    countActiveFilters({ ...this._filter(), onlyFit: this.fit.filterActive() }),
  );

  /** Filtros que viajan al servidor (compartibles en la URL; nunca necesidades). */
  readonly serverFilters = computed<ServerFilters>(() => {
    const f = this._filter();
    if (f.criteria.size === 0 && f.categories.size === 0) {
      return NO_SERVER_FILTERS;
    }
    return {
      criteria: [...f.criteria],
      includePartial: f.includePartial,
      confirmedOnly: f.confirmedOnly,
      categories: [...f.categories],
    };
  });

  /** Numero de peticion vigente: una respuesta de una peticion anterior se descarta. */
  private requestSeq = 0;

  readonly visiblePlaces = computed(() => {
    const filter = this._filter();
    const query = filter.query.trim().toLowerCase();
    return this._places().filter((place) => {
      if (
        query &&
        !place.name.toLowerCase().includes(query) &&
        !place.address.toLowerCase().includes(query)
      ) {
        return false;
      }
      if (filter.categories.size > 0 && !filter.categories.has(place.category)) {
        return false;
      }
      if (filter.states.size > 0 && !filter.states.has(place.overallState)) {
        return false;
      }
      return this.fit.matches(place.id);
    });
  });

  /** "Buscar en esta zona" solo cuando la cámara se ha movido ≥30 %. */
  readonly showSearchArea = computed(() => {
    const loaded = this._loadedBounds();
    const current = this._mapBounds();
    if (!loaded || !current) {
      return false;
    }
    const latSpan = loaded.maxLat - loaded.minLat;
    const lngSpan = loaded.maxLng - loaded.minLng;
    if (latSpan <= 0 || lngSpan <= 0) {
      return false;
    }
    const loadedCenterLat = (loaded.minLat + loaded.maxLat) / 2;
    const loadedCenterLng = (loaded.minLng + loaded.maxLng) / 2;
    const currentCenterLat = (current.minLat + current.maxLat) / 2;
    const currentCenterLng = (current.minLng + current.maxLng) / 2;
    return (
      Math.abs(currentCenterLat - loadedCenterLat) > latSpan * 0.3 ||
      Math.abs(currentCenterLng - loadedCenterLng) > lngSpan * 0.3 ||
      Math.abs(current.maxLat - current.minLat - latSpan) > latSpan * 0.3
    );
  });

  onCameraIdle(bounds: MapBounds): void {
    this._mapBounds.set(bounds);
    if (this._loadedBounds() === null) {
      void this.loadArea(bounds);
    }
  }

  async loadArea(bounds: MapBounds): Promise<void> {
    if (this._loadedBounds() === bounds) {
      return;
    }
    const seq = ++this.requestSeq;
    this._loading.set(true);
    this._error.set(null);

    if (this.auth.isDemo()) {
      this._places.set(this.demoPlaces(bounds));
      this._loadedBounds.set(bounds);
      this._demoMode.set(true);
      this._loading.set(false);
      return;
    }

    try {
      const pins = await this.http.mapPins(bounds, this.serverFilters());
      if (seq !== this.requestSeq) {
        return; // respuesta obsoleta: se cambió de filtros o de zona mientras tanto
      }
      this._places.set(pins);
      this._loadedBounds.set(bounds);
      this._demoMode.set(false);
      void this.fit.ensureLoaded(pins.map((place) => place.id));
    } catch (error) {
      if (seq !== this.requestSeq) {
        return;
      }
      // Que haya sitios de ejemplo en la zona no depende de los filtros: si no
      // los cumple ninguno, la lista queda vacía, no en error.
      if (this.config.demoFallback && demoPlacesInBounds(bounds).length > 0) {
        this._places.set(this.demoPlaces(bounds));
        this._loadedBounds.set(bounds);
        this._demoMode.set(true);
        this.toasts.show('Sin conexión con el servidor: mostrando lugares de ejemplo.');
      } else {
        this._error.set(apiErrorMessage(error, 'No se pudo cargar la zona.'));
      }
    } finally {
      if (seq === this.requestSeq) {
        this._loading.set(false);
      }
    }
  }

  /** La demo no pide nada al servidor: aplica aquí los mismos filtros. */
  private demoPlaces(bounds: MapBounds): readonly Place[] {
    const filters = this.serverFilters();
    return demoPlacesInBounds(bounds).filter((place) => matchesDemoFilters(place, filters));
  }

  /** Recarga la zona con los filtros vigentes (los filtros por criterio no se aplican sobre lo ya cargado). */
  private reloadWithFilters(): void {
    const bounds = this._mapBounds() ?? this._loadedBounds();
    if (bounds) {
      this._loadedBounds.set(null);
      void this.loadArea(bounds);
    }
  }

  toggleCriterion(token: string): void {
    this._filter.update((filter) => {
      const criteria = new Set(filter.criteria);
      if (criteria.has(token)) {
        criteria.delete(token);
      } else {
        criteria.add(token);
      }
      return { ...filter, criteria };
    });
    this.reloadWithFilters();
  }

  setIncludePartial(value: boolean): void {
    this._filter.update((filter) => ({ ...filter, includePartial: value }));
    this.reloadWithFilters();
  }

  setConfirmedOnly(value: boolean): void {
    this._filter.update((filter) => ({ ...filter, confirmedOnly: value }));
    this.reloadWithFilters();
  }

  /** Aplica filtros leídos de la URL (una sola recarga). */
  applyServerFilters(f: ServerFilters): void {
    this._filter.update((filter) => ({
      ...filter,
      criteria: new Set(f.criteria),
      includePartial: f.includePartial,
      confirmedOnly: f.confirmedOnly,
      categories: new Set(f.categories as Place['category'][]),
    }));
    this.reloadWithFilters();
  }

  async bootstrap(): Promise<void> {
    if (this._mapCenter() !== null) {
      return;
    }
    if (this.auth.isDemo()) {
      // La demo usa el catálogo real de Oviedo (Overture): centramos siempre
      // ahí para que se vean los sitios aunque el GPS esté en otra ciudad.
      this._locationDisabled.set(false);
      this._mapCenter.set(DEFAULT_MAP_CENTER);
      this._zoom.set(14);
      return;
    }
    await this.refreshLocation();
  }

  async refreshLocation(): Promise<void> {
    const position = await getBrowserPosition();
    if (position) {
      this._currentLocation.set(position);
      this._locationDisabled.set(false);
      this._mapCenter.set(position);
    } else {
      this._locationDisabled.set(true);
      if (this._mapCenter() === null) {
        this._mapCenter.set(DEFAULT_MAP_CENTER);
      }
    }
  }

  onMyLocation(): void {
    const location = this._currentLocation();
    if (!location) {
      void this.refreshLocation();
      return;
    }
    this._mapCenter.set({ ...location });
    this._zoom.set(16);
  }

  zoomIn(): void {
    this._zoom.update((zoom) => Math.min(20, zoom + 1));
  }

  zoomOut(): void {
    this._zoom.update((zoom) => Math.max(5, zoom - 1));
  }

  onZoomChange(zoom: number): void {
    if (Number.isFinite(zoom)) {
      this._zoom.set(zoom);
    }
  }

  select(place: Place): void {
    this._selectedPlace.set(place);
  }

  clearSelection(): void {
    this._selectedPlace.set(null);
  }

  centerOn(place: Pick<Place, 'latitude' | 'longitude'>): void {
    this._mapCenter.set({ latitude: place.latitude, longitude: place.longitude });
  }

  /** Centra el mapa en el lugar y acerca lo suficiente para leer su entorno. */
  focusOn(place: Pick<Place, 'latitude' | 'longitude'>): void {
    this.centerOn(place);
    this._zoom.update((zoom) => Math.max(zoom, 17));
  }

  selectFromSearch(place: Place): void {
    this.focusOn(place);
    this._filter.update((filter) => ({ ...filter, query: '' }));
  }

  addPlace(place: Place): void {
    this._places.update((places) =>
      places.some((item) => item.id === place.id) ? places : [...places, place],
    );
    this._demoMode.set(false);
    this.focusOn(place);
    this._filter.update((filter) => ({ ...filter, query: '' }));
    void this.fit.ensureLoaded([place.id]);
  }

  setQuery(query: string): void {
    this._filter.update((filter) => ({ ...filter, query }));
  }

  toggleCategory(category: Place['category']): void {
    this._filter.update((filter) => {
      const categories = new Set(filter.categories);
      if (categories.has(category)) {
        categories.delete(category);
      } else {
        categories.add(category);
      }
      return { ...filter, categories };
    });
    this.reloadWithFilters();
  }

  toggleState(state: Place['overallState']): void {
    this._filter.update((filter) => {
      const states = new Set(filter.states);
      if (states.has(state)) {
        states.delete(state);
      } else {
        states.add(state);
      }
      return { ...filter, states };
    });
  }

  /** Quita los filtros y conserva el texto buscado. */
  clearFilters(): void {
    this.fit.clearFilter();
    const hadServerFilters = this.serverFilters() !== NO_SERVER_FILTERS;
    this._filter.update((filter) => ({ ...EMPTY_FILTER, query: filter.query }));
    if (hadServerFilters) {
      this.reloadWithFilters();
    }
  }

  setStates(states: ReadonlySet<Place['overallState']>): void {
    this._filter.update((filter) => ({ ...filter, states: new Set(states) }));
  }

  setSearchActive(active: boolean): void {
    this._searchActive.set(active);
  }

  /** Demo local: si el lugar pertenece al catálogo de ejemplo. */
  isDemoPlace(id: string): boolean {
    return findDemoPlace(id) !== undefined;
  }
}

function getBrowserPosition(): Promise<{ latitude: number; longitude: number } | null> {
  if (typeof navigator === 'undefined' || !navigator.geolocation) {
    return Promise.resolve(null);
  }
  return new Promise((resolve) => {
    navigator.geolocation.getCurrentPosition(
      (position) =>
        resolve({
          latitude: position.coords.latitude,
          longitude: position.coords.longitude,
        }),
      () => resolve(null),
      { enableHighAccuracy: false, timeout: 5000, maximumAge: 60_000 },
    );
  });
}
