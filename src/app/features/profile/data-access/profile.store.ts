import { isPlatformBrowser } from '@angular/common';
import { Injectable, PLATFORM_ID, effect, inject, signal } from '@angular/core';

import { AuthStore } from '../../../core/auth/auth.store';
import { NavigationCountsService } from '../../../core/layout/navigation-counts.service';
import { APP_CONFIG } from '../../../core/config/app-config';
import { apiErrorMessage } from '../../../core/http/api-error';
import { FitStore, ProfileHttp } from '../../places';

const KEY_DEMO_PROFILE = 'ap_demo_profile';

/** Perfil funcional opt-in. En modo demo, persistido solo en local. */
@Injectable({ providedIn: 'root' })
export class ProfileStore {
  private readonly http = inject(ProfileHttp);
  private readonly auth = inject(AuthStore);
  private readonly fit = inject(FitStore);
  private readonly config = inject(APP_CONFIG);
  private readonly counts = inject(NavigationCountsService);
  private readonly isBrowser = isPlatformBrowser(inject(PLATFORM_ID));

  private readonly _loading = signal(true);
  private readonly _saving = signal(false);
  private readonly _needs = signal<ReadonlySet<string>>(new Set());
  private readonly _hasConsent = signal(false);
  private readonly _saved = signal(false);
  private readonly _error = signal<string | null>(null);

  readonly loading = this._loading.asReadonly();
  readonly saving = this._saving.asReadonly();
  readonly selectedNeeds = this._needs.asReadonly();
  readonly hasConsent = this._hasConsent.asReadonly();
  readonly saved = this._saved.asReadonly();
  readonly error = this._error.asReadonly();

  constructor() {
    effect(() => this.counts.setNeeds(this._needs().size));
  }

  async load(): Promise<void> {
    this._loading.set(true);
    this._error.set(null);

    if (!this.auth.isAuthenticated() || this.auth.isDemo()) {
      this.loadDemo();
      this._loading.set(false);
      return;
    }

    try {
      const profile = await this.http.get();
      this._needs.set(new Set(profile.needs));
      this._hasConsent.set(profile.hasConsent);
    } catch (error) {
      this.loadDemo();
      this._error.set(apiErrorMessage(error, 'No se pudo cargar el perfil.'));
    } finally {
      this._loading.set(false);
    }
  }

  toggle(key: string): void {
    this._saved.set(false);
    this._needs.update((needs) => {
      const next = new Set(needs);
      if (next.has(key)) {
        next.delete(key);
      } else {
        next.add(key);
      }
      return next;
    });
  }

  async save(): Promise<void> {
    this._saving.set(true);
    this._error.set(null);
    const needs = [...this._needs()];

    if (!this.auth.isAuthenticated() || this.auth.isDemo()) {
      this.saveDemo(needs);
      this._saving.set(false);
      this._saved.set(true);
      this._hasConsent.set(true);
      this.fit.invalidate();
      return;
    }

    try {
      const profile = await this.http.set(needs);
      this._needs.set(new Set(profile.needs));
      this._hasConsent.set(profile.hasConsent);
      this._saved.set(true);
      this.fit.invalidate();
    } catch (error) {
      this._error.set(apiErrorMessage(error, 'No se pudo guardar.'));
    } finally {
      this._saving.set(false);
    }
  }

  async remove(): Promise<void> {
    this._saving.set(true);
    this._error.set(null);
    try {
      if (!this.auth.isAuthenticated() || this.auth.isDemo()) {
        this.clearDemo();
      } else {
        await this.http.delete();
        this.clearLocalState();
      }
    } catch (error) {
      this._error.set(apiErrorMessage(error, 'No se pudo borrar.'));
    } finally {
      this._saving.set(false);
    }
  }

  private clearLocalState(): void {
    this._needs.set(new Set());
    this._hasConsent.set(false);
    this._saved.set(false);
    this.fit.invalidate();
  }

  private loadDemo(): void {
    if (!this.isBrowser) {
      return;
    }
    try {
      const raw = localStorage.getItem(KEY_DEMO_PROFILE);
      const needs = raw ? (JSON.parse(raw) as string[]) : [];
      this._needs.set(new Set(Array.isArray(needs) ? needs : []));
      this._hasConsent.set(Array.isArray(needs) && needs.length > 0);
    } catch {
      this.clearLocalState();
    }
  }

  private saveDemo(needs: readonly string[]): void {
    if (this.isBrowser) {
      localStorage.setItem(KEY_DEMO_PROFILE, JSON.stringify(needs));
    }
  }

  private clearDemo(): void {
    if (this.isBrowser) {
      localStorage.removeItem(KEY_DEMO_PROFILE);
    }
    this.clearLocalState();
  }
}
