import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';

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
    store.setCategories(new Set(['cafe', 'museum']));
    expect(store.visiblePlaces().map((item) => item.id)).toEqual(['1', '3']);

    store.setStates(new Set(['green']));
    expect(store.visiblePlaces().map((item) => item.id)).toEqual(['1']);
  });

  it('informa del número de filtros activos sin contar el texto', () => {
    expect(store.activeFilterCount()).toBe(0);
    store.setQuery('algo');
    expect(store.activeFilterCount()).toBe(0);
    store.setStates(new Set(['red']));
    store.setCategories(new Set(['park']));
    expect(store.activeFilterCount()).toBe(2);
    store.clearFilters();
    expect(store.filter()).toEqual({ query: '', categories: new Set(), states: new Set() });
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
});
