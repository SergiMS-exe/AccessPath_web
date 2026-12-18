import { ChangeDetectionStrategy, Component, inject } from '@angular/core';

import { ToastService } from '../../../core/ui/toast.service';
import { Icon } from '../icon/icon';

/** Snackbar global, anclado abajo como el `SnackbarHost` de Compose. */
@Component({
  selector: 'app-toast-host',
  imports: [Icon],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div
      class="pointer-events-none fixed inset-x-0 bottom-4 z-[120] flex flex-col items-center gap-2 px-4 pb-safe"
      aria-live="polite"
      aria-atomic="false"
    >
      @for (message of toasts.messages(); track message.id) {
        <div
          class="pointer-events-auto flex max-w-md items-center gap-3 rounded-xl px-4 py-3 text-[14px] shadow-e3 animate-page-up"
          [class]="
            message.tone === 'error'
              ? 'bg-error text-white'
              : 'bg-[#322f35] text-white dark:bg-[#e6e1e5] dark:text-[#322f35]'
          "
          role="status"
        >
          <span class="min-w-0 flex-1">{{ message.text }}</span>
          <button
            type="button"
            class="grid size-8 flex-none place-items-center rounded-full opacity-80 hover:opacity-100"
            aria-label="Cerrar aviso"
            (click)="toasts.dismiss(message.id)"
          >
            <app-icon name="close" [size]="18" />
          </button>
        </div>
      }
    </div>
  `,
})
export class ToastHost {
  protected readonly toasts = inject(ToastService);
}
