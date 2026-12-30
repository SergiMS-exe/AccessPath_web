import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';

import { PlaceDetailStore } from './place-detail.store';

const comments = (from: number, count: number) =>
  Array.from({ length: count }, (_, i) => ({ id: from - i, username: 'ana', comment: 'Bien' }));

const place = (id: number, extra: object) => ({
  data: { id, name: 'Museo', latitude: 43, longitude: -5, ...extra },
});

describe('PlaceDetailStore (paginación de comentarios)', () => {
  let store: PlaceDetailStore;
  let http: HttpTestingController;

  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    store = TestBed.inject(PlaceDetailStore);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  async function load(id: number, extra: object): Promise<void> {
    const done = store.load(String(id));
    const request = http.expectOne((r) => r.url.endsWith(`/places/${id}`));
    expect(request.request.params.get('submissions_limit')).toBe('20');
    request.flush(place(id, extra));
    await done;
  }
  const nextPage = () => http.expectOne((r) => r.url.endsWith('/places/1/submissions'));

  it('pide las siguientes desde la última cargada y las añade', async () => {
    await load(1, { submissions: comments(100, 20), submissions_total: 25 });
    expect(store.remainingSubmissions()).toBe(5);

    const done = store.loadMoreSubmissions();
    void store.loadMoreSubmissions(); // doble pulsación: una sola petición
    const request = nextPage();
    expect(request.request.params.get('before_id')).toBe('81');
    request.flush({ data: comments(80, 5) });
    await done;

    expect(store.submissions().map((s) => s.id)).toEqual(comments(100, 25).map((c) => c.id));
    expect(store.remainingSubmissions()).toBe(0);
  });

  it('descarta la página si se ha cambiado de lugar', async () => {
    await load(1, { submissions: comments(100, 20), submissions_total: 25 });
    const done = store.loadMoreSubmissions();
    const request = nextPage();
    await load(2, { submissions: comments(7, 1), submissions_total: 1 });
    request.flush({ data: comments(80, 5) });
    await done;
    expect(store.submissions().map((s) => s.id)).toEqual([7]);
  });

  it('permite reintentar si falla y termina si ya no quedan', async () => {
    await load(1, { submissions: comments(100, 20), submissions_total: 25 });
    const failed = store.loadMoreSubmissions();
    nextPage().flush({ error: 'x' }, { status: 503, statusText: 'x' });
    await expect(failed).rejects.toBeTruthy();
    expect(store.remainingSubmissions()).toBe(5);

    const done = store.loadMoreSubmissions();
    nextPage().flush({ data: [] });
    await done;
    expect(store.remainingSubmissions()).toBe(0);
  });

  it('con un backend sin submissions_total no ofrece cargar más', async () => {
    await load(1, { submissions: comments(100, 30) });
    expect(store.remainingSubmissions()).toBe(0);
  });
});
