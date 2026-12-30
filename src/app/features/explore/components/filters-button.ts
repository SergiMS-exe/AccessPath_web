import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';

import { Icon } from '../../../shared/ui/icon/icon';

/** Botón «Filtros» con el número de filtros puestos. Va dentro del buscador. */
@Component({
  selector: 'app-filters-button',
  imports: [Icon],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'flex flex-none' },
  template: `
    <button
      type="button"
      class="flex min-h-[50px] items-center gap-2 rounded-r-[9px] px-3.5 text-[16px] font-semibold text-primary transition-colors hover:bg-surface-variant focus-visible:-outline-offset-2"
      aria-haspopup="dialog"
      [attr.aria-label]="label()"
    >
      <app-icon name="filter_list" [size]="20" />
      Filtros
      @if (count() > 0) {
        <span
          class="grid h-6 min-w-6 place-items-center rounded-full bg-primary px-1.5 text-[15px] leading-none tabular-nums text-on-primary"
          >{{ count() }}</span
        >
      }
    </button>
  `,
})
export class FiltersButton {
  readonly count = input(0);

  protected readonly label = computed(() => {
    const count = this.count();
    return count === 0 ? 'Filtros' : `Filtros, ${count} ${count === 1 ? 'puesto' : 'puestos'}`;
  });
}
