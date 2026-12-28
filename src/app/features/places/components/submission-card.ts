import { ChangeDetectionStrategy, Component, computed, input, output } from '@angular/core';

import { shortDate } from '../../../shared/domain/format';
import type { PlaceSubmission, SubmissionPhoto } from '../domain/accessibility.models';
import { answerSummaryText } from '../domain/answer-summary';
import { photoAltText } from '../domain/photo-labels';
import { PhotoPlaceholder } from './photo-placeholder';
import { SubmissionActions } from './submission-actions';

/** Tarjeta de "qué cuenta la gente": autor, fecha, respuestas, comentario y fotos. */
@Component({
  selector: 'app-submission-card',
  imports: [PhotoPlaceholder, SubmissionActions],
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

      @if (answersSummary()) {
        <p
          class="mt-3 rounded-xl bg-surface-variant px-3 py-2 text-[12px] leading-relaxed text-ink-2"
        >
          <span class="font-semibold text-ink">Resumen de respuestas:</span>
          {{ answersSummary() }}
        </p>
      }

      @if (submission().comment) {
        <p class="mt-3 text-[14px] leading-relaxed text-ink-2">{{ submission().comment }}</p>
      }

      @if (submission().photos.length > 0) {
        <div class="mt-3 flex gap-2 overflow-x-auto pb-1">
          @for (photo of submission().photos; track photo.id) {
            <button
              type="button"
              class="size-[72px] flex-none overflow-hidden rounded-xl"
              [attr.aria-label]="'Abrir ' + altText(photo)"
              (click)="photoClick.emit(photo.url)"
            >
              <app-photo-placeholder [seed]="photo.thumbUrl || photo.url" [alt]="altText(photo)" />
            </button>
          }
        </div>
      }

      @if (!submission().isMine) {
        <div class="mt-2 -mb-1">
          <app-submission-actions
            [submissionId]="submission().id"
            [hasComment]="!!submission().comment"
            [photoIds]="photoIds()"
            (changed)="changed.emit()"
          />
        </div>
      }
    </article>
  `,
})
export class SubmissionCard {
  readonly submission = input.required<PlaceSubmission>();
  readonly photoClick = output<string>();
  readonly changed = output<void>();

  protected readonly answersSummary = computed(() => {
    const answers = this.submission().answers ?? [];
    return answers.length > 0 ? answerSummaryText(answers) : '';
  });

  protected photoIds(): readonly number[] {
    return this.submission().photos.map((p) => p.id);
  }
  protected readonly shortDate = shortDate;

  /** Descripción del autor o texto genérico: «Foto de la entrada, de Marta». */
  protected altText(photo: SubmissionPhoto): string {
    return photoAltText(
      {
        description: photo.description,
        label: photo.suggestedSlot,
        authorName: this.submission().authorName,
      },
      this.submission().authorName,
    );
  }
}
