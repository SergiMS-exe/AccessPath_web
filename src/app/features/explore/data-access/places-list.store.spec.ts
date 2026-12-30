import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';

import { AuthStore } from '../../../core/auth/auth.store';
import { PlacesListStore } from './places-list.store';

describe('PlacesListStore', () => {
  let store: PlacesListStore;
  let http: HttpTestingController;

  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    store = TestBed.inject(PlacesListStore);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  it('envía búsqueda, criterios y categorías al servidor antes de paginar', async () => {
    store.init(
      {
        criteria: ['acceso.entrada'],
        includePartial: true,
        confirmedOnly: true,
        categories: ['hotel', 'cafe'],
      },
      'centro',
    );
    const req = http.expectOne((r) => r.url.endsWith('/api/v1/places'));
    expect(req.request.params.get('search')).toBe('centro');
    expect(req.request.params.get('criteria')).toBe('acceso.entrada');
    expect(req.request.params.get('include_partial')).toBe('true');
    expect(req.request.params.get('confirmed_only')).toBe('true');
    expect(req.request.params.get('category')).toBe('cafe,hotel');
    expect(req.request.params.get('limit')).toBe('20');
    expect(req.request.params.get('offset')).toBe('0');

    req.flush({
      data: {
        places: [
          {
            id: 1,
            code: 'p1',
            name: 'Café Centro',
            address: 'Calle Mayor 1',
            latitude: 43.36,
            longitude: -5.85,
            category: 'cafe',
          },
        ],
        total: 25,
        limit: 20,
        offset: 0,
      },
    });
    await Promise.resolve();
    await Promise.resolve();

    expect(store.places()).toHaveLength(1);
    expect(store.places()[0].category).toBe('cafe');
    expect(store.total()).toBe(25);
    expect(store.hasMore()).toBe(true);
  });

  it('pide la página siguiente con offset y añade sin duplicar', async () => {
    store.init({ criteria: [], includePartial: false, confirmedOnly: false, categories: [] }, '');
    http
      .expectOne((r) => r.url.endsWith('/api/v1/places'))
      .flush({
        data: {
          places: [
            {
              id: 1,
              code: 'p1',
              name: 'Uno',
              latitude: 1,
              longitude: 2,
              category: 'cafe',
            },
          ],
          total: 2,
          limit: 1,
          offset: 0,
        },
      });
    await Promise.resolve();
    await Promise.resolve();

    const loadingMore = store.loadMore();
    const req = http.expectOne((r) => r.url.endsWith('/api/v1/places'));
    expect(req.request.params.get('offset')).toBe('1');
    req.flush({
      data: {
        places: [
          {
            id: 2,
            code: 'p2',
            name: 'Dos',
            latitude: 1,
            longitude: 2,
            category: 'park',
          },
        ],
        total: 2,
        limit: 1,
        offset: 1,
      },
    });
    await loadingMore;

    expect(store.places().map((p) => p.id)).toEqual(['1', '2']);
    expect(store.hasMore()).toBe(false);
  });

  it('«Quitar filtros» conserva el texto y «Empezar de cero» lo borra todo', () => {
    TestBed.inject(AuthStore).enterDemo();
    store.init(
      {
        criteria: ['acceso.entrada'],
        includePartial: true,
        confirmedOnly: true,
        categories: ['museum', 'cafe'],
      },
      'museo',
    );
    expect(store.activeFilterCount()).toBe(4);
    store.clearFilters();
    expect(store.activeFilterCount()).toBe(0);
    expect(store.query()).toBe('museo');

    store.clearAll();
    expect(store.query()).toBe('');
  });
});
