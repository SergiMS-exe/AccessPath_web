import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';

import { AuthStore } from '../../../core/auth/auth.store';
import { ExploreStore } from './explore.store';
import type { Place } from '../../places/domain/place.model';

function place(id: string, category: Place['category'], state: Place['overallState']): Place {
  return {
    id,
    name: `Lugar ${id}`,
    address: 'Calle Mayor, Madrid',
    latitude: 40.4,
    longitude: -3.7,
    category,
    imageUrl: null,
    description: null,
    overallState: state,
    dimensions: [],
  };
}

describe('ExploreStore', () => {
  let store: ExploreStore;

  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    store = TestBed.inject(ExploreStore);
    store.addPlace(place('1', 'cafe', 'green'));
    store.addPlace(place('2', 'park', 'red'));
    store.addPlace(place('3', 'museum', 'no_data'));
  });

  it('filtra por texto sobre nombre y dirección', () => {
    store.setQuery('lugar 2');
    expect(store.visiblePlaces().map((item) => item.id)).toEqual(['2']);

    store.setQuery('mayor');
    expect(store.visiblePlaces()).toHaveLength(3);
  });

  it('combina categoría y estado', () => {
    store.toggleCategory('cafe');
    store.toggleCategory('museum');
    expect(store.visiblePlaces().map((item) => item.id)).toEqual(['1', '3']);

    store.toggleState('green');
    expect(store.visiblePlaces().map((item) => item.id)).toEqual(['1']);
  });

  it('cuenta cada filtro puesto, sin el texto ni «con salvedades»', () => {
    store.setQuery('algo');
    store.setIncludePartial(true);
    store.setConfirmedOnly(true);
    expect(store.activeFilterCount()).toBe(0);
    store.toggleState('red');
    store.toggleState('yellow');
    store.toggleCategory('park');
    expect(store.activeFilterCount()).toBe(3);
    store.toggleCriterion('acceso.entrada');
    expect(store.activeFilterCount()).toBe(5);
  });

  it('«Quitar filtros» conserva el texto buscado', () => {
    store.setQuery('algo');
    store.toggleState('red');
    store.toggleCategory('park');
    store.toggleCriterion('acceso.entrada');
    store.clearFilters();
    expect(store.filter()).toEqual({
      query: 'algo',
      categories: new Set(),
      states: new Set(),
      criteria: new Set(),
      includePartial: false,
      confirmedOnly: false,
    });
  });

  it('en modo demo los criterios reducen los sitios', () => {
    TestBed.inject(AuthStore).enterDemo();
    store.onCameraIdle({ minLat: 43, maxLat: 44, minLng: -7, maxLng: -5 });
    const all = store.visiblePlaces().length;
    store.toggleCriterion('acceso.entrada');
    expect(store.visiblePlaces().length).toBeGreaterThan(0);
    expect(store.visiblePlaces().length).toBeLessThan(all);
  });

  it('conserva el lugar seleccionado al navegar (detalle y vuelta)', () => {
    const first = store.visiblePlaces()[0];
    store.select(first);
    expect(store.selectedPlace()?.id).toBe(first.id);

    store.clearSelection();
    expect(store.selectedPlace()).toBeNull();
  });

  it('limita el zoom a los rangos del mapa', () => {
    for (let i = 0; i < 12; i += 1) {
      store.zoomIn();
    }
    expect(store.zoom()).toBe(20);
    for (let i = 0; i < 25; i += 1) {
      store.zoomOut();
    }
    expect(store.zoom()).toBe(5);
  });

  describe('filtros por criterio (en el servidor)', () => {
    const bounds = { minLat: 43, maxLat: 44, minLng: -6, maxLng: -5 };

    it('envía los filtros al servidor, normalizados, y recarga al cambiarlos', async () => {
      const http = TestBed.inject(HttpTestingController);
      store.onCameraIdle(bounds);
      http.expectOne((r) => r.url.endsWith('/places/map')).flush({ data: [] });
      await Promise.resolve();

      store.toggleCriterion('acceso.entrada');
      store.setIncludePartial(true);
      store.setConfirmedOnly(true);
      const reqs = http.match((r) => r.url.endsWith('/places/map'));
      const last = reqs.at(-1);
      expect(last?.request.params.get('criteria')).toBe('acceso.entrada');
      expect(last?.request.params.get('include_partial')).toBe('true');
      expect(last?.request.params.get('confirmed_only')).toBe('true');
      reqs.forEach((r) => r.flush({ data: [] }));
      expect(store.activeFilterCount()).toBeGreaterThan(0);
    });

    it('descarta la respuesta de una petición obsoleta', async () => {
      const http = TestBed.inject(HttpTestingController);
      store.onCameraIdle(bounds);
      const first = http.expectOne((r) => r.url.endsWith('/places/map'));
      store.toggleCriterion('aseos.existe'); // segunda petición, la vigente
      const second = http.expectOne((r) => r.url.endsWith('/places/map'));

      second.flush({
        data: [
          {
            id: 2,
            name: 'Vigente',
            latitude: 43.5,
            longitude: -5.5,
            category: 'cafe',
            overall_state: 'green',
            dimensions: [],
          },
        ],
      });
      await Promise.resolve();
      first.flush({
        data: [
          {
            id: 1,
            name: 'Obsoleto',
            latitude: 43.5,
            longitude: -5.5,
            category: 'cafe',
            overall_state: 'green',
            dimensions: [],
          },
        ],
      });
      await Promise.resolve();
      await Promise.resolve();
      expect(store.places().map((p) => p.name)).not.toContain('Obsoleto');
    });

    it('«Quitar filtros» quita criterios y parciales', () => {
      store.toggleCriterion('aseos.existe');
      store.setIncludePartial(true);
      store.clearFilters();
      expect(store.filter().criteria.size).toBe(0);
      expect(store.filter().includePartial).toBe(false);
      expect(store.activeFilterCount()).toBe(0);
    });
  });
});
