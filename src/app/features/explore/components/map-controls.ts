import { ChangeDetectionStrategy, Component, output } from '@angular/core';

import { Icon } from '../../../shared/ui/icon/icon';

/** Controles flotantes del mapa: mi ubicación + zoom, 1:1 con el móvil. */
@Component({
  selector: 'app-map-controls',
  imports: [Icon],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="flex flex-col gap-3">
      <button
        type="button"
        class="grid size-14 place-items-center rounded-full bg-surface text-primary shadow-e2 transition-transform active:scale-95"
        aria-label="Mi ubicación"
        (click)="myLocation.emit()"
      >
        <app-icon name="my_location" [size]="24" />
      </button>

      <div class="overflow-hidden rounded-full bg-surface shadow-e2">
        <button
          type="button"
          class="grid size-14 place-items-center text-icon transition-colors hover:bg-surface-variant"
          aria-label="Acercar el mapa"
          (click)="zoomIn.emit()"
        >
          <app-icon name="add" [size]="24" />
        </button>
        <div class="mx-auto h-px w-10 bg-line"></div>
        <button
          type="button"
          class="grid size-14 place-items-center text-icon transition-colors hover:bg-surface-variant"
          aria-label="Alejar el mapa"
          (click)="zoomOut.emit()"
        >
          <app-icon name="remove" [size]="24" />
        </button>
      </div>
    </div>
  `,
})
export class MapControls {
  readonly myLocation = output<void>();
  readonly zoomIn = output<void>();
  readonly zoomOut = output<void>();
}
