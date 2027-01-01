import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';

import { AuthStore } from '../../auth/auth.store';
import { APP_CONFIG } from '../../config/app-config';
import { Icon } from '../../../shared/ui/icon/icon';
import { Logo } from '../../../shared/ui/logo/logo';
import { currentUrl } from '../current-url';
import { NAV_ITEMS, isNavItemActive, type NavItem } from '../nav-items';

/**
 * Navegación de escritorio. El modo oscuro y cerrar sesión están en
 * Configuración; al pie, el perfil (o «Entrar» sin sesión).
 */
@Component({
  selector: 'app-sidebar',
  imports: [Icon, Logo, RouterLink],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './sidebar.html',
})
export class Sidebar {
  protected readonly auth = inject(AuthStore);
  protected readonly nav = NAV_ITEMS;
  protected readonly buyMeACoffeeUrl = inject(APP_CONFIG).buyMeACoffeeUrl;
  private readonly url = currentUrl();

  protected isActive(item: NavItem): boolean {
    return isNavItemActive(item, this.url());
  }
}
