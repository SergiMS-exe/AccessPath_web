import { ChangeDetectionStrategy, Component, inject, input } from '@angular/core';
import { Router } from '@angular/router';

import { DrawerService } from '../drawer.service';
import { Icon } from '../../../shared/ui/icon/icon';

/**
 * Cabecera móvil: fila de iconos fija (menú o volver, y acciones proyectadas) y
 * debajo el título de la pantalla, que se desplaza con el contenido. Con
 * `apSupporting` se añade texto bajo el título (la dirección en la ficha).
 */
@Component({
  selector: 'app-mobile-header',
  imports: [Icon],
  changeDetection: ChangeDetectionStrategy.OnPush,
  // Sin caja propia: si no, la fila fija dejaría de serlo al pasar la cabecera.
  host: { class: 'contents' },
  templateUrl: './mobile-header.html',
})
export class MobileHeader {
  protected readonly drawer = inject(DrawerService);
  private readonly router = inject(Router);

  readonly title = input.required<string>();
  readonly back = input(false);
  readonly backLabel = input('Volver');
  /** Sustituye a «atrás» cuando la pantalla tiene su propia salida. */
  readonly backAction = input<(() => void) | null>(null);

  protected goBack(): void {
    const action = this.backAction();
    if (action) {
      action();
    } else if (window.history.length > 1) {
      window.history.back();
    } else {
      void this.router.navigateByUrl('/mapa');
    }
  }
}
