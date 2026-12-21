import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { Router, RouterLink } from '@angular/router';

import { AuthStore } from '../../../../core/auth/auth.store';
import { ThemeService } from '../../../../core/config/theme.service';
import { SavedStore } from '../../../saved';
import { MobileHeader } from '../../../../core/layout/mobile-header/mobile-header';
import { Icon } from '../../../../shared/ui/icon/icon';
import { Switch } from '../../../../shared/ui/switch/switch';
import { AccessibilityLegend } from '../../../places';

/** Ajustes: apariencia, cuenta, privacidad y estado de la conexión. */
@Component({
  selector: 'app-settings-page',
  imports: [RouterLink, MobileHeader, Icon, Switch, AccessibilityLegend],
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
          <h2
            class="border-b border-line px-4 py-3 text-[13px] font-semibold text-ink-3"
          >
            Apariencia
          </h2>
          <div class="flex items-center justify-between gap-4 px-4 py-4">
            <div class="flex items-center gap-3">
              <span class="grid size-10 place-items-center rounded-xl bg-surface-variant text-ink-2">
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
          <h2
            class="border-b border-line px-4 py-3 text-[13px] font-semibold text-ink-3"
          >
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

        <section class="overflow-hidden rounded-2xl border border-line bg-surface">
          <h2 class="border-b border-line px-4 py-3 text-[13px] font-medium text-ink-3">
            Privacidad y datos
          </h2>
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

        <section class="rounded-2xl bg-surface shadow-e1">
          <h2
            class="border-b border-line px-4 py-3 text-[13px] font-semibold text-ink-3"
          >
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

  protected logout(): void {
    this.auth.logout();
    void this.router.navigateByUrl('/auth');
  }
}
