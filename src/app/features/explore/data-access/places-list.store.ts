import { computed, inject, Injectable, signal } from '@angular/core';

import { AuthStore } from '../../../core/auth/auth.store';
import { apiErrorMessage } from '../../../core/http/api-error';
import {
  DEMO_PLACES,
  FitStore,
  countActiveFilters,
  demoPlacesInBounds,
  matchesDemoFilters,
  NO_SERVER_FILTERS,
  PlacesHttp,
  fitResultReason,
  type FitResultKey,
  type MapBounds,
  type Place,
  type ServerFilters,
} from '../../places';

const PAGE_SIZE = 20;

export interface PlacesGroupItem {
  readonly place: Place;
  /** Motivo de la pega en los grupos con salvedades o fallos. */
  readonly reason: string;
}

export interface PlacesGroup {
  readonly key: FitResultKey;
  readonly label: string;
  readonly open: boolean;
  readonly count: number;
  readonly places: readonly Place[];
  readonly items: readonly PlacesGroupItem[];
}

const GROUP_DEFS: readonly {
  readonly key: FitResultKey;
  readonly label: string;
  readonly open: boolean;
}[] = [
  { key: 'encaja', label: 'Encajan contigo', open: true },
  { key: 'con_reservas', label: 'Con salvedades', open: true },
  { key: 'no_encaja', label: 'No encajan', open: false },
  { key: 'faltan_datos', label: 'Faltan datos', open: false },
];

/**
 * Estado de la pantalla de lista: filtros de servidor (criterios, parciales,
 * confirmados y categorías), búsqueda por texto, paginación y filtro local
 * «Apto para mí» (los resultados se piden por lotes a /me/fit).
 */
@Injectable({ providedIn: 'root' })
export class PlacesListStore {
  private readonly auth = inject(AuthStore);
  private readonly http = inject(PlacesHttp);
  readonly fit = inject(FitStore);

  private readonly _places = signal<readonly Place[]>([]);
  private readonly _total = signal(0);
  private readonly _loading = signal(false);
  private readonly _loadingMore = signal(false);
  private readonly _error = signal<string | null>(null);
  private readonly _query = signal('');
  private readonly _criteria = signal<ReadonlySet<string>>(new Set());
  private readonly _includePartial = signal(false);
  private readonly _confirmedOnly = signal(false);
  private readonly _categories = signal<ReadonlySet<Place['category']>>(new Set());
  private readonly _demoMode = signal(false);
  /** Zona visible del mapa desde la que se abrió la lista (opcional). */
  private readonly _bounds = signal<MapBounds | null>(null);
  /** Estados generales con los que se abrió la lista desde el mapa. */
  private readonly _states = signal<ReadonlySet<Place['overallState']>>(new Set());

  private requestSeq = 0;

  readonly places = this._places.asReadonly();
  readonly total = this._total.asReadonly();
  readonly loading = this._loading.asReadonly();
  readonly loadingMore = this._loadingMore.asReadonly();
  readonly error = this._error.asReadonly();
  readonly query = this._query.asReadonly();
  readonly criteria = this._criteria.asReadonly();
  readonly includePartial = this._includePartial.asReadonly();
  readonly confirmedOnly = this._confirmedOnly.asReadonly();
  readonly categories = this._categories.asReadonly();
  readonly demoMode = this._demoMode.asReadonly();
  readonly bounds = this._bounds.asReadonly();
  readonly states = this._states.asReadonly();

  readonly serverFilters = computed<ServerFilters>(() => {
    const criteria = [...this._criteria()];
    const categories = [...this._categories()];
    if (criteria.length === 0 && categories.length === 0) {
      return NO_SERVER_FILTERS;
    }
    return {
      criteria,
      includePartial: this._includePartial(),
      confirmedOnly: this._confirmedOnly(),
      categories,
    };
  });

  readonly visiblePlaces = computed(() => {
    const bounds = this._bounds();
    const states = this._states();
    const query = bounds ? this._query().trim().toLowerCase() : '';
    return this._places().filter((place) => {
      if (states.size > 0 && !states.has(place.overallState)) {
        return false;
      }
      if (
        query &&
        !place.name.toLowerCase().includes(query) &&
        !place.address.toLowerCase().includes(query)
      ) {
        return false;
      }
      return this.fit.matches(place.id);
    });
  });

  /** «Apto para mí» disponible: con sesión real y perfil/consentimiento. */
  readonly groupsMode = computed(() => this.fit.enabled() && this.fit.unavailable() === null);

  /** Grupos por resultado de «Apto para mí», en orden y sin los vacíos. */
  readonly groups = computed<readonly PlacesGroup[]>(() => {
    if (!this.groupsMode()) {
      return [];
    }
    const buckets = new Map<FitResultKey, PlacesGroupItem[]>();
    for (const def of GROUP_DEFS) {
      buckets.set(def.key, []);
    }
    for (const place of this.visiblePlaces()) {
      const fit = this.fit.resultFor(place.id);
      const key: FitResultKey = fit?.available && fit.result ? fit.result : 'faltan_datos';
      buckets.get(key)!.push({ place, reason: fitResultReason(fit) });
    }
    return GROUP_DEFS.map((def) => {
      const items = buckets.get(def.key) ?? [];
      return {
        key: def.key,
        label: def.label,
        open: def.open,
        count: items.length,
        places: items.map((item) => item.place),
        items,
      };
    }).filter((group) => group.count > 0);
  });

