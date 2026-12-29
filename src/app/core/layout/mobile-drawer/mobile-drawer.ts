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
  { key: 'saved', label: 'Sitios Guardados', icon: 'bookmark_border', route: '/guardados' },
  { key: 'reviews', label: 'Mis Valoraciones', icon: 'rate_review', route: '/mis-valoraciones' },
  { key: 'settings', label: 'Configuración', icon: 'settings', route: '/ajustes' },
];

/**
 * Drawer lateral móvil 1:1 con `DrawerMenu.kt`: 300 px, esquinas derechas 24,
 * perfil, 4 accesos (el perfil de accesibilidad vive en Configuración), toggle
 * de modo oscuro y cerrar sesión.
 */
@Component({
  selector: 'app-mobile-drawer',
  imports: [Icon, Switch, FocusTrap],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    '(document:keydown.escape)': 'close()',
  },
  templateUrl: './mobile-drawer.html',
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
