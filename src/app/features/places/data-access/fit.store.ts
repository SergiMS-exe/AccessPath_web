import { computed, effect, inject, Injectable, signal, untracked } from '@angular/core';

import { AuthStore } from '../../../core/auth/auth.store';
import { apiErrorMessage } from '../../../core/http/api-error';
import type { Fit, FitResultKey, FitUnavailableReason } from '../domain/fit.models';
import { FitHttp } from './fit.http';

/** El backend admite como máximo 100 place_ids por petición a /me/fit. */
const MAX_FIT_BATCH = 100;

/**
 * Estados y caché de «Apto para mí» para listas y mapa.
 *
 * Las necesidades y el consentimiento viven en el servidor: aquí solo se
 * piden resultados por lotes a `/me/fit` (nunca se envían necesidades) y se
 * respeta `available=false` (`no_consent` / `no_profile`). En modo demo o sin
 * sesión real no se llama al endpoint.
 *
 * Filtro por defecto al activarlo: «Encaja contigo» y, si no se desmarca,
 * «Encaja con salvedades». Nunca se ocultan sitios mientras su resultado aún no se ha
 * cargado ni cuando el perfil no está disponible.
 */
@Injectable({ providedIn: 'root' })
export class FitStore {
  private readonly auth = inject(AuthStore);
  private readonly http = inject(FitHttp);

  private readonly _results = signal<ReadonlyMap<string, Fit>>(new Map());
  private readonly _unavailable = signal<FitUnavailableReason | null>(null);
  private readonly _loading = signal(false);
  private readonly _error = signal<string | null>(null);
  private readonly _onlyFit = signal(false);
  private readonly _includeReservations = signal(true);

  private sessionKey = '';
  private attempted = new Set<string>();
  private loadSeq = 0;

  /** Solo tiene sentido con una sesión real (no invitado ni modo demo). */
  readonly enabled = computed(() => this.auth.isAuthenticated() && !this.auth.isDemo());
  readonly results = this._results.asReadonly();
  readonly unavailable = this._unavailable.asReadonly();
  readonly loading = this._loading.asReadonly();
  readonly error = this._error.asReadonly();
  readonly onlyFit = this._onlyFit.asReadonly();
  readonly includeReservations = this._includeReservations.asReadonly();
  /** El filtro solo se aplica si hay sesión real y está activado. */
  readonly filterActive = computed(
    () => this.enabled() && this._unavailable() === null && this._onlyFit(),
  );

  constructor() {
    this.sessionKey = this.currentSessionKey();
    effect(() => {
      const key = this.currentSessionKey();
      untracked(() => this.resetFor(key));
    });
  }

  private currentSessionKey(): string {
    const user = this.auth.user();
    return user ? `user-${user.id}` : this.auth.isDemo() ? 'demo' : 'guest';
  }

  resultFor(placeId: string | number): Fit | null {
    return this._results().get(String(placeId)) ?? null;
  }

  /** Filtro activo: `encaja` siempre; `con_reservas` según la opción. */
  matches(placeId: string | number): boolean {
    if (!this.enabled() || !this._onlyFit()) {
      return true;
    }
    const fit = this.resultFor(placeId);
    if (!fit?.available || !fit.result) {
      // Sin resultado todavía (o sin perfil/consentimiento) no se oculta nada.
      return true;
    }
    if (fit.result === 'encaja') {
      return true;
    }
    if (fit.result === 'con_reservas') {
      return this._includeReservations();
    }
    return false;
  }

  setOnlyFit(value: boolean): void {
    this._onlyFit.set(value);
  }

  setIncludeReservations(value: boolean): void {
    this._includeReservations.set(value);
  }

  clearFilter(): void {
    this._onlyFit.set(false);
    this._includeReservations.set(true);
  }

  /** Pide por lotes los resultados que falten de la lista de ids indicada. */
  async ensureLoaded(ids: readonly (string | number)[]): Promise<void> {
    if (!this.enabled()) {
      return;
    }
    const currentKey = this.currentSessionKey();
    if (currentKey !== this.sessionKey) {
      this.resetFor(currentKey);
    }
    const missing: string[] = [];
    const seen = new Set<string>();
    for (const raw of ids) {
      const id = String(raw).trim();
      if (!/^\d+$/.test(id) || seen.has(id)) {
        continue;
      }
      seen.add(id);
      if (!this._results().has(id) && !this.attempted.has(id)) {
        missing.push(id);
      }
    }
    if (missing.length === 0) {
      return;
    }

    const seq = this.loadSeq;
    const key = this.sessionKey;
    missing.forEach((id) => this.attempted.add(id));
    this._loading.set(true);
    this._error.set(null);

    try {
      const loaded: { id: string; fit: Fit }[] = [];
      for (let offset = 0; offset < missing.length; offset += MAX_FIT_BATCH) {
        const batch = missing.slice(offset, offset + MAX_FIT_BATCH);
        const fits = await this.http.forPlaces(batch);
        fits.forEach((fit, index) => {
          const id =
            fit.place_id !== undefined && fit.place_id !== null
              ? String(fit.place_id)
              : batch[index];
          if (id) {
            loaded.push({ id, fit });
          }
        });
      }
      if (seq !== this.loadSeq || key !== this.sessionKey) {
        return;
      }
      const next = new Map(this._results());
      let reason = this._unavailable();
      for (const { id, fit } of loaded) {
        next.set(id, fit);
        if (!fit.available) {
          if (fit.reason === 'no_consent' || fit.reason === 'no_profile') {
            reason = fit.reason;
          }
        } else {
          reason = null;
        }
      }
      this._results.set(next);
      this._unavailable.set(reason);
      if (reason !== null) {
        this._onlyFit.set(false);
      }
    } catch (error) {
      if (seq !== this.loadSeq || key !== this.sessionKey) {
        return;
      }
      this._error.set(apiErrorMessage(error, 'No se pudo calcular «Apto para mí».'));
    } finally {
      if (seq === this.loadSeq) {
        this._loading.set(false);
      }
    }
  }

  /** Descarta la caché (p. ej. tras cambiar necesidades o prioridades). */
  invalidate(): void {
    this.loadSeq += 1;
    this.attempted.clear();
    this._results.set(new Map());
    this._unavailable.set(null);
    this._error.set(null);
    this._loading.set(false);
  }

  /** Reintenta los ids que fallaron y limpia el error. */
  retry(ids: readonly (string | number)[]): Promise<void> {
    this.attempted.clear();
    this._error.set(null);
    return this.ensureLoaded(ids);
  }

  /** Utilidad para etiquetas: clave de resultado si existe. */
  resultKeyFor(placeId: string | number): FitResultKey | null {
    const fit = this.resultFor(placeId);
    return fit?.available && fit.result ? fit.result : null;
  }

  private resetFor(key: string): void {
    if (this.sessionKey === key) {
      return;
    }
    this.sessionKey = key;
    this.invalidate();
    this._onlyFit.set(false);
    this._includeReservations.set(true);
  }
}
