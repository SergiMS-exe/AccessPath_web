import { ChangeDetectionStrategy, Component, input, output, signal } from '@angular/core';

import { Button } from '../../../shared/ui/button/button';
import { Icon } from '../../../shared/ui/icon/icon';

/** Paso final opcional: comentario libre sobre el sitio. */
@Component({
  selector: 'app-comment-step',
  imports: [Button, Icon],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (saved()) {
      <div class="flex items-center gap-2 rounded-2xl bg-surface-variant px-4 py-4">
        <app-icon name="check" [size]="18" class="text-success" />
        <p class="text-[13px] text-ink-2">Comentario guardado</p>
      </div>
    } @else {
      <div class="flex flex-col gap-2">
        <label for="ap-comment" class="text-[15px] font-semibold text-ink">
          ¿Quieres contar algo más? (opcional)
        </label>
        <textarea
          id="ap-comment"
          rows="3"
          [value]="comment()"
          placeholder="Ej.: la rampa lateral es más cómoda que la entrada principal"
          class="min-h-24 w-full resize-y rounded-2xl border border-transparent bg-surface-variant px-4 py-3 text-[14px] leading-relaxed text-ink outline-none transition-shadow placeholder:text-ink-3 focus:border-primary/60"
          (input)="comment.set($any($event.target).value)"
        ></textarea>
        @if (comment().trim()) {
          <app-button
            icon="send"
            [loading]="saving()"
            [disabled]="saving()"
            (click)="save.emit(comment().trim())"
            >Guardar comentario</app-button
          >
        }
      </div>
    }
  `,
})
export class CommentStep {
  readonly saved = input(false);
  readonly saving = input(false);
  readonly save = output<string>();

  protected readonly comment = signal('');
}
