import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { Router, RouterLink, RouterLinkActive } from '@angular/router';

import { AuthStore } from '../../auth/auth.store';
import { ThemeService } from '../../config/theme.service';
import { Icon } from '../../../shared/ui/icon/icon';
import { NavigationCountsService } from '../navigation-counts.service';

interface NavItem {
  readonly label: string;
  readonly icon: string;
  readonly route: string;
  readonly exact?: boolean;
}

const NAV: readonly NavItem[] = [
  { label: 'Mapa', icon: 'map', route: '/mapa' },
  { label: 'Inicio', icon: 'dashboard', route: '/inicio' },
  { label: 'Sitios guardados', icon: 'favorite', route: '/guardados' },
  { label: 'Mis valoraciones', icon: 'star', route: '/mis-valoraciones' },
  { label: 'Perfil de accesibilidad', icon: 'accessibility_new', route: '/perfil' },
  { label: 'Configuración', icon: 'settings', route: '/ajustes' },
];

/** Navegación de escritorio. En móvil se usa el drawer 1:1 de la app. */
@Component({
  selector: 'app-sidebar',
  imports: [Icon, RouterLink, RouterLinkActive],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <aside class="flex h-dvh w-[272px] flex-none flex-col border-r border-line bg-surface">
      <a
        routerLink="/mapa"
        class="flex items-center gap-3 px-6 pb-5 pt-7"
        aria-label="AccessPath, ir al mapa"
      >
        <span
          class="grid size-11 place-items-center rounded-2xl bg-primary text-on-primary shadow-e1"
        >
          <app-icon name="accessibility" [size]="27" />
        </span>
        <span>
          <span class="block text-[19px] font-bold leading-tight text-ink">AccessPath</span>
          <span class="block text-[11px] font-medium text-ink-3">Accesibilidad para todos</span>
        </span>
      </a>

      <nav class="mt-3 flex flex-1 flex-col gap-1 px-3" aria-label="Navegación principal">
        @for (item of nav; track item.route) {
          <a
            [routerLink]="item.route"
            routerLinkActive="bg-primary/12 text-primary"
            [routerLinkActiveOptions]="{ exact: true }"
            class="group flex min-h-11 items-center gap-3 rounded-xl px-3 text-[14px] font-medium text-ink-2 transition-colors hover:bg-surface-variant hover:text-ink"
          >
            <app-icon [name]="item.icon" [size]="21" />
            <span class="flex-1">{{ item.label }}</span>
            @if (item.route === '/guardados' && counts.saved() > 0) {
              <span
                class="rounded-full bg-primary px-2 py-0.5 text-[11px] font-bold text-on-primary"
                [attr.aria-label]="counts.saved() + ' sitios guardados'"
                >{{ counts.saved() }}</span
              >
            }
          </a>
        }
      </nav>

      <div class="border-t border-line px-3 pb-4 pt-3">
        <div class="mb-2 flex items-center gap-3 rounded-xl px-2 py-2">
          <span
            class="grid size-10 flex-none place-items-center rounded-full bg-primary/15 text-[15px] font-bold text-primary"
            aria-hidden="true"
            >{{ auth.initials() }}</span
          >
          <div class="min-w-0 flex-1">
            <p class="truncate text-[13px] font-semibold text-ink">
              {{ auth.displayName() || 'Invitado' }}
            </p>
            <p class="text-[11px] text-ink-3">
              {{ auth.isDemo() ? 'Sesión de demostración' : auth.user()?.email || 'Sin sesión' }}
            </p>
          </div>
        </div>

        <div class="flex items-center gap-1">
          <button
            type="button"
            class="flex min-h-10 flex-1 items-center gap-2 rounded-xl px-3 text-[13px] font-medium text-ink-2 transition-colors hover:bg-surface-variant"
            [attr.aria-label]="theme.dark() ? 'Activar modo claro' : 'Activar modo oscuro'"
            (click)="theme.toggle()"
          >
            <app-icon [name]="theme.dark() ? 'light_mode' : 'dark_mode'" [size]="20" />
            {{ theme.dark() ? 'Modo claro' : 'Modo oscuro' }}
          </button>
          @if (auth.isAuthenticated()) {
            <button
              type="button"
              class="grid size-10 place-items-center rounded-xl text-ink-2 transition-colors hover:bg-surface-variant"
              aria-label="Cerrar sesión"
              (click)="logout()"
            >
              <app-icon name="logout" [size]="20" />
            </button>
          } @else {
            <a
              routerLink="/auth"
              class="rounded-xl px-3 py-2 text-[13px] font-semibold text-primary hover:bg-primary/10"
              >Entrar</a
            >
          }
        </div>
      </div>
    </aside>
  `,
})
export class Sidebar {
  private readonly router = inject(Router);
  protected readonly auth = inject(AuthStore);
  protected readonly counts = inject(NavigationCountsService);
  protected readonly theme = inject(ThemeService);
  protected readonly nav = NAV;

  protected logout(): void {
    this.auth.logout();
    void this.router.navigateByUrl('/auth');
  }
}
