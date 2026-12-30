import { computed, inject, Injectable, signal } from '@angular/core';

import { AuthStore } from '../../../core/auth/auth.store';
import { APP_CONFIG } from '../../../core/config/app-config';
import { apiErrorFrom, apiErrorMessage } from '../../../core/http/api-error';
import type { GalleryPhoto, MySubmission, PlaceDetail } from '../domain/accessibility.models';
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
  private readonly _errorStatus = signal<number | null>(null);
  private readonly _userNeeds = signal<readonly string[]>([]);
  private readonly _demoMode = signal(false);
  private readonly _loadingMore = signal(false);

  readonly detail = this._detail.asReadonly();
  readonly loading = this._loading.asReadonly();
  readonly error = this._error.asReadonly();
  /** Estado HTTP del fallo (404 = no existe; 0/5xx = servidor no disponible). */
  readonly errorStatus = this._errorStatus.asReadonly();
  readonly userNeeds = this._userNeeds.asReadonly();
  readonly demoMode = this._demoMode.asReadonly();

  readonly submissions = computed(() => this._detail()?.submissions ?? []);
  /** Comentarios que faltan por cargar. */
  readonly remainingSubmissions = computed(() =>
    Math.max(0, (this._detail()?.submissionsTotal ?? 0) - this.submissions().length),
  );
  readonly loadingMore = this._loadingMore.asReadonly();
  readonly photos = computed<readonly GalleryPhoto[]>(() =>
    this.submissions().flatMap((submission) =>
      submission.photos.map((photo) => ({
        id: `${submission.id}-${photo.id}`,
        url: photo.url,
        thumbUrl: photo.thumbUrl,
        description: photo.description,
        label: photo.suggestedSlot,
        authorName: submission.authorName,
        createdAt: photo.createdAt ?? submission.createdAt,
        contributionId: photo.contributionId,
      })),
    ),
  );
  readonly hasMine = computed(() => this._detail()?.hasMySubmission ?? false);

  /** Valoración propia: la entrega el servidor (por user_id), no se deduce de la lista pública. */
  readonly mySubmission = computed<MySubmission | null>(() => this._detail()?.mySubmission ?? null);

  async load(placeId: string): Promise<void> {
    this._loading.set(true);
    this._error.set(null);
    this._errorStatus.set(null);
    this._detail.set(null);

    if (this.auth.isDemo()) {
      const demo = demoDetailById(placeId); // demo elegida por la persona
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
        this._errorStatus.set(apiErrorFrom(error).status);
        this._error.set(
          apiErrorMessage(error, 'No se pudo cargar el detalle. Comprueba tu conexión.'),
        );
      }
    } finally {
      this._loading.set(false);
    }
  }

  /** Añade la siguiente página de comentarios. Lanza un error si falla la petición. */
  async loadMoreSubmissions(): Promise<void> {
    const before = this._detail();
    const last = before?.submissions.at(-1);
    if (!before || !last || this._loadingMore() || this.remainingSubmissions() === 0) {
      return;
    }
    this._loadingMore.set(true);
    try {
      const page = await this.places.submissions(before.id, last.id);
      // Si entre tanto se ha recargado o cambiado de lugar, la página ya no encaja.
      if (this._detail() !== before) {
        return;
      }
      const submissions = [...before.submissions, ...page];
      this._detail.set({
        ...before,
        submissions,
        // Página vacía: alguien borró comentarios y ya no queda nada que pedir.
        submissionsTotal: page.length === 0 ? submissions.length : before.submissionsTotal,
      });
    } finally {
      this._loadingMore.set(false);
    }
  }

  reset(): void {
    this._detail.set(null);
    this._error.set(null);
    this._userNeeds.set([]);
    this._loading.set(true);
  }
}
