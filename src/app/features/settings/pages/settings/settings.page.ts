import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { Router, RouterLink } from '@angular/router';

import { AuthStore } from '../../../../core/auth/auth.store';
import { apiErrorMessage } from '../../../../core/http/api-error';
import { ThemeService } from '../../../../core/config/theme.service';
import { SavedStore } from '../../../saved';
import { MobileHeader } from '../../../../core/layout/mobile-header/mobile-header';
import { Icon } from '../../../../shared/ui/icon/icon';
import { Switch } from '../../../../shared/ui/switch/switch';
import { AccessibilityLegend } from '../../../places';
import { LegalNav } from '../../../../shared/ui/legal-nav/legal-nav';

/** Ajustes: apariencia, cuenta, privacidad y estado de la conexión. */
@Component({
  selector: 'app-settings-page',
  imports: [RouterLink, MobileHeader, Icon, Switch, AccessibilityLegend, LegalNav],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <app-mobile-header title="Configuración" />

    <div class="mx-auto w-full max-w-3xl px-4 pb-12 lg:px-6 lg:py-8">
      <header class="mb-6 hidden lg:block">
        <h1 class="text-[28px] font-semibold tracking-tight text-ink">Configuración</h1>
        <p class="mt-1 text-[14px] text-ink-2">Apariencia, cuenta y privacidad.</p>
      </header>

      <div class="flex flex-col gap-4">
        <section class="overflow-hidden rounded-2xl bg-surface shadow-e1">
          <h2 class="border-b border-line px-4 py-3 text-[13px] font-semibold text-ink-3">
            Apariencia
          </h2>
          <div class="flex items-center justify-between gap-4 px-4 py-4">
            <div class="flex items-center gap-3">
              <span
                class="grid size-10 place-items-center rounded-xl bg-surface-variant text-ink-2"
              >
                <app-icon [name]="theme.dark() ? 'dark_mode' : 'light_mode'" [size]="18" />
              </span>
              <div>
                <p class="text-[14px] font-medium text-ink">Modo oscuro</p>
                <p class="text-[12px] text-ink-3">Se guarda en este navegador.</p>
              </div>
            </div>
            <app-switch
              [checked]="theme.dark()"
              label="Modo oscuro"
              (checkedChange)="theme.setDark($event)"
            />
          </div>
          <div class="border-t border-line px-4 py-4">
            <p class="mb-2 text-[13px] font-medium text-ink">Leyenda del semáforo</p>
            <app-accessibility-legend />
          </div>
        </section>

        <section class="overflow-hidden rounded-2xl bg-surface shadow-e1">
          <h2 class="border-b border-line px-4 py-3 text-[13px] font-semibold text-ink-3">
            Cuenta
          </h2>
          @if (auth.isAuthenticated()) {
            <div class="flex items-center gap-3 px-4 py-4">
              <span
                class="grid size-11 place-items-center rounded-full bg-primary/15 text-[15px] font-semibold text-primary"
                aria-hidden="true"
                >{{ auth.initials() }}</span
              >
              <div class="min-w-0 flex-1">
                <p class="truncate text-[14px] font-semibold text-ink">{{ auth.displayName() }}</p>
                <p class="truncate text-[12px] text-ink-3">
                  {{ auth.isDemo() ? 'Sesión de demostración (sin servidor)' : auth.user()?.email }}
                </p>
              </div>
              <button
                type="button"
                class="min-h-10 rounded-xl px-3 text-[13px] font-medium text-error hover:bg-error/8"
                (click)="logout()"
              >
                Cerrar sesión
              </button>
            </div>
          } @else {
            <div class="flex items-center justify-between gap-3 px-4 py-4">
              <p class="text-[13px] text-ink-2">Inicia sesión para sincronizar tus sitios.</p>
              <a
                routerLink="/auth"
                class="min-h-10 rounded-xl bg-primary px-4 py-2 text-[13px] font-semibold text-on-primary"
                >Entrar</a
              >
            </div>
          }
        </section>

        @if (auth.isAuthenticated() && !auth.isDemo()) {
          <section class="overflow-hidden rounded-2xl border border-line bg-surface">
            <h2 class="border-b border-line px-4 py-3 text-[13px] font-medium text-ink-3">
              Seguridad
            </h2>
            <a
              routerLink="/ajustes/seguridad"
              class="flex min-h-14 items-center gap-3 px-4 py-3 transition-colors hover:bg-surface-variant"
            >
              <app-icon name="lock" [size]="18" class="text-ink-3" />
              <span class="min-w-0 flex-1">
                <span class="block text-[14px] font-medium text-ink">Seguridad de la cuenta</span>
                <span class="block text-[12px] text-ink-3"
                  >Cambiar contraseña, confirmar el correo y cerrar sesiones.</span
                >
              </span>
              <app-icon name="chevron_right" [size]="18" class="text-ink-3" />
            </a>
          </section>
        }

        <section class="overflow-hidden rounded-2xl border border-line bg-surface">
          <h2 class="border-b border-line px-4 py-3 text-[13px] font-medium text-ink-3">
            Accesibilidad
          </h2>
          <a
            routerLink="/perfil"
            class="flex min-h-14 items-center gap-3 px-4 py-3 transition-colors hover:bg-surface-variant"
          >
            <app-icon name="accessibility_new" [size]="18" class="text-ink-3" />
            <span class="min-w-0 flex-1">
              <span class="block text-[14px] font-medium text-ink">Perfil de accesibilidad</span>
              <span class="block text-[12px] text-ink-3"
                >Elige qué necesidades te importan. Es opcional, editable y borrable cuando
                quieras.</span
              >
            </span>
            <app-icon name="chevron_right" [size]="18" class="text-ink-3" />
          </a>
        </section>

        @if (auth.user()?.aliasNeedsReview) {
          <section class="rounded-2xl border border-line bg-surface p-4" aria-labelledby="alias-h">
            <h2 id="alias-h" class="text-[14px] font-semibold text-ink">Revisa tu alias público</h2>
            <p class="mt-1 text-[13px] text-ink-2">
              Tu alias actual («{{ auth.user()?.username }}») se creó a partir de tu correo y es
              visible junto a tus comentarios. Puedes cambiarlo por otro; no lo cambiaremos
              nosotros.
            </p>
            <form class="mt-3 flex flex-wrap items-end gap-2" (submit)="saveAlias($event)">
              <label class="flex min-w-[12rem] flex-1 flex-col text-[12px] text-ink-2">
                Nuevo alias
                <input
                  class="mt-1 min-h-11 rounded-xl border border-line bg-surface px-3 text-[14px] text-ink"
                  [value]="alias()"
                  (input)="alias.set($any($event.target).value)"
                  maxlength="40"
                  autocomplete="nickname"
                />
              </label>
              <button
                type="submit"
                class="min-h-11 rounded-xl bg-primary px-4 text-[13px] font-semibold text-on-primary"
              >
                Guardar alias
              </button>
            </form>
            @if (aliasMsg()) {
              <p class="mt-2 text-[12px] text-ink" role="status">{{ aliasMsg() }}</p>
            }
          </section>
        }

        <section class="overflow-hidden rounded-2xl border border-line bg-surface">
          <h2 class="border-b border-line px-4 py-3 text-[13px] font-medium text-ink-3">
            Privacidad y datos
          </h2>
          @if (auth.isAuthenticated() && !auth.isDemo()) {
            <button
              type="button"
              class="flex min-h-14 w-full items-center gap-3 px-4 py-3 text-left transition-colors hover:bg-surface-variant"
              (click)="download()"
            >
              <app-icon name="download" [size]="18" class="text-ink-3" />
              <span class="min-w-0 flex-1">
                <span class="block text-[14px] font-medium text-ink">Descargar mis datos</span>
                <span class="block text-[12px] text-ink-3"
                  >Archivo JSON con todo lo que guardamos sobre ti.</span
                >
              </span>
            </button>
            <a
              routerLink="/ajustes/eliminar-cuenta"
              class="flex min-h-14 items-center gap-3 px-4 py-3 transition-colors hover:bg-surface-variant"
            >
              <app-icon name="delete" [size]="18" class="text-error" />
              <span class="min-w-0 flex-1">
                <span class="block text-[14px] font-medium text-error">Eliminar mi cuenta</span>
                <span class="block text-[12px] text-ink-3"
                  >Borra tu cuenta, comentarios y fotos.</span
                >
              </span>
              <app-icon name="chevron_right" [size]="18" class="text-ink-3" />
            </a>
          }
          @if (exportError()) {
            <p class="px-4 py-2 text-[12px] text-error" role="alert">{{ exportError() }}</p>
          }
          <a
            routerLink="/guardados"
            class="flex min-h-14 items-center gap-3 px-4 py-3 transition-colors hover:bg-surface-variant"
          >
            <app-icon name="bookmark" [size]="18" class="text-ink-3" />
            <span class="min-w-0 flex-1">
              <span class="block text-[14px] font-medium text-ink">Sitios guardados</span>
              <span class="block text-[12px] text-ink-3"
                >{{ saved.count() }} sitios en este dispositivo o cuenta.</span
              >
            </span>
            <app-icon name="chevron_right" [size]="18" class="text-ink-3" />
          </a>
        </section>

        <section class="rounded-2xl bg-surface p-4 shadow-e1" aria-labelledby="legal-h">
          <h2 id="legal-h" class="mb-2 text-[13px] font-semibold text-ink-3">Información legal</h2>
          <app-legal-nav />
        </section>

        <section class="rounded-2xl bg-surface shadow-e1">
          <h2 class="border-b border-line px-4 py-3 text-[13px] font-semibold text-ink-3">
            Acerca de
          </h2>
          <div class="flex items-center justify-between px-4 py-3.5">
            <span class="text-[13px] text-ink-2">Versión web</span>
            <span class="text-[13px] font-medium text-ink">0.1.0 · Angular 21 LTS</span>
          </div>
          <div class="flex items-center justify-between border-t border-line px-4 py-3.5">
            <span class="text-[13px] text-ink-2">Datos</span>
            <span class="text-[13px] font-medium text-ink">
              {{ saved.offline() ? 'Modo local / demo' : 'Servidor AccessPath' }}
            </span>
          </div>
          <p class="border-t border-line px-4 py-3 text-[11px] leading-relaxed text-ink-3">
            AccessPath nunca colapsa la accesibilidad en una media. Cada dimensión conserva su
            semáforo y el estado global es el peor resultado con datos.
          </p>
        </section>
      </div>
    </div>
  `,
})
export class SettingsPage {
  protected readonly theme = inject(ThemeService);
  protected readonly auth = inject(AuthStore);
  protected readonly saved = inject(SavedStore);
  private readonly router = inject(Router);
  protected readonly alias = signal('');
  protected readonly aliasMsg = signal<string | null>(null);
  protected readonly exportError = signal<string | null>(null);

  protected async saveAlias(event: Event): Promise<void> {
    event.preventDefault();
    try {
      await this.auth.setAlias(this.alias());
      this.aliasMsg.set('Alias actualizado.');
    } catch (err) {
      this.aliasMsg.set(apiErrorMessage(err, 'No se pudo cambiar el alias.'));
    }
  }

  protected async download(): Promise<void> {
    this.exportError.set(null);
    try {
      await this.auth.exportData();
    } catch (err) {
      this.exportError.set(apiErrorMessage(err, 'No se pudieron descargar tus datos.'));
    }
  }

  protected logout(): void {
    this.auth.logout();
    void this.router.navigateByUrl('/auth');
  }
}
