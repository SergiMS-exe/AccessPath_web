import { ChangeDetectionStrategy, Component, input } from '@angular/core';

import { Icon } from '../icon/icon';

/** Estado vacío consistente en listas, colecciones y valoraciones. */
@Component({
  selector: 'app-empty-state',
  imports: [Icon],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div
      class="flex flex-col items-center justify-center gap-3 rounded-2xl bg-surface-variant px-6 py-10 text-center"
    >
      <span class="grid size-14 place-items-center rounded-full bg-surface text-ink-3 shadow-e1">
        <app-icon [name]="icon()" [size]="26" />
      </span>
      <h2 class="text-[16px] font-semibold text-ink">{{ title() }}</h2>
      @if (description()) {
        <p class="max-w-sm text-[13px] leading-relaxed text-ink-3">{{ description() }}</p>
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
