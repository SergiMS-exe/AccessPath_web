import { HttpClient } from '@angular/common/http';
import { Injectable, computed, inject } from '@angular/core';
import { firstValueFrom } from 'rxjs';

import { APP_CONFIG } from '../config/app-config';
import { ApiError, apiErrorFrom } from '../http/api-error';
import { AuthSessionService } from './auth-session.service';
import type {
  LoginResponseDto,
  RefreshResponseDto,
} from '../../features/places/data-access/api.types';

/** Declaraciones del registro (edad mínima y aceptación de los términos). */
export interface RegisterConsent {
  readonly ageConfirmed: boolean;
  readonly acceptTerms: boolean;
  readonly termsVersion: string;
}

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

  /**
   * Alta con respuesta neutra del servidor: /auth/signup devuelve 202 exista o
   * no el correo, así que después se inicia sesión con las mismas credenciales.
   * Si el correo ya tenía cuenta con otra contraseña, el inicio de sesión falla
   * y se muestra un mensaje genérico (sin confirmar si la cuenta existe).
   */
  async register(
    username: string,
    email: string,
    password: string,
    consent: RegisterConsent,
  ): Promise<void> {
    try {
      await firstValueFrom(
        this.http.post(`${this.config.apiBaseUrl}/auth/signup`, {
          username: username.trim(),
          email: email.trim(),
          password,
          age_confirmed: consent.ageConfirmed,
          accept_terms: consent.acceptTerms,
          terms_version: consent.termsVersion,
        }),
      );
    } catch (error) {
      throw apiErrorFrom(error, 'No se pudo crear la cuenta.');
    }
    try {
      const response = await firstValueFrom(
        this.http.post<LoginResponseDto>(`${this.config.apiBaseUrl}/auth/login`, {
          email: email.trim(),
          password,
        }),
      );
      this.session.persist(response);
    } catch {
      throw new ApiError(
        0,
        'No hemos podido completar el registro. Si ya tienes cuenta, inicia sesión o recupera tu contraseña.',
      );
    }
  }

  /** Solicita el correo de recuperación. La respuesta es siempre la misma. */
  async forgotPassword(email: string): Promise<void> {
    try {
      await firstValueFrom(
        this.http.post(`${this.config.apiBaseUrl}/auth/forgot-password`, { email: email.trim() }),
      );
    } catch (error) {
      throw apiErrorFrom(error, 'No se pudo enviar la solicitud.');
    }
  }

  async resetPassword(token: string, newPassword: string): Promise<void> {
    try {
      await firstValueFrom(
        this.http.post(`${this.config.apiBaseUrl}/auth/reset-password`, {
          token,
          new_password: newPassword,
        }),
      );
    } catch (error) {
      throw apiErrorFrom(error, 'No se pudo cambiar la contraseña.');
    }
  }

  async verifyEmail(token: string): Promise<void> {
    try {
      await firstValueFrom(
        this.http.post(`${this.config.apiBaseUrl}/auth/verify-email`, { token }),
      );
      this.session.markEmailVerified();
    } catch (error) {
      throw apiErrorFrom(error, 'No se pudo verificar el correo.');
    }
  }

  async resendVerification(): Promise<void> {
    try {
      await firstValueFrom(this.http.post(`${this.config.apiBaseUrl}/me/verify-email/resend`, {}));
    } catch (error) {
      throw apiErrorFrom(error, 'No se pudo reenviar el correo.');
    }
  }

  /** Cambia la contraseña; el servidor revoca el resto de sesiones y devuelve tokens nuevos. */
  async changePassword(currentPassword: string, newPassword: string): Promise<void> {
    try {
      const pair = await firstValueFrom(
        this.http.post<RefreshResponseDto>(`${this.config.apiBaseUrl}/me/password`, {
          current_password: currentPassword,
          new_password: newPassword,
        }),
      );
      this.session.replaceTokens(pair.token, pair.refresh_token);
    } catch (error) {
      throw apiErrorFrom(error, 'No se pudo cambiar la contraseña.');
    }
  }

  /** Cierra todas las sesiones de la cuenta (incluida esta). */
  async logoutAll(): Promise<void> {
    try {
      await firstValueFrom(this.http.post(`${this.config.apiBaseUrl}/auth/logout-all`, {}));
    } catch (error) {
      throw apiErrorFrom(error, 'No se pudieron cerrar las sesiones.');
    }
    this.session.logout();
  }

  /** Descarga todos los datos de la cuenta en JSON. */
  async exportData(): Promise<void> {
    try {
      const data = await firstValueFrom(
        this.http.get(`${this.config.apiBaseUrl}/me/export`, { responseType: 'blob' }),
      );
      const url = URL.createObjectURL(data);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'accesspath-mis-datos.json';
      a.click();
      URL.revokeObjectURL(url);
    } catch (error) {
      throw apiErrorFrom(error, 'No se pudieron descargar tus datos.');
    }
  }

  /** Elimina la cuenta (pide la contraseña) y limpia la sesión local. */
  async deleteAccount(password: string): Promise<void> {
    try {
      await firstValueFrom(
        this.http.delete(`${this.config.apiBaseUrl}/me/account`, { body: { password } }),
      );
    } catch (error) {
      throw apiErrorFrom(error, 'No se pudo eliminar la cuenta.');
    }
    this.session.clearAfterDeletion();
  }

  async setAlias(alias: string): Promise<void> {
    try {
      await firstValueFrom(this.http.put(`${this.config.apiBaseUrl}/me/alias`, { alias }));
      this.session.setAlias(alias.trim());
    } catch (error) {
      throw apiErrorFrom(error, 'No se pudo cambiar el alias.');
    }
  }

  enterDemo(): void {
    this.session.enterDemo();
  }

  logout(): void {
    this.session.logout();
  }
}
