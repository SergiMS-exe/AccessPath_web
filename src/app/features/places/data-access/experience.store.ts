import { HttpClient } from '@angular/common/http';
import { Injectable, computed, inject, signal } from '@angular/core';
import { firstValueFrom } from 'rxjs';

import { AuthSessionService } from '../../../core/auth/auth-session.service';
import { APP_CONFIG } from '../../../core/config/app-config';
import { apiErrorFrom } from '../../../core/http/api-error';
import type { MySubmission, PhotoLabel, SubmissionPhoto } from '../domain/accessibility.models';
import type { ApiResponse, MySubmissionDto } from './api.types';
import { mapMySubmission } from './mappers';

export const MAX_PHOTOS = 6;
export const MAX_COMMENT = 2000;
export const MAX_PHOTO_DESCRIPTION = 300;
export const DRAFT_PREFIX = 'ap_exp_draft:';

/** Foto nueva aún sin publicar. `clientId` evita duplicados en los reintentos. */
export interface DraftPhoto {
  readonly clientId: string;
  readonly base64: string;
  readonly previewUrl: string;
  readonly label: PhotoLabel | '';
  readonly description: string;
}

/** Cambios sobre una foto ya publicada. */
export interface PhotoEdit {
  readonly label?: PhotoLabel | '';
  readonly description?: string;
}

interface StoredDraft {
  readonly comment: string | null;
  readonly photos: readonly DraftPhoto[];
  readonly edits: Record<number, PhotoEdit>;
  readonly deleted: readonly number[];
}

/**
 * Estado de «Contar mi experiencia»: comentario, fotos nuevas, ediciones y
 * borrados se acumulan en un borrador local (por usuario y lugar) y se publican
 * en una sola operación (PUT /submissions). Las respuestas a preguntas se
 * guardan al responder, como siempre (POST /contributions).
 */
@Injectable({ providedIn: 'root' })
export class ExperienceStore {
  private readonly config = inject(APP_CONFIG);
  private readonly http = inject(HttpClient);
  private readonly session = inject(AuthSessionService);

  private placeId = '';
  private readonly _mine = signal<MySubmission | null>(null);
  /** null = el comentario no se toca; '' = borrar; texto = fijar. */
  private readonly _comment = signal<string | null>(null);
  private readonly _newPhotos = signal<readonly DraftPhoto[]>([]);
  private readonly _edits = signal<Record<number, PhotoEdit>>({});
  private readonly _deleted = signal<readonly number[]>([]);
  private readonly _publishing = signal(false);
  private readonly _error = signal<string | null>(null);

  readonly mine = this._mine.asReadonly();
  readonly publishing = this._publishing.asReadonly();
  readonly error = this._error.asReadonly();
  readonly newPhotos = this._newPhotos.asReadonly();
  readonly edits = this._edits.asReadonly();
  readonly deletedIds = this._deleted.asReadonly();

  /** Texto mostrado: el borrador si se ha tocado; si no, el comentario publicado. */
  readonly commentText = computed(() => this._comment() ?? this._mine()?.comment ?? '');
  readonly commentChanged = computed(
    () => this._comment() !== null && this._comment() !== (this._mine()?.comment ?? ''),
  );

  /** Fotos publicadas que no se van a borrar. */
  readonly keptPhotos = computed<readonly SubmissionPhoto[]>(() =>
    (this._mine()?.photos ?? []).filter((p) => !this._deleted().includes(p.id)),
  );
  readonly photoCount = computed(() => this.keptPhotos().length + this._newPhotos().length);
  readonly canAddPhoto = computed(() => this.photoCount() < MAX_PHOTOS);

  readonly hasChanges = computed(
    () =>
      this.commentChanged() ||
      this._newPhotos().length > 0 ||
      this._deleted().length > 0 ||
      Object.keys(this._edits()).length > 0,
  );

  /** Carga lo publicado y restaura el borrador local de este usuario y lugar. */
  open(placeId: string, mine: MySubmission | null): void {
    this.placeId = placeId;
    this._mine.set(mine);
    this._comment.set(null);
    this._newPhotos.set([]);
    this._edits.set({});
    this._deleted.set([]);
    this._error.set(null);
    const draft = this.readDraft();
    if (draft) {
      this._comment.set(draft.comment);
      this._newPhotos.set(draft.photos);
      this._edits.set(draft.edits);
      this._deleted.set(
        draft.deleted.filter((id) => (mine?.photos ?? []).some((p) => p.id === id)),
      );
    }
  }

  setComment(text: string): void {
    this._comment.set(text);
    this.saveDraft();
  }

  /** Borra el comentario publicado (se envía vacío al publicar). */
  clearComment(): void {
    this._comment.set('');
    this.saveDraft();
  }

