import { ChangeDetectionStrategy, Component, inject, input } from '@angular/core';
import { Router, RouterLink } from '@angular/router';

import { AuthStore } from '../../auth/auth.store';
import { ThemeService } from '../../config/theme.service';
import { Icon } from '../../../shared/ui/icon/icon';

@Component({
  selector: 'app-topbar',
  imports: [Icon, RouterLink],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <header class="flex h-16 flex-none items-center gap-4 border-b border-line bg-surface px-6">
      <div class="min-w-0 flex-1">
        <h1 class="truncate text-[16px] font-semibold text-ink">{{ title() }}</h1>
      </div>

      @if (auth.isDemo()) {
        <span
          class="rounded-full bg-warning/15 px-3 py-1.5 text-[11px] font-bold uppercase tracking-wide text-warning"
          title="Los datos visibles son de ejemplo y no vienen del servidor"
          >Modo demo</span
        >
      }

      <a
        routerLink="/mapa"
        class="hidden items-center gap-2 rounded-xl border border-line px-3 py-2 text-[13px] font-medium text-ink-2 transition-colors hover:bg-surface-variant sm:inline-flex"
      >
        <app-icon name="map" [size]="18" />
        Explorar mapa
      </a>

      <button
        type="button"
        class="grid size-10 place-items-center rounded-xl text-ink-2 transition-colors hover:bg-surface-variant"
        [attr.aria-label]="theme.dark() ? 'Activar modo claro' : 'Activar modo oscuro'"
        (click)="theme.toggle()"
      >
        <app-icon [name]="theme.dark() ? 'light_mode' : 'dark_mode'" [size]="21" />
      </button>

      @if (auth.isAuthenticated()) {
        <details class="relative">
          <summary
            class="flex cursor-pointer list-none items-center gap-2 rounded-full p-1 pr-2 transition-colors hover:bg-surface-variant"
            aria-label="Menú de cuenta"
          >
            <span
              class="grid size-9 place-items-center rounded-full bg-primary/15 text-[13px] font-bold text-primary"
              aria-hidden="true"
              >{{ auth.initials() }}</span
            >
            <app-icon name="expand_more" [size]="18" class="text-ink-3" />
          </summary>
          <div
            class="absolute right-0 top-12 z-40 w-60 overflow-hidden rounded-2xl border border-line bg-surface p-2 shadow-e2"
          >
            <div class="px-3 py-2">
              <p class="truncate text-[13px] font-semibold text-ink">{{ auth.displayName() }}</p>
              <p class="truncate text-[11px] text-ink-3">
                {{ auth.isDemo() ? 'Sesión de demostración' : auth.user()?.email }}
              </p>
            </div>
            <a
              routerLink="/perfil"
              class="flex min-h-10 items-center gap-2 rounded-xl px-3 text-[13px] text-ink-2 hover:bg-surface-variant"
            >
              <app-icon name="accessibility_new" [size]="18" /> Perfil de accesibilidad
            </a>
            <a
              routerLink="/ajustes"
              class="flex min-h-10 items-center gap-2 rounded-xl px-3 text-[13px] text-ink-2 hover:bg-surface-variant"
            >
              <app-icon name="settings" [size]="18" /> Configuración
            </a>
            <button
              type="button"
              class="flex min-h-10 w-full items-center gap-2 rounded-xl px-3 text-left text-[13px] text-error hover:bg-error/8"
              (click)="logout()"
            >
              <app-icon name="logout" [size]="18" /> Cerrar sesión
            </button>
          </div>
        </details>
      } @else {
        <a
          routerLink="/auth"
          class="rounded-xl bg-primary px-4 py-2.5 text-[13px] font-semibold text-on-primary shadow-e1 hover:brightness-110"
          >Entrar</a
        >
      }
    </header>
  `,
})
export class Topbar {
  private readonly router = inject(Router);
  protected readonly auth = inject(AuthStore);
  protected readonly theme = inject(ThemeService);

  readonly title = input('AccessPath');

  protected logout(): void {
    this.auth.logout();
    void this.router.navigateByUrl('/auth');
  }
}
