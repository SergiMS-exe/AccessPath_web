import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { NavigationEnd, Router } from '@angular/router';
import { filter } from 'rxjs';

import { AuthStore } from '../../auth/auth.store';
import { ThemeService } from '../../config/theme.service';
import { FocusTrap } from '../../../shared/ui/focus-trap/focus-trap';
import { Icon } from '../../../shared/ui/icon/icon';
import { Switch } from '../../../shared/ui/switch/switch';
import { NavigationCountsService } from '../navigation-counts.service';
import { DrawerService } from '../drawer.service';

interface DrawerItem {
  readonly key: string;
  readonly label: string;
  readonly icon: string;
  readonly route: string;
}

const ITEMS: readonly DrawerItem[] = [
  { key: 'home', label: 'Inicio', icon: 'home', route: '/mapa' },
  { key: 'saved', label: 'Sitios Guardados', icon: 'favorite', route: '/guardados' },
  { key: 'reviews', label: 'Mis Valoraciones', icon: 'star', route: '/mis-valoraciones' },
  {
    key: 'profile',
    label: 'Mi perfil de accesibilidad',
    icon: 'accessibility_new',
    route: '/perfil',
  },
  { key: 'settings', label: 'Configuración', icon: 'settings', route: '/ajustes' },
];

/**
 * Drawer lateral móvil 1:1 con `DrawerMenu.kt`: 300 px, esquinas derechas 24,
 * perfil, 5 accesos, toggle de modo oscuro y cerrar sesión.
 */
@Component({
  selector: 'app-mobile-drawer',
  imports: [Icon, Switch, FocusTrap],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    '(document:keydown.escape)': 'close()',
  },
  template: `
    @if (drawer.open()) {
      <div class="fixed inset-0 z-[80] lg:hidden" role="presentation">
        <div
          class="absolute inset-0 animate-fade-in bg-black/45"
          (click)="close()"
          aria-hidden="true"
        ></div>

        <aside
          class="relative flex h-full w-[300px] animate-drawer-in flex-col overflow-y-auto rounded-r-3xl bg-surface px-6 pb-6 pt-safe shadow-e3 thin-scroll"
          role="dialog"
          aria-modal="true"
          tabindex="-1"
          appFocusTrap
          aria-label="Menú de navegación"
        >
          <div class="mt-[30px] flex items-center gap-4 pb-2">
            <span
              class="grid size-16 flex-none place-items-center rounded-full bg-primary/15 text-primary"
              aria-hidden="true"
            >
              <app-icon name="person" [size]="40" />
            </span>
            <div class="min-w-0">
              <p class="truncate text-[22px] font-bold leading-tight text-ink">
                {{ auth.displayName() || 'Invitado' }}
              </p>
              @if (auth.isDemo()) {
                <span
                  class="mt-1 inline-block rounded-xl bg-primary px-2 py-1 text-[11px] font-bold text-on-primary"
                  >MODO DEMO</span
                >
              }
            </div>
          </div>

          <p class="pb-6 text-[12px] text-ink-2">
            Nivel de contribuidor 1 · {{ counts.reviews() }} Valoraciones
            @if (counts.saved() > 0) {
              · {{ counts.saved() }} guardados
            }
          </p>

          <nav class="flex flex-col gap-2" aria-label="Secciones">
            @for (item of items; track item.key) {
              <button
                type="button"
                class="flex w-full items-center gap-3 rounded-2xl px-4 py-3.5 text-left transition-colors duration-150"
                [class]="
                  isActive(item)
                    ? 'bg-primary text-on-primary'
                    : 'bg-surface-variant text-ink hover:bg-line'
                "
                [attr.aria-current]="isActive(item) ? 'page' : null"
                (click)="navigate(item)"
              >
                <app-icon [name]="item.icon" [size]="24" />
                <span class="text-[16px] font-semibold leading-tight">{{ item.label }}</span>
              </button>
            }
          </nav>

          <div class="mt-6 rounded-2xl bg-surface-variant px-4 py-3">
            <div class="flex items-center justify-between gap-3">
              <span class="flex items-center gap-3 text-[14px] font-medium text-ink">
                <app-icon [name]="theme.dark() ? 'dark_mode' : 'light_mode'" [size]="24" />
                Modo Oscuro
              </span>
              <app-switch
                [checked]="theme.dark()"
                label="Modo oscuro"
                (checkedChange)="theme.setDark($event)"
              />
            </div>
          </div>

          <div class="flex-1"></div>

          <button
            type="button"
            class="mt-6 flex min-h-12 w-full items-center justify-center gap-2 rounded-2xl text-[14px] font-medium text-ink-2 transition-colors hover:bg-surface-variant"
            (click)="logout()"
          >
            <app-icon name="logout" [size]="22" />
            Cerrar Sesión
          </button>
        </aside>
      </div>
    }
  `,
})
export class MobileDrawer {
  protected readonly drawer = inject(DrawerService);
  protected readonly auth = inject(AuthStore);
  protected readonly counts = inject(NavigationCountsService);
  protected readonly theme = inject(ThemeService);
  private readonly router = inject(Router);

  protected readonly items = ITEMS;
  private readonly url = signal(this.router.url);

  constructor() {
    this.router.events
      .pipe(filter((event): event is NavigationEnd => event instanceof NavigationEnd))
      .subscribe((event) => this.url.set(event.urlAfterRedirects));
  }

  protected isActive(item: DrawerItem): boolean {
    const path = this.url().split('?')[0];
    if (item.route === '/mapa') {
      return path === '/mapa' || path.startsWith('/lugares') || path.startsWith('/explorar');
    }
    return path === item.route || path.startsWith(`${item.route}/`);
  }

  protected navigate(item: DrawerItem): void {
    void this.router.navigateByUrl(item.route);
    this.close();
  }

  protected close(): void {
    this.drawer.hide();
  }

  protected logout(): void {
    this.auth.logout();
    this.close();
    void this.router.navigateByUrl('/auth');
  }
}
