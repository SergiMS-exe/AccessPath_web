import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { Router, RouterLink, RouterLinkActive } from '@angular/router';

import { AuthStore } from '../../auth/auth.store';
import { ThemeService } from '../../config/theme.service';
import { Icon } from '../../../shared/ui/icon/icon';
import { Logo } from '../../../shared/ui/logo/logo';
import { NavigationCountsService } from '../navigation-counts.service';

interface NavItem {
  readonly label: string;
  readonly icon: string;
  readonly route: string;
  readonly exact?: boolean;
}

const NAV: readonly NavItem[] = [
  { label: 'Mapa', icon: 'map', route: '/mapa' },
  { label: 'Lugares', icon: 'list', route: '/lista' },
  { label: 'Inicio', icon: 'home', route: '/inicio' },
  { label: 'Sitios guardados', icon: 'bookmark_border', route: '/guardados' },
  { label: 'Mis valoraciones', icon: 'rate_review', route: '/mis-valoraciones' },
  { label: 'Configuración', icon: 'settings', route: '/ajustes' },
];

/** Navegación de escritorio. En móvil se usa el drawer 1:1 de la app. */
@Component({
  selector: 'app-sidebar',
  imports: [Icon, Logo, RouterLink, RouterLinkActive],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './sidebar.html',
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
