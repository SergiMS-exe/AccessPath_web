import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';

import { Icon } from '../../../shared/ui/icon/icon';
import { ACCESSIBILITY_STATE_META, type AccessibilityState } from '../domain/accessibility.models';

/** Chip del semáforo: texto + color, nunca solo color. */
@Component({
  selector: 'app-accessibility-chip',
  imports: [Icon],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <span
      class="inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-[12px] font-semibold leading-none"
      [class]="meta().bgClass + ' ' + meta().textClass"
      [attr.aria-label]="'Accesibilidad: ' + meta().label"
    >
      <app-icon name="accessible" [size]="16" />
      {{ meta().label }}
    </span>
  `,
})
export class AccessibilityChip {
  readonly state = input.required<AccessibilityState>();
  protected readonly meta = computed(() => ACCESSIBILITY_STATE_META[this.state()]);
}
