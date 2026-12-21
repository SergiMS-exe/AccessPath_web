import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';

import { FocusTrap } from '../focus-trap/focus-trap';
import { Icon } from '../icon/icon';

/**
 * Diálogo modal con la silueta de los `Dialog` de Compose: superficie
 * `background`, radio 24, cabecera con título y cierre, contenido scrolleable.
 */
@Component({
  selector: 'app-modal',
  imports: [Icon, FocusTrap],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    '(document:keydown.escape)': 'close()',
  },
  template: `
    @if (open()) {
      <div
        class="fixed inset-0 z-50 flex items-end justify-center p-0 sm:items-center sm:p-6"
        role="presentation"
      >
        <div
          class="absolute inset-0 animate-fade-in bg-black/45"
          (click)="dismiss.emit()"
          aria-hidden="true"
        ></div>

        <div
          class="relative flex max-h-[92dvh] w-full flex-col overflow-hidden rounded-t-3xl bg-canvas shadow-e3 animate-sheet-in sm:max-h-[85dvh] sm:max-w-lg sm:rounded-2xl sm:animate-page-up"
          role="dialog"
          aria-modal="true"
          tabindex="-1"
          appFocusTrap
          [attr.aria-label]="title()"
        >
          <div class="flex items-start justify-between gap-4 px-5 pt-3 sm:pt-4">
            <div class="min-w-0 pt-2">
              <h2 class="text-[17px] font-semibold leading-tight text-ink">{{ title() }}</h2>
              @if (subtitle()) {
                <p class="mt-1 text-[12px] text-ink-3">{{ subtitle() }}</p>
              }
            </div>
            <button
              type="button"
              class="grid size-12 place-items-center rounded-full text-ink transition-colors hover:bg-ink/6"
              aria-label="Cerrar"
              (click)="dismiss.emit()"
            >
              <app-icon name="close" [size]="18" />
            </button>
          </div>

          <div class="thin-scroll min-h-0 flex-1 overflow-y-auto px-5 pb-5 pt-3">
            <ng-content />
          </div>

          <ng-content select="[apFooter]" />
        </div>
      </div>
    }
  `,
})
export class Modal {
  readonly open = input(false);
  readonly title = input('');
  readonly subtitle = input<string | null>(null);
  readonly dismiss = output<void>();

  protected close(): void {
    if (this.open()) {
      this.dismiss.emit();
    }
  }
}
