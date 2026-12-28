import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';

import { Icon } from '../../../shared/ui/icon/icon';
import { FIT_RESULT_META, type Fit, type FitResultKey } from '../domain/fit.models';

/**
 * Resultado compacto de «Apto para mí» para listas, ficha del mapa y tarjetas.
 * Siempre texto + icono (nunca solo color) y etiqueta accesible completa.
 */
@Component({
  selector: 'app-fit-badge',
  imports: [Icon],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (meta(); as m) {
      <span
        class="inline-flex max-w-full items-center gap-1 rounded-xl px-2 py-0.5 text-[11px] font-semibold leading-tight"
        [class]="m.boxClass + ' ' + m.textClass"
        [attr.aria-label]="'Apto para mí: ' + label()"
      >
        <app-icon [name]="m.icon" [size]="14" aria-hidden="true" />
        <span class="truncate">{{ label() }}</span>
      </span>
    }
  `,
})
export class FitBadge {
  readonly fit = input<Fit | null | undefined>(null);

  protected readonly result = computed<FitResultKey | null>(() => {
    const fit = this.fit();
    return fit?.available && fit.result ? fit.result : null;
  });
  protected readonly meta = computed(() => {
    const result = this.result();
    return result ? FIT_RESULT_META[result] : null;
  });
  protected readonly label = computed(() => {
    const fit = this.fit();
    const result = this.result();
    return fit?.label?.trim() || (result ? FIT_RESULT_META[result].label : '');
  });
}
