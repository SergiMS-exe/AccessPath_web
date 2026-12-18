import { computed, inject, Injectable, signal } from '@angular/core';

import { AuthStore } from '../../../core/auth/auth.store';
import { APP_CONFIG } from '../../../core/config/app-config';
import { apiErrorMessage } from '../../../core/http/api-error';
import type { PlaceDetail, PlaceSubmission } from '../domain/accessibility.models';
import { demoDetailById } from './demo-places';
import { PlacesHttp } from './places.http';
import { ProfileHttp } from './contribute.http';

/** Estado del detalle de un lugar (GET /places/:id + perfil opcional). */
@Injectable({ providedIn: 'root' })
export class PlaceDetailStore {
  private readonly config = inject(APP_CONFIG);
  private readonly places = inject(PlacesHttp);
  private readonly profile = inject(ProfileHttp);
  private readonly auth = inject(AuthStore);

  private readonly _detail = signal<PlaceDetail | null>(null);
  private readonly _loading = signal(true);
  private readonly _error = signal<string | null>(null);
  private readonly _userNeeds = signal<readonly string[]>([]);
  private readonly _demoMode = signal(false);

  readonly detail = this._detail.asReadonly();
  readonly loading = this._loading.asReadonly();
  readonly error = this._error.asReadonly();
  readonly userNeeds = this._userNeeds.asReadonly();
  readonly demoMode = this._demoMode.asReadonly();

  readonly submissions = computed(() => this._detail()?.submissions ?? []);
  readonly photos = computed(() =>
    this.submissions().flatMap((submission) => submission.photos.map((photo) => photo.url)),
  );
  readonly hasMine = computed(() => this._detail()?.hasMySubmission ?? false);

  readonly mySubmission = computed<PlaceSubmission | null>(() => {
    const detail = this._detail();
    if (!detail?.hasMySubmission) {
      return null;
    }
    const username = this.auth.user()?.username;
    if (!username) {
      return detail.submissions[0] ?? null;
    }
    return (
      detail.submissions.find((item) => item.authorName === username) ??
      detail.submissions[0] ??
      null
    );
  });

  async load(placeId: string): Promise<void> {
    this._loading.set(true);
    this._error.set(null);
    this._detail.set(null);

    if (this.auth.isDemo()) {
      const demo = this.config.demoFallback ? demoDetailById(placeId) : null;
      if (demo) {
        this._detail.set(demo);
        this._demoMode.set(true);
        this._userNeeds.set([]);
        this._loading.set(false);
        return;
      }
    }

    const needs = this.auth.isAuthenticated()
      ? await this.profile
          .get()
          .then((profile) => profile.needs)
          .catch(() => [] as readonly string[])
      : [];
    this._userNeeds.set(needs);

    try {
      const detail = await this.places.detail(placeId);
      this._detail.set(detail);
      this._demoMode.set(false);
    } catch (error) {
      const demo = this.config.demoFallback ? demoDetailById(placeId) : null;
      if (demo) {
        this._detail.set(demo);
        this._demoMode.set(true);
      } else {
        this._error.set(
          apiErrorMessage(error, 'No se pudo cargar el detalle. Comprueba tu conexión.'),
        );
      }
    } finally {
      this._loading.set(false);
    }
  }

  reset(): void {
    this._detail.set(null);
    this._error.set(null);
    this._userNeeds.set([]);
    this._loading.set(true);
  }
}
