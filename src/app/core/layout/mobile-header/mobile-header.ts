import { ChangeDetectionStrategy, Component, inject, input } from '@angular/core';
import { Router } from '@angular/router';

import { DrawerService } from '../drawer.service';
import { Icon } from '../../../shared/ui/icon/icon';

/**
 * Cabecera móvil de las pantallas con drawer o vuelta atrás. Mantiene la
 * jerarquía tipográfica de la app (título 20–22 px, acciones de 44 px).
 */
@Component({
  selector: 'app-mobile-header',
  imports: [Icon],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './mobile-header.html',
})
export class MobileHeader {
  protected readonly drawer = inject(DrawerService);
  private readonly router = inject(Router);

  readonly title = input.required<string>();
  readonly subtitle = input<string | null>(null);
  readonly back = input(false);

  protected goBack(): void {
    if (window.history.length > 1) {
      window.history.back();
    } else {
      void this.router.navigateByUrl('/mapa');
    }
  }
}
