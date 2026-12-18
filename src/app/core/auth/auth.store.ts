import { HttpClient } from '@angular/common/http';
import { Injectable, computed, inject } from '@angular/core';
import { firstValueFrom } from 'rxjs';

import { APP_CONFIG } from '../config/app-config';
import { apiErrorFrom } from '../http/api-error';
import { AuthSessionService } from './auth-session.service';
import type { LoginResponseDto } from '../../features/places/data-access/api.types';

/** Nombre visible del invitado en modo demo (sin backend). */
export const DEMO_USERNAME = 'Invitado';

@Injectable({ providedIn: 'root' })
export class AuthStore {
  private readonly config = inject(APP_CONFIG);
  private readonly http = inject(HttpClient);
  private readonly session = inject(AuthSessionService);

  readonly user = this.session.user;
  readonly isAuthenticated = this.session.isAuthenticated;
  readonly isDemo = this.session.isDemo;
  readonly displayName = computed(
    () => this.session.user()?.username ?? (this.session.isDemo() ? DEMO_USERNAME : ''),
  );
  readonly initials = computed(() => this.displayName().trim().charAt(0).toUpperCase() || 'A');

  async login(email: string, password: string): Promise<void> {
    try {
      const response = await firstValueFrom(
        this.http.post<LoginResponseDto>(`${this.config.apiBaseUrl}/auth/login`, {
          email: email.trim(),
          password,
        }),
      );
      this.session.persist(response);
    } catch (error) {
      throw apiErrorFrom(error, 'No se pudo iniciar sesión.');
    }
  }

  async register(username: string, email: string, password: string): Promise<void> {
    try {
      const response = await firstValueFrom(
        this.http.post<LoginResponseDto>(`${this.config.apiBaseUrl}/auth/register`, {
          username: username.trim(),
          email: email.trim(),
          password,
        }),
      );
      this.session.persist(response);
    } catch (error) {
      throw apiErrorFrom(error, 'No se pudo crear la cuenta.');
    }
  }

  enterDemo(): void {
    this.session.enterDemo();
  }

  logout(): void {
    this.session.logout();
  }
}
