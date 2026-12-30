import { ChangeDetectionStrategy, Component, computed, input, output } from '@angular/core';

import { FocusTrap } from '../focus-trap/focus-trap';
import { Icon } from '../icon/icon';

export type ModalSize = 'md' | 'lg' | 'panel';

const SHEET =
  'max-h-[92dvh] animate-sheet-in rounded-t-3xl sm:max-h-[85dvh] sm:animate-page-up sm:rounded-2xl';
const FULL =
  'h-dvh max-h-dvh animate-sheet-in sm:h-auto sm:max-h-[min(92dvh,860px)] sm:animate-page-up sm:rounded-2xl';

const SHAPES: Readonly<Record<ModalSize, string>> = {
  md: `${SHEET} sm:max-w-lg`,
  lg: `${FULL} sm:max-w-[960px]`,
  panel: `${FULL} sm:max-w-[640px]`,
};

/**
 * Diálogo modal con la silueta de los `Dialog` de Compose: superficie
 * `surface`, radio 24, cabecera con título y cierre, contenido scrolleable.
 * Con `size="lg"` y `size="panel"` ocupa toda la pantalla en móvil; en
 * escritorio, hasta 960 px y 640 px. Lo marcado con `apFooter` queda fijo abajo.
 */
@Component({
  selector: 'app-modal',
  imports: [Icon, FocusTrap],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    '(document:keydown.escape)': 'onEscape($event)',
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
          class="relative flex w-full flex-col overflow-hidden bg-surface shadow-e3"
          [class]="shape()"
          role="dialog"
          aria-modal="true"
          tabindex="-1"
          appFocusTrap
          [attr.aria-label]="title()"
        >
          <div class="flex items-start justify-between gap-4 px-4 pt-3.5 sm:px-7 sm:pt-5">
            <div class="min-w-0 pt-2">
              <h2 class="m-0 text-[24px] font-semibold leading-tight tracking-[-0.02em] text-ink">
                {{ title() }}
              </h2>
              @if (subtitle()) {
                <p class="mt-1 text-[15px] text-ink-2">{{ subtitle() }}</p>
              }
            </div>
            <button
              type="button"
              class="inline-flex min-h-[46px] min-w-[46px] flex-none items-center justify-center gap-2 rounded-[10px] text-[16px] font-medium text-ink transition-colors hover:bg-surface-variant"
              [class]="large() ? 'border border-line-strong px-4' : ''"
              aria-label="Cerrar"
              (click)="dismiss.emit()"
            >
              <app-icon name="close" [size]="18" />
              @if (large()) {
                <span>Cerrar</span>
              }
            </button>
          </div>

          <div class="thin-scroll min-h-0 flex-1 overflow-y-auto px-4 pb-5 pt-3 sm:px-7">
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
  readonly size = input<ModalSize>('md');
  readonly dismiss = output<void>();

  /** Los tamaños a pantalla completa en móvil llevan «Cerrar» con texto. */
  protected readonly large = computed(() => this.size() !== 'md');
  protected readonly shape = computed(() => SHAPES[this.size()]);

  /** Escape cierra solo el diálogo, no también la ficha que haya detrás. */
  protected onEscape(event: Event): void {
    if (this.open()) {
      event.stopImmediatePropagation();
      this.dismiss.emit();
    }
  }
}
