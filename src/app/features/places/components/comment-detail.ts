import { ChangeDetectionStrategy, Component, input, output, signal } from '@angular/core';

import { Button } from '../../../shared/ui/button/button';
import { Icon } from '../../../shared/ui/icon/icon';

/**
 * Pantalla propia de comentario opcional, equivalente a `CommentDetailScreen`
 * de la app movil. Se abre desde la valoracion o desde el detalle del lugar.
 */
@Component({
  selector: 'app-comment-detail',
  imports: [Button, Icon],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="mx-auto w-full max-w-2xl px-4 pb-10 pt-safe lg:px-6 lg:py-8">
      <header class="flex items-center gap-2 py-2">
        <button
          type="button"
          class="grid size-11 flex-none place-items-center rounded-full text-icon hover:bg-surface-variant"
          aria-label="Volver a valorar"
          (click)="back.emit()"
        >
          <app-icon name="arrow_back" [size]="20" />
        </button>
        <h1 class="min-w-0 flex-1 truncate text-[20px] font-semibold text-ink">
          Comentario (opcional)
        </h1>
      </header>

      @if (placeName()) {
        <p class="truncate text-[13px] text-ink-3">{{ placeName() }}</p>
      }

      <p class="mt-3 text-[14px] leading-relaxed text-ink-2">
        Cuenta lo que ayude a otras personas, por ejemplo cómo es la entrada. Este paso es
        opcional.
      </p>

      <div class="mt-4 flex flex-col gap-3">
        @if (saved()) {
          <div class="flex items-center gap-2 rounded-2xl bg-surface-variant px-4 py-4">
            <app-icon name="check" [size]="18" class="text-success" />
            <p class="text-[13px] font-semibold text-ink">Comentario guardado</p>
          </div>
        }

        <label for="ap-comment-detail" class="text-[14px] font-semibold text-ink">
          Escribe tu comentario
        </label>
        <textarea
          id="ap-comment-detail"
          rows="5"
          [value]="comment()"
          placeholder="Ej.: la rampa lateral es más cómoda que la entrada principal"
          aria-describedby="ap-comment-help"
          class="min-h-36 w-full resize-y rounded-2xl border border-transparent bg-surface-variant px-4 py-3 text-[14px] leading-relaxed text-ink outline-none transition-shadow placeholder:text-ink-3 focus:border-primary/60"
          (input)="onInput($any($event.target).value)"
        ></textarea>
        <p id="ap-comment-help" class="text-[12px] text-ink-3">
          Puedes volver a valorar sin guardar si no quieres añadir nada.
        </p>

        @if (!saved()) {
          <app-button
            size="lg"
            [block]="true"
            [loading]="saving()"
            [disabled]="saving() || !comment().trim()"
            (click)="save.emit(comment().trim())"
          >
            Guardar comentario
          </app-button>
        }

        @if (error()) {
          <p class="rounded-xl bg-error/10 px-4 py-2.5 text-[13px] text-error" role="alert">
            {{ error() }}
          </p>
        }

        @if (!saved() && comment().trim()) {
          <p class="text-[12px] text-ink-3">
            Si vuelves a valorar sin guardar, se descartará lo escrito.
          </p>
        }

        <button
          type="button"
          class="min-h-14 w-full rounded-xl text-[14px] font-semibold text-primary hover:bg-surface-variant disabled:opacity-50"
          [disabled]="saving()"
          (click)="back.emit()"
        >
          Volver a valorar
        </button>
      </div>
    </div>
  `,
})
export class CommentDetail {
  readonly placeName = input('');
  readonly saved = input(false);
  readonly saving = input(false);
  readonly error = input<string | null>(null);
  readonly save = output<string>();
  readonly edited = output<void>();
  readonly back = output<void>();

  protected readonly comment = signal('');

  protected onInput(value: string): void {
    this.comment.set(value);
    this.edited.emit();
  }
}
