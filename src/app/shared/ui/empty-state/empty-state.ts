import { ChangeDetectionStrategy, Component, input } from '@angular/core';

import { Icon } from '../icon/icon';

/** Estado vacío consistente en listas, colecciones y valoraciones. */
@Component({
  selector: 'app-empty-state',
  imports: [Icon],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div
      class="flex flex-col items-center justify-center gap-3 rounded-[14px] bg-surface-variant px-6 py-10 text-center"
    >
      <app-icon [name]="icon()" [size]="28" class="text-ink-2" />
      <h2 class="m-0 text-[18px] font-semibold text-ink">{{ title() }}</h2>
      @if (description()) {
        <p class="m-0 max-w-sm text-[16px] leading-relaxed text-ink-2">{{ description() }}</p>
      }
      <ng-content />
    </div>
  `,
})
export class EmptyState {
  readonly icon = input('bookmark_border');
  readonly title = input.required<string>();
  readonly description = input<string | null>(null);
}
