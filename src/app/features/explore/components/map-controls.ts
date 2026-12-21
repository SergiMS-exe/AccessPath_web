import { ChangeDetectionStrategy, Component, output } from '@angular/core';

import { Icon } from '../../../shared/ui/icon/icon';

/** Controles flotantes del mapa: mi ubicación + zoom, 1:1 con el móvil. */
@Component({
  selector: 'app-map-controls',
  imports: [Icon],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './map-controls.html',
})
export class MapControls {
  readonly myLocation = output<void>();
  readonly zoomIn = output<void>();
  readonly zoomOut = output<void>();
}
