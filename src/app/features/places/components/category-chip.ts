import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';

import { PLACE_CATEGORY_META, type PlaceCategory } from '../domain/place.model';
import { Icon } from '../../../shared/ui/icon/icon';

@Component({
  selector: 'app-category-chip',
  imports: [Icon],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <span
      class="inline-flex items-center gap-1.5 rounded-lg bg-surface-variant px-2 py-1 text-[11px] font-medium text-ink-2"
    >
      <app-icon [name]="meta().icon" [size]="14" />
      {{ meta().label }}
    </span>
  `,
})
export class CategoryChip {
  readonly category = input.required<PlaceCategory>();
  protected readonly meta = computed(() => PLACE_CATEGORY_META[this.category()]);
}

@Component({
  selector: 'app-accessibility-legend',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <ul class="flex flex-wrap items-center gap-x-4 gap-y-2" aria-label="Leyenda de accesibilidad">
      @for (item of items; track item.label) {
        <li
          class="inline-flex items-center gap-1.5 text-[12px]"
          [class]="inverse() ? 'text-on-primary/85' : 'text-ink-2'"
        >
          <span class="size-2.5 rounded-full" [class]="item.dot"></span>
          {{ item.label }}
        </li>
      }
    </ul>
  `,
})
export class AccessibilityLegend {
  readonly inverse = input(false);

  protected readonly items = [
    { label: 'Accesible', dot: 'bg-access-green' },
    { label: 'Con salvedades', dot: 'bg-access-yellow' },
    { label: 'No accesible', dot: 'bg-access-red' },
    { label: 'Sin datos', dot: 'bg-access-grey' },
  ];
}
