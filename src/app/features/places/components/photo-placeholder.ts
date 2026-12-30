import { ChangeDetectionStrategy, Component, computed, input, signal } from '@angular/core';

import { Icon } from '../../../shared/ui/icon/icon';

/**
 * Foto o su hueco: si el seed es una URL real, carga la imagen; si no hay URL o
 * falla la carga, queda el hueco en `tint`.
 */
@Component({
  selector: 'app-photo-placeholder',
  imports: [Icon],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="relative h-full w-full overflow-hidden bg-tint">
      @if (isUrl() && !failed()) {
        <img
          [src]="seed()"
          [alt]="alt()"
          loading="lazy"
          class="h-full w-full object-cover"
          (error)="failed.set(true)"
        />
      } @else {
        <span class="absolute inset-0 grid place-items-center text-ink-2">
          <app-icon name="image" [size]="26" />
        </span>
      }
    </div>
  `,
})
export class PhotoPlaceholder {
  readonly seed = input('');
  /** Texto alternativo; vacío = decorativa. */
  readonly alt = input('');
  readonly failed = signal(false);

  protected readonly isUrl = computed(() => /^(https?:)?\/\//.test(this.seed()));
}
