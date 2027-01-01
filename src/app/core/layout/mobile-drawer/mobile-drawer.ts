import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';

import { AuthStore } from '../../auth/auth.store';
import { APP_CONFIG } from '../../config/app-config';
import { FocusTrap } from '../../../shared/ui/focus-trap/focus-trap';
import { Icon } from '../../../shared/ui/icon/icon';
import { Logo } from '../../../shared/ui/logo/logo';
import { currentUrl } from '../current-url';
import { DrawerService } from '../drawer.service';
import { NAV_ITEMS, isNavItemActive, type NavItem } from '../nav-items';

/**
 * Menú móvil: las mismas secciones que la barra lateral y, al pie, el perfil
 * (o «Entrar» sin sesión). El modo oscuro y cerrar sesión están en
 * Configuración.
 */
@Component({
  selector: 'app-mobile-drawer',
  imports: [Icon, Logo, FocusTrap, RouterLink],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    '(document:keydown.escape)': 'close()',
  },
  templateUrl: './mobile-drawer.html',
})
export class MobileDrawer {
  protected readonly drawer = inject(DrawerService);
  protected readonly auth = inject(AuthStore);
  protected readonly items = NAV_ITEMS;
  protected readonly buyMeACoffeeUrl = inject(APP_CONFIG).buyMeACoffeeUrl;
  private readonly url = currentUrl();

  protected isActive(item: NavItem): boolean {
    return isNavItemActive(item, this.url());
  }

  protected close(): void {
    this.drawer.hide();
  }
}