  readonly activeFilterCount = computed(() =>
    countActiveFilters({
      categories: this._categories(),
      criteria: this._criteria(),
      states: this._states(),
      confirmedOnly: this._confirmedOnly(),
      onlyFit: this.fit.filterActive(),
    }),
  );

  readonly hasMore = computed(
    () =>
      this._bounds() === null &&
      this._places().length < this._total() &&
      !this._loading() &&
      !this._loadingMore(),
  );

  /** Filtros iniciales leídos de la URL. */
  init(
    filters: ServerFilters,
    query: string,
    bounds: MapBounds | null = null,
    states: readonly Place['overallState'][] = [],
  ): void {
    this._criteria.set(new Set(filters.criteria));
    this._includePartial.set(filters.includePartial);
    this._confirmedOnly.set(filters.confirmedOnly);
    this._categories.set(new Set(filters.categories as Place['category'][]));
    this._query.set(query);
    this._bounds.set(bounds);
    this._states.set(new Set(states));
    void this.load();
  }

  setQuery(query: string): void {
    if (this._query() === query) {
      return;
    }
    this._query.set(query);
    void this.load();
  }

  setIncludePartial(value: boolean): void {
    this._includePartial.set(value);
    void this.load();
  }

  setConfirmedOnly(value: boolean): void {
    this._confirmedOnly.set(value);
    void this.load();
  }

  toggleCriterion(token: string): void {
    const next = new Set(this._criteria());
    if (next.has(token)) {
      next.delete(token);
    } else {
      next.add(token);
    }
    this._criteria.set(next);
    void this.load();
  }

  toggleCategory(category: Place['category']): void {
    const next = new Set(this._categories());
    if (next.has(category)) {
      next.delete(category);
    } else {
      next.add(category);
    }
    this._categories.set(next);
    void this.load();
  }

  /** Quita los filtros y conserva el texto buscado. */
  clearFilters(): void {
    this.fit.clearFilter();
    this._criteria.set(new Set());
    this._includePartial.set(false);
    this._confirmedOnly.set(false);
    this._categories.set(new Set());
    this._states.set(new Set());
    void this.load();
  }

  /** Empezar de cero: filtros y texto. Lo usa el estado vacío de la lista. */
  clearAll(): void {
    this._query.set('');
    this.clearFilters();
  }

  async load(): Promise<void> {
    const seq = ++this.requestSeq;
    this._loading.set(true);
    this._loadingMore.set(false);
    this._error.set(null);

    if (this.auth.isDemo()) {
      const bounds = this._bounds();
      const source = bounds ? demoPlacesInBounds(bounds) : DEMO_PLACES;
      const query = this._query().trim().toLowerCase();
      const filters = this.serverFilters();
      const filtered = source.filter((place) => {
        if (
          query &&
          !place.name.toLowerCase().includes(query) &&
          !place.address.toLowerCase().includes(query)
        ) {
          return false;
        }
        return matchesDemoFilters(place, filters);
      });
      this._places.set(filtered);
      this._total.set(filtered.length);
      this._demoMode.set(true);
      this._loading.set(false);
      return;
    }

    try {
      const bounds = this._bounds();
      if (bounds) {
        const places = await this.http.mapPins(bounds, this.serverFilters());
        if (seq !== this.requestSeq) {
          return;
        }
        this._places.set(places);
        this._total.set(places.length);
        this._demoMode.set(false);
        void this.fit.ensureLoaded(places.map((place) => place.id));
        return;
      }
      const page = await this.http.list({
        search: this._query(),
        limit: PAGE_SIZE,
        offset: 0,
        filters: this.serverFilters(),
      });
      if (seq !== this.requestSeq) {
        return;
      }
      this._places.set(page.places);
      this._total.set(page.total);
      this._demoMode.set(false);
      void this.fit.ensureLoaded(page.places.map((place) => place.id));
    } catch (error) {
      if (seq !== this.requestSeq) {
        return;
      }
      this._error.set(apiErrorMessage(error, 'No se pudieron cargar los lugares.'));
    } finally {
      if (seq === this.requestSeq) {
        this._loading.set(false);
      }
    }
  }

  async loadMore(): Promise<void> {
    if (this._bounds() !== null || !this.hasMore() || this._loadingMore() || this._loading()) {
      return;
    }
    if (this.auth.isDemo()) {
      return;
    }
    const seq = this.requestSeq;
    this._loadingMore.set(true);
    this._error.set(null);
    try {
      const page = await this.http.list({
        search: this._query(),
        limit: PAGE_SIZE,
        offset: this._places().length,
        filters: this.serverFilters(),
      });
      if (seq !== this.requestSeq) {
        return;
      }
      const existing = new Set(this._places().map((place) => place.id));
      const appended = page.places.filter((place) => !existing.has(place.id));
      this._places.update((list) => [...list, ...appended]);
      this._total.set(page.total);
      void this.fit.ensureLoaded(page.places.map((place) => place.id));
    } catch (error) {
      if (seq !== this.requestSeq) {
        return;
      }
      this._error.set(apiErrorMessage(error, 'No se pudieron cargar más lugares.'));
    } finally {
      if (seq === this.requestSeq) {
        this._loadingMore.set(false);
      }
    }
  }

  retry(): Promise<void> {
    return this.load();
  }
}