  addPhoto(photo: Omit<DraftPhoto, 'clientId' | 'label' | 'description'>): boolean {
    if (!this.canAddPhoto()) {
      return false;
    }
    this._newPhotos.update((list) => [
      ...list,
      { ...photo, clientId: newClientId(), label: '', description: '' },
    ]);
    this.saveDraft();
    return true;
  }

  updateNewPhoto(
    clientId: string,
    change: Partial<Pick<DraftPhoto, 'label' | 'description'>>,
  ): void {
    this._newPhotos.update((list) =>
      list.map((p) => (p.clientId === clientId ? { ...p, ...change } : p)),
    );
    this.saveDraft();
  }

  removeNewPhoto(clientId: string): void {
    this._newPhotos.update((list) => list.filter((p) => p.clientId !== clientId));
    this.saveDraft();
  }

  editExistingPhoto(id: number, change: PhotoEdit): void {
    this._edits.update((e) => ({ ...e, [id]: { ...e[id], ...change } }));
    this.saveDraft();
  }

  deleteExistingPhoto(id: number): void {
    this._deleted.update((d) => (d.includes(id) ? d : [...d, id]));
    this.saveDraft();
  }

  /** Cuerpo de PUT /submissions con SOLO lo que ha cambiado. */
  buildPayload(): Record<string, unknown> {
    const body: Record<string, unknown> = { place_id: Number(this.placeId) };
    if (this.commentChanged()) {
      body['comment'] = this._comment();
    }
    const photos = this._newPhotos();
    if (photos.length > 0) {
      body['photos'] = photos.map((p) => ({
        data: p.base64,
        client_id: p.clientId,
        ...(p.label ? { label: p.label } : {}),
        ...(p.description.trim() ? { description: p.description.trim() } : {}),
      }));
    }
    const updates = Object.entries(this._edits())
      .filter(([id]) => !this._deleted().includes(Number(id)))
      .map(([id, e]) => ({
        id: Number(id),
        ...(e.label !== undefined ? { label: e.label } : {}),
        ...(e.description !== undefined ? { description: e.description } : {}),
      }));
    if (updates.length > 0) {
      body['photo_updates'] = updates;
    }
    if (this._deleted().length > 0) {
      body['delete_photo_ids'] = this._deleted();
    }
    return body;
  }

  /**
   * Publica. Si falla se conserva TODO (borrador incluido) para reintentar; el
   * mismo client_id impide que un reintento duplique las fotos.
   */
  async publish(): Promise<boolean> {
    if (this._publishing()) {
      return false;
    }
    this._error.set(null);
    if (!this.hasChanges()) {
      // Todo es opcional: sin cambios no hay nada que enviar; las respuestas
      // ya se guardaron al responder.
      return true;
    }
    this._publishing.set(true);
    try {
      const response = await firstValueFrom(
        this.http.put<ApiResponse<MySubmissionDto>>(
          `${this.config.apiBaseUrl}/submissions`,
          this.buildPayload(),
        ),
      );
      if (response.data) {
        this._mine.set(mapMySubmission(response.data));
      }
      this._comment.set(null);
      this._newPhotos.set([]);
      this._edits.set({});
      this._deleted.set([]);
      this.clearDraft();
      return true;
    } catch (error) {
      this._error.set(
        apiErrorFrom(
          error,
          'No se pudo publicar. Tus cambios siguen guardados; inténtalo de nuevo.',
        ).message,
      );
      return false;
    } finally {
      this._publishing.set(false);
    }
  }

  // --- Borrador local (por usuario y lugar) ---------------------------------

  private key(): string | null {
    const user = this.session.user();
    return user && this.placeId ? `${DRAFT_PREFIX}${user.id}:${this.placeId}` : null;
  }

  private saveDraft(): void {
    const key = this.key();
    if (!key) {
      return;
    }
    const draft: StoredDraft = {
      comment: this._comment(),
      photos: this._newPhotos(),
      edits: this._edits(),
      deleted: this._deleted(),
    };
    try {
      localStorage.setItem(key, JSON.stringify(draft));
    } catch {
      try {
        // Cuota agotada: se guarda el texto y los cambios, sin las fotos nuevas.
        localStorage.setItem(key, JSON.stringify({ ...draft, photos: [] }));
      } catch {
        /* sin almacenamiento: el borrador solo vive en memoria */
      }
    }
  }

  private readDraft(): StoredDraft | null {
    const key = this.key();
    if (!key) {
      return null;
    }
    try {
      const raw = localStorage.getItem(key);
      return raw ? (JSON.parse(raw) as StoredDraft) : null;
    } catch {
      return null;
    }
  }

  private clearDraft(): void {
    const key = this.key();
    if (key) {
      try {
        localStorage.removeItem(key);
      } catch {
        /* nada */
      }
    }
  }
}

function newClientId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `c${Date.now().toString(36)}${Math.random().toString(36).slice(2, 10)}`;
}
