import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';

import { AuthStore } from '../../../../core/auth/auth.store';
import { apiErrorMessage } from '../../../../core/http/api-error';
import { Button } from '../../../../shared/ui/button/button';
import { Icon } from '../../../../shared/ui/icon/icon';
import { TextField } from '../../../../shared/ui/text-field/text-field';

type AuthTab = 'login' | 'register';

/**
 * Acceso y registro. La versión móvil es 1:1 con `AuthScreen.kt`; en escritorio
 * se añade un panel de marca a la izquierda sin tocar el formulario.
 */
@Component({
  selector: 'app-auth-page',
  imports: [Button, Icon, TextField],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <a
      href="#auth-form"
      class="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-50 focus:rounded-xl focus:bg-primary focus:px-4 focus:py-2 focus:text-[13px] focus:font-semibold focus:text-on-primary"
    >
      Saltar al formulario
    </a>
    <div class="grid min-h-dvh bg-canvas lg:grid-cols-[1.05fr_1fr]">
      <!-- Panel de marca (solo escritorio) -->
      <aside
        class="relative hidden overflow-hidden bg-primary p-12 text-on-primary lg:flex lg:flex-col lg:justify-between"
      >
        <div class="absolute -right-24 -top-24 size-[420px] rounded-full bg-white/10"></div>
        <div class="absolute -bottom-32 -left-16 size-[380px] rounded-full bg-black/10"></div>

        <div class="relative flex items-center gap-3">
          <span class="grid size-12 place-items-center rounded-2xl bg-white/15">
            <app-icon name="accessibility" [size]="30" />
          </span>
          <span class="text-[22px] font-bold">AccessPath</span>
        </div>

        <div class="relative max-w-lg">
          <h1 class="text-[42px] font-bold leading-[1.08] tracking-tight">
            La accesibilidad de cada sitio, contada por quienes lo viven.
          </h1>
          <p class="mt-5 text-[16px] leading-relaxed text-on-primary/80">
            Descubre si un lugar es accesible antes de ir, guarda tus sitios de confianza y comparte
            lo que sabes con la comunidad.
          </p>
          <ul class="mt-8 flex flex-col gap-3 text-[14px] text-on-primary/90">
            <li class="flex items-center gap-3">
              <app-icon name="check_circle" [size]="20" /> Semáforo por dimensión, sin medias opacas
            </li>
            <li class="flex items-center gap-3">
              <app-icon name="check_circle" [size]="20" /> Tu perfil funcional decide qué preguntas
              importan
            </li>
            <li class="flex items-center gap-3">
              <app-icon name="check_circle" [size]="20" /> Guarda sitios y consúltalos cuando
              quieras
            </li>
          </ul>
        </div>

        <p class="relative text-[12px] text-on-primary/80">AccessPath · Accesibilidad para todos</p>
      </aside>

      <!-- Formulario -->
      <main
        id="auth-form"
        tabindex="-1"
        class="flex min-h-dvh flex-col items-center justify-center px-6 py-12 outline-none lg:px-10"
      >
        <div class="w-full max-w-[420px]">
          <div class="mb-4 flex flex-col items-center lg:hidden">
            <app-icon name="accessibility" [size]="56" class="text-primary" />
            <h1 class="mt-2 text-[28px] font-medium text-ink">AccessPath</h1>
            <p class="text-[13px] text-ink-2">Accesibilidad para todos</p>
          </div>

          <div class="mb-6 hidden lg:block">
            <h2 class="text-[26px] font-bold text-ink">Bienvenido de nuevo</h2>
            <p class="mt-1 text-[14px] text-ink-2">
              Inicia sesión para ver tus sitios guardados y valoraciones.
            </p>
          </div>

          <!-- Tabs -->
          <div class="mb-6 rounded-2xl bg-surface-variant p-1" role="group" aria-label="Acceso">
            <div class="grid grid-cols-2 gap-1">
              <button
                type="button"
                [attr.aria-pressed]="tab() === 'login'"
                class="min-h-11 rounded-xl text-[14px] font-medium transition-colors"
                [class]="tab() === 'login' ? 'bg-primary text-on-primary shadow-e1' : 'text-ink-2'"
                (click)="switchTab('login')"
              >
                Iniciar sesión
              </button>
              <button
                type="button"
                [attr.aria-pressed]="tab() === 'register'"
                class="min-h-11 rounded-xl text-[14px] font-medium transition-colors"
                [class]="
                  tab() === 'register' ? 'bg-primary text-on-primary shadow-e1' : 'text-ink-2'
                "
                (click)="switchTab('register')"
              >
                Registrarse
              </button>
            </div>
          </div>

          <!-- Tarjeta del formulario, silueta móvil -->
          <form (submit)="submit($event)">
            <div class="rounded-3xl bg-surface p-6 shadow-e2 lg:p-7">
              <div class="flex flex-col gap-4">
                @if (tab() === 'login') {
                  <app-text-field
                    label="Correo electrónico"
                    type="email"
                    leadingIcon="email"
                    autocomplete="email"
                    inputmode="email"
                    [value]="loginEmail()"
                    (valueChange)="loginEmail.set($event)"
                  />
                  <app-text-field
                    label="Contraseña"
                    [type]="'password'"
                    leadingIcon="lock"
                    autocomplete="current-password"
                    [passwordVisible]="showLoginPassword()"
                    [value]="loginPassword()"
                    [trailingIcon]="showLoginPassword() ? 'visibility_off' : 'visibility'"
                    [trailingLabel]="
                      showLoginPassword() ? 'Ocultar contraseña' : 'Mostrar contraseña'
                    "
                    (valueChange)="loginPassword.set($event)"
                    (trailingClick)="showLoginPassword.set(!showLoginPassword())"
                    (submit)="submit()"
                  />
                } @else {
                  <app-text-field
                    label="Nombre de usuario (opcional)"
                    leadingIcon="person"
                    autocomplete="username"
                    [value]="regUsername()"
                    (valueChange)="regUsername.set($event)"
                  />
                  <app-text-field
                    label="Correo electrónico"
                    type="email"
                    leadingIcon="email"
                    autocomplete="email"
                    inputmode="email"
                    [value]="regEmail()"
                    (valueChange)="regEmail.set($event)"
                  />
                  <app-text-field
                    label="Contraseña"
                    type="password"
                    leadingIcon="lock"
                    autocomplete="new-password"
                    [passwordVisible]="showRegPassword()"
                    [value]="regPassword()"
                    [trailingIcon]="showRegPassword() ? 'visibility_off' : 'visibility'"
                    [trailingLabel]="
                      showRegPassword() ? 'Ocultar contraseña' : 'Mostrar contraseña'
                    "
                    (valueChange)="regPassword.set($event)"
                    (trailingClick)="showRegPassword.set(!showRegPassword())"
                  />
                  <app-text-field
                    label="Confirmar contraseña"
                    [type]="'password'"
                    leadingIcon="lock"
                    autocomplete="new-password"
                    [passwordVisible]="showRegPasswordConfirm()"
                    [value]="regPasswordConfirm()"
                    [trailingIcon]="showRegPasswordConfirm() ? 'visibility_off' : 'visibility'"
                    [trailingLabel]="
                      showRegPasswordConfirm() ? 'Ocultar contraseña' : 'Mostrar contraseña'
                    "
                    (valueChange)="regPasswordConfirm.set($event)"
                    (trailingClick)="showRegPasswordConfirm.set(!showRegPasswordConfirm())"
                    (submit)="submit()"
                  />
                }
              </div>

              @if (error()) {
                <div
                  class="mt-4 rounded-xl bg-error/10 px-4 py-2.5 text-[12px] leading-snug text-error"
                  role="alert"
                >
                  {{ error() }}
                </div>
              }
            </div>

            <div class="mt-6">
              <app-button
                type="submit"
                size="lg"
                [block]="true"
                [loading]="loading()"
                loadingLabel="Comprobando"
              >
                {{ tab() === 'login' ? 'Iniciar sesión' : 'Crear cuenta' }}
              </app-button>
            </div>

            <div class="mt-2 text-center">
              <button
                type="button"
                class="min-h-10 rounded-lg px-3 text-[13px] font-medium text-primary hover:bg-primary/6"
                (click)="enterDemo()"
              >
                Explorar en modo demo, sin cuenta
              </button>
            </div>
          </form>

          <p class="mt-6 text-center text-[11px] leading-relaxed text-ink-3 lg:text-left">
            Tus datos de accesibilidad son opcionales. Puedes borrar tu perfil funcional en
            cualquier momento desde Configuración.
          </p>
        </div>
      </main>
    </div>
  `,
})
export class AuthPage {
  private readonly auth = inject(AuthStore);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);

  protected readonly tab = signal<AuthTab>('login');
  protected readonly loading = signal(false);
  protected readonly error = signal<string | null>(null);

  protected readonly loginEmail = signal('');
  protected readonly loginPassword = signal('');
  protected readonly regUsername = signal('');
  protected readonly regEmail = signal('');
  protected readonly regPassword = signal('');
  protected readonly regPasswordConfirm = signal('');

  protected readonly showLoginPassword = signal(false);
  protected readonly showRegPassword = signal(false);
  protected readonly showRegPasswordConfirm = signal(false);

  protected switchTab(tab: AuthTab): void {
    this.tab.set(tab);
    this.error.set(null);
  }

  protected submit(event?: Event): void {
    event?.preventDefault();
    void this.doSubmit();
  }

  private async doSubmit(): Promise<void> {
    if (this.loading()) {
      return;
    }
    this.error.set(null);
    this.loading.set(true);
    try {
      if (this.tab() === 'login') {
        await this.auth.login(this.loginEmail(), this.loginPassword());
      } else {
        if (this.regPassword() !== this.regPasswordConfirm()) {
          this.error.set('Las contraseñas no coinciden');
          return;
        }
        await this.auth.register(this.regUsername(), this.regEmail(), this.regPassword());
      }
      await this.goToRedirect();
    } catch (err) {
      this.error.set(apiErrorMessage(err, 'No se pudo completar la operación.'));
    } finally {
      this.loading.set(false);
    }
  }

  protected enterDemo(): void {
    this.auth.enterDemo();
    void this.goToRedirect();
  }

  private async goToRedirect(): Promise<void> {
    const redirect = this.route.snapshot.queryParamMap.get('redirect');
    await this.router.navigateByUrl(redirect && redirect.startsWith('/') ? redirect : '/mapa');
  }
}
