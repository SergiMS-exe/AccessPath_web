import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';

import { AuthSessionService } from './auth-session.service';

const LOGIN = {
  token: 'access-1',
  refresh_token: 'refresh-1',
  user: {
    id: 7,
    code: 'c',
    username: 'ana',
    email: 'ana@example.com',
    created_at: '2026-01-01T00:00:00Z',
  },
};

describe('AuthSessionService', () => {
  let session: AuthSessionService;
  let http: HttpTestingController;

  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    session = TestBed.inject(AuthSessionService);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  it('persiste los tokens al iniciar sesión', () => {
    session.persist(LOGIN);
    expect(localStorage.getItem('ap_refresh_token')).toBe('refresh-1');
    expect(session.isAuthenticated()).toBe(true);
  });

  it('al cerrar sesión borra TAMBIÉN el refresh token y lo revoca en el servidor', () => {
    session.persist(LOGIN);

    session.logout();

    expect(localStorage.getItem('ap_token')).toBeNull();
    expect(localStorage.getItem('ap_refresh_token')).toBeNull();
    expect(localStorage.getItem('ap_user')).toBeNull();
    expect(session.isAuthenticated()).toBe(false);

    const req = http.expectOne('/api/v1/auth/logout');
    expect(req.request.method).toBe('POST');
    expect(req.request.body).toEqual({ refresh_token: 'refresh-1' });
    req.flush(null, { status: 204, statusText: 'No Content' });
  });

  it('cerrar sesión sin conexión no deja tokens locales', () => {
    session.persist(LOGIN);
    session.logout();
    http.expectOne('/api/v1/auth/logout').error(new ProgressEvent('error'));
    expect(localStorage.getItem('ap_refresh_token')).toBeNull();
  });

  it('sin sesión no llama al servidor al cerrar', () => {
    session.logout();
    http.expectNone('/api/v1/auth/logout');
  });

  it('refresca con el último refresh token guardado (otra pestaña lo pudo rotar)', async () => {
    session.persist(LOGIN);
    localStorage.setItem('ap_refresh_token', 'refresh-from-other-tab');

    const pending = session.refresh();
    const req = http.expectOne('/api/v1/auth/refresh');
    expect(req.request.body).toEqual({ refresh_token: 'refresh-from-other-tab' });
    req.flush({ token: 'access-2', refresh_token: 'refresh-2' });

    expect(await pending).toBe(true);
    expect(session.token()).toBe('access-2');
    expect(localStorage.getItem('ap_refresh_token')).toBe('refresh-2');
  });

  it('varios refrescos simultáneos hacen una sola petición', async () => {
    session.persist(LOGIN);
    const a = session.refresh();
    const b = session.refresh();
    http.expectOne('/api/v1/auth/refresh').flush({ token: 'a2', refresh_token: 'r2' });
    expect(await a).toBe(true);
    expect(await b).toBe(true);
  });

  it('un 401 en el refresco cierra la sesión local', async () => {
    session.persist(LOGIN);
    const pending = session.refresh();
    http
      .expectOne('/api/v1/auth/refresh')
      .flush({ error: 'x' }, { status: 401, statusText: 'Unauthorized' });
    expect(await pending).toBe(false);
    expect(session.isAuthenticated()).toBe(false);
    expect(localStorage.getItem('ap_refresh_token')).toBeNull();
  });

  it('un corte de red en el refresco NO expulsa al usuario', async () => {
    session.persist(LOGIN);
    const pending = session.refresh();
    http.expectOne('/api/v1/auth/refresh').error(new ProgressEvent('error'));
    expect(await pending).toBe(false);
    expect(session.isAuthenticated()).toBe(true);
  });
});
