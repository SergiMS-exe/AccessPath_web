import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';

import { AuthStore } from '../../../core/auth/auth.store';
import { ContributeStore } from './contribute.store';

describe('ContributeStore', () => {
  let store: ContributeStore;
  let auth: AuthStore;

  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    store = TestBed.inject(ContributeStore);
    auth = TestBed.inject(AuthStore);
  });

  it('guarda comentario y foto por separado en modo demo', async () => {
    auth.enterDemo();
    store.reset();
    store.setPlace('101');
    await store.load('101');

    await store.saveComment('La entrada es amplia');
    expect(store.commentSaved()).toBe(true);
    expect(store.photoSaved()).toBe(false);

    await store.savePhoto('YWJj');
    expect(store.photoSaved()).toBe(true);

    store.onCommentEdited();
    expect(store.commentSaved()).toBe(false);
    expect(store.photoSaved()).toBe(true);

    store.onPhotoEdited();
    expect(store.photoSaved()).toBe(false);
  });

  it('ignora fotos vacias y limpia errores', async () => {
    auth.enterDemo();
    store.reset();
    store.setPlace('101');
    await store.load('101');

    await store.savePhoto('   ');
    expect(store.photoSaved()).toBe(false);

    store.clearError();
    expect(store.error()).toBeNull();
  });
});
