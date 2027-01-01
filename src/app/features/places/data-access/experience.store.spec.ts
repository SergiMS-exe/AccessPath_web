import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';

import { AuthSessionService } from '../../../core/auth/auth-session.service';
import type { MySubmission } from '../domain/accessibility.models';
import { ExperienceStore } from './experience.store';

const LOGIN = {
  token: 't',
  refresh_token: 'r',
  user: { id: 7, code: 'c', username: 'ana', email: 'a@b.com', created_at: '2026-01-01T00:00:00Z' },
};

const MINE: MySubmission = {
  id: 1,
  comment: 'Hola',
  createdAt: null,
  answers: [],
  photos: [
    {
      id: 10,
      url: 'u10',
      thumbUrl: null,
      contributionId: null,
      suggestedSlot: 'entrada',
      description: null,
      createdAt: null,
    },
    {
      id: 11,
      url: 'u11',
      thumbUrl: null,
      contributionId: null,
      suggestedSlot: null,
      description: null,
      createdAt: null,
    },
  ],
};

describe('ExperienceStore', () => {
  let store: ExperienceStore;
  let http: HttpTestingController;
  let session: AuthSessionService;

  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    session = TestBed.inject(AuthSessionService);
    session.persist(LOGIN);
    store = TestBed.inject(ExperienceStore);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  it('publicar sin cambios termina sin error y sin llamar a la API', async () => {
    store.open('5', null);
    expect(await store.publish()).toBe(true);
    expect(store.error()).toBeNull();
    http.expectNone('/api/v1/submissions');
  });

  it('al editar carga el comentario actual y no lo envía si no se toca', () => {
    store.open('5', MINE);
    expect(store.commentText()).toBe('Hola');
    store.addPhoto({ base64: 'AAAA', previewUrl: 'data:x' });
    expect(store.buildPayload()['comment']).toBeUndefined();
  });

  it('comentario vacío = borrar; ausente = no cambia', () => {
    store.open('5', MINE);
    store.clearComment();
    expect(store.buildPayload()['comment']).toBe('');
  });

  it('respeta el máximo de 6 fotos contando las publicadas', () => {
    store.open('5', MINE); // 2 publicadas
    for (let i = 0; i < 4; i += 1) {
      expect(store.addPhoto({ base64: `A${i}`, previewUrl: 'p' })).toBe(true);
    }
    expect(store.addPhoto({ base64: 'extra', previewUrl: 'p' })).toBe(false);
    store.deleteExistingPhoto(10);
    expect(store.canAddPhoto()).toBe(true);
  });

  it('si falla el envío conserva todo y el reintento usa el mismo client_id', async () => {
    store.open('5', null);
    store.setComment('Texto');
    store.addPhoto({ base64: 'AAAA', previewUrl: 'p' });
    const first = store.publish();
    const req1 = http.expectOne('/api/v1/submissions');
    const clientId = (req1.request.body.photos[0] as { client_id: string }).client_id;
    req1.flush({ error: 'caído' }, { status: 503, statusText: 'x' });
    expect(await first).toBe(false);
    expect(store.hasChanges()).toBe(true);
    expect(store.commentText()).toBe('Texto');
    expect(localStorage.getItem('ap_exp_draft:7:5')).not.toBeNull();

    const second = store.publish();
    const req2 = http.expectOne('/api/v1/submissions');
    expect(req2.request.body.photos[0].client_id).toBe(clientId);
    req2.flush({ data: { id: 1, comment: 'Texto', photos: [], answers: [] } });
    expect(await second).toBe(true);
    expect(store.hasChanges()).toBe(false);
    expect(localStorage.getItem('ap_exp_draft:7:5')).toBeNull();
  });

  it('el borrador es por usuario y lugar y se restaura', () => {
    store.open('5', null);
    store.setComment('Borrador');
    store.open('6', null);
    expect(store.commentText()).toBe('');
    store.open('5', null);
    expect(store.commentText()).toBe('Borrador');
  });

  it('cerrar sesión borra los borradores', () => {
    store.open('5', null);
    store.setComment('Borrador');
    session.logout();
    http.match('/api/v1/auth/logout').forEach((r) => r.flush(null));
    expect(localStorage.getItem('ap_exp_draft:7:5')).toBeNull();
  });
});
