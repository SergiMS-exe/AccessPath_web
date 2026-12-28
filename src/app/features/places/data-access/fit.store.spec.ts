import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';

import { AuthSessionService } from '../../../core/auth/auth-session.service';
import { FitStore } from './fit.store';

const LOGIN = {
  token: 't',
  refresh_token: 'r',
  user: { id: 7, code: 'c', username: 'ana', email: 'a@b.com', created_at: '2026-01-01T00:00:00Z' },
};

function fit(placeId: number, result?: string) {
  return {
    place_id: placeId,
    available: true,
    result,
    label: result,
    met: [],
    failed: [],
    reservations: [],
    unconfirmed: [],
    not_applicable: [],
    confirmations: 1,
  };
}

describe('FitStore («Apto para mí» por lotes)', () => {
  let store: FitStore;
  let http: HttpTestingController;
  let session: AuthSessionService;

  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    session = TestBed.inject(AuthSessionService);
    store = TestBed.inject(FitStore);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  it('sin sesión real no llama a /me/fit', async () => {
    await store.ensureLoaded(['1', '2']);
    http.expectNone((r) => r.url.endsWith('/me/fit'));
  });

  it('pide los resultados en un lote por place_ids y filtra por defecto encaja + reservas', async () => {
    session.persist(LOGIN);
    const pending = store.ensureLoaded(['1', '2', '3', '4']);
    const req = http.expectOne((r) => r.url.endsWith('/api/v1/me/fit'));
    expect(req.request.url).not.toContain('needs');
    expect(req.request.params.get('place_ids')).toBe('1,2,3,4');
    req.flush({
      data: [fit(1, 'encaja'), fit(2, 'con_reservas'), fit(3, 'faltan_datos'), fit(4, 'no_encaja')],
    });
    await pending;

    expect(store.resultFor('1')?.result).toBe('encaja');
    store.setOnlyFit(true);
    expect(store.matches('1')).toBe(true);
    expect(store.matches('2')).toBe(true);
    expect(store.matches('3')).toBe(false);
    expect(store.matches('4')).toBe(false);

    store.setIncludeReservations(false);
    expect(store.matches('2')).toBe(false);
  });

  it('respeta la falta de consentimiento o de perfil y no oculta sitios', async () => {
    session.persist(LOGIN);
    const pending = store.ensureLoaded(['1']);
    http
      .expectOne((r) => r.url.endsWith('/api/v1/me/fit'))
      .flush({
        data: [{ place_id: 1, available: false, reason: 'no_consent' }],
      });
    await pending;
    expect(store.unavailable()).toBe('no_consent');
    store.setOnlyFit(true);
    expect(store.filterActive()).toBe(false);
    expect(store.matches('1')).toBe(true);
  });

  it('trocea más de 100 ids en varias peticiones', async () => {
    session.persist(LOGIN);
    const ids = Array.from({ length: 150 }, (_, index) => String(index + 1));
    const pending = store.ensureLoaded(ids);
    const first = http.expectOne((r) => r.url.endsWith('/api/v1/me/fit'));
    expect(first.request.params.get('place_ids')?.split(',')).toHaveLength(100);
    first.flush({ data: [] });
    await new Promise((resolve) => setTimeout(resolve, 0));
    const second = http.expectOne((r) => r.url.endsWith('/api/v1/me/fit'));
    expect(second.request.params.get('place_ids')?.split(',')).toHaveLength(50);
    second.flush({ data: [] });
    await pending;
  });

  it('invalida la caché al cambiar de perfil y vuelve a pedir', async () => {
    session.persist(LOGIN);
    const first = store.ensureLoaded(['1']);
    http.expectOne((r) => r.url.endsWith('/api/v1/me/fit')).flush({ data: [fit(1, 'encaja')] });
    await first;
    expect(store.resultFor('1')?.result).toBe('encaja');

    store.invalidate();
    const second = store.ensureLoaded(['1']);
    http.expectOne((r) => r.url.endsWith('/api/v1/me/fit')).flush({ data: [fit(1, 'no_encaja')] });
    await second;
    expect(store.resultFor('1')?.result).toBe('no_encaja');
  });
});
