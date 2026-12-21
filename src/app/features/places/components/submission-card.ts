import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';

import { shortDate } from '../../../shared/domain/format';
import type { PlaceSubmission } from '../domain/accessibility.models';
import { PhotoPlaceholder } from './photo-placeholder';

/** Tarjeta de "qué cuenta la gente": autor, fecha, comentario y fotos. */
@Component({
  selector: 'app-submission-card',
  imports: [PhotoPlaceholder],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <article class="rounded-2xl bg-surface p-4 shadow-e1">
      <header class="flex items-center gap-3">
        <span
          class="grid size-10 flex-none place-items-center rounded-full bg-primary/15 text-[16px] font-semibold text-primary"
          aria-hidden="true"
        >
          {{ submission().authorName.slice(0, 1).toUpperCase() }}
        </span>
        <div class="min-w-0">
          <h3 class="truncate text-[15px] font-semibold text-ink">{{ submission().authorName }}</h3>
          @if (submission().createdAt) {
            <p class="text-[12px] text-ink-3">{{ shortDate(submission().createdAt) }}</p>
          }
        </div>
      </header>

      @if (submission().comment) {
        <p class="mt-3 text-[14px] leading-relaxed text-ink-2">{{ submission().comment }}</p>
      }

      @if (submission().photos.length > 0) {
        <div class="mt-3 flex gap-2 overflow-x-auto pb-1">
          @for (photo of submission().photos; track photo.id) {
            <button
              type="button"
              class="size-[72px] flex-none overflow-hidden rounded-xl"
              [attr.aria-label]="'Abrir foto de ' + submission().authorName"
              (click)="photoClick.emit(photo.url)"
            >
              <app-photo-placeholder [seed]="photo.url" />
            </button>
          }
        </div>
      }
    </article>
  `,
})
export class SubmissionCard {
  readonly submission = input.required<PlaceSubmission>();
  readonly photoClick = output<string>();
  protected readonly shortDate = shortDate;
}
