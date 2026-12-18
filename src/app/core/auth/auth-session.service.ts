import { isPlatformBrowser } from '@angular/common';
import { HttpBackend, HttpClient } from '@angular/common/http';
import { Injectable, PLATFORM_ID, computed, inject, signal } from '@angular/core';
import { firstValueFrom } from 'rxjs';

import { APP_CONFIG } from '../config/app-config';
import type {
  AuthUserDto,
  LoginResponseDto,
  RefreshResponseDto,
} from '../../features/places/data-access/api.types';

export interface AuthUser {
  readonly id: number;
  readonly username: string;
  readonly email: string;
  readonly createdAt: string;
}

export interface StoredSession {
  readonly token: string;
  readonly refreshToken: string;
  readonly user: AuthUser;
}

const KEY_TOKEN = 'ap_token';
const KEY_REFRESH = 'ap_refresh_token';
const KEY_USER = 'ap_user';
const KEY_DEMO = 'ap_demo';

/**
 * Sesión en el navegador: tokens + usuario, persistidos en localStorage.
 *
 * No inyecta `HttpClient` a propósito: el refresh se hace contra `HttpBackend`
 * para no re-entrar en la cadena de interceptores (evita el ciclo
 * interceptor → sesión → HttpClient → interceptor).
 */
@Injectable({ providedIn: 'root' })
export class AuthSessionService {
  private readonly config = inject(APP_CONFIG);
  private readonly backend = inject(HttpBackend);
  private readonly isBrowser = isPlatformBrowser(inject(PLATFORM_ID));

  private readonly _session = signal<StoredSession | null>(this.readStored());
  private readonly _demo = signal<boolean>(this.readDemo());

  private refreshInFlight: Promise<boolean> | null = null;

  readonly token = computed(() => this._session()?.token ?? null);
  readonly refreshToken = computed(() => this._session()?.refreshToken ?? null);
  readonly user = computed<AuthUser | null>(() => this._session()?.user ?? null);
  readonly isDemo = this._demo.asReadonly();
  readonly isAuthenticated = computed(() => this._session() !== null || this._demo());

  persist(response: LoginResponseDto): void {
    const session: StoredSession = {
      token: response.token,
      refreshToken: response.refresh_token,
      user: mapUser(response.user),
    };
    this._session.set(session);
    this._demo.set(false);
    this.write(KEY_TOKEN, session.token);
    this.write(KEY_REFRESH, session.refreshToken);
    this.write(KEY_USER, JSON.stringify(session.user));
    this.write(KEY_DEMO, '0');
  }

  enterDemo(): void {
    this._demo.set(true);
    this.write(KEY_DEMO, '1');
  }

  logout(): void {
    this._session.set(null);
    this._demo.set(false);
    this.remove(KEY_TOKEN);
    this.remove(KEY_USER);
    // Conservamos el refresh token, igual que la app móvil: permite recuperar
    // la sesión más adelante sin volver a pedir credenciales.
    this.write(KEY_DEMO, '0');
  }

  /** Renueva el access token. Single-flight: N peticiones → 1 refresh. */
  refresh(): Promise<boolean> {
    if (this.refreshInFlight) {
      return this.refreshInFlight;
    }
    this.refreshInFlight = this.performRefresh().finally(() => {
      this.refreshInFlight = null;
    });
    return this.refreshInFlight;
  }

  private async performRefresh(): Promise<boolean> {
    const refreshToken = this.refreshToken();
    if (!refreshToken) {
      return false;
    }
    try {
      const client = new HttpClient(this.backend);
      const response = await firstValueFrom(
        client.post<RefreshResponseDto>(`${this.config.apiBaseUrl}/auth/refresh`, {
          refresh_token: refreshToken,
        }),
      );
      const user = this.user();
      if (!user || !response?.token) {
        return false;
      }
      const session: StoredSession = {
        token: response.token,
        refreshToken: response.refresh_token,
        user,
      };
      this._session.set(session);
      this.write(KEY_TOKEN, session.token);
      this.write(KEY_REFRESH, session.refreshToken);
      return true;
    } catch {
      this.logout();
      return false;
    }
  }

  private readStored(): StoredSession | null {
    if (!this.isBrowser) {
      return null;
    }
    const token = localStorage.getItem(KEY_TOKEN);
    const refreshToken = localStorage.getItem(KEY_REFRESH);
    const rawUser = localStorage.getItem(KEY_USER);
    if (!token || !refreshToken || !rawUser) {
      return null;
    }
    try {
      const user = JSON.parse(rawUser) as AuthUser;
      if (!user?.id || !user.username) {
        throw new Error('invalid user');
      }
      return { token, refreshToken, user };
    } catch {
      localStorage.removeItem(KEY_TOKEN);
      localStorage.removeItem(KEY_REFRESH);
      localStorage.removeItem(KEY_USER);
      return null;
    }
  }

  private readDemo(): boolean {
    return this.isBrowser && localStorage.getItem(KEY_DEMO) === '1';
  }

  private write(key: string, value: string): void {
    if (this.isBrowser) {
      localStorage.setItem(key, value);
    }
  }

  private remove(key: string): void {
    if (this.isBrowser) {
      localStorage.removeItem(key);
    }
  }
}

function mapUser(dto: AuthUserDto): AuthUser {
  return {
    id: dto.id,
    username: dto.username,
    email: dto.email,
    createdAt: dto.created_at,
  };
}
