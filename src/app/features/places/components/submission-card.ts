import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';

import { dayMonth } from '../../../shared/domain/format';
import type { PlaceSubmission, SubmissionPhoto } from '../domain/accessibility.models';
import { photoAltText } from '../domain/photo-labels';
import { PhotoPlaceholder } from './photo-placeholder';
import { SubmissionActions } from './submission-actions';

/** Comentario de «qué cuenta la gente»: nombre y fecha, texto y fotos. */
@Component({
  selector: 'app-submission-card',
  imports: [PhotoPlaceholder, SubmissionActions],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <article class="pt-3.5">
      <header class="flex items-center justify-between gap-3">
        <p class="m-0 min-w-0 text-[17px] leading-snug">
          <strong class="font-semibold text-ink">{{ submission().authorName }}</strong>
          @if (dateText(); as date) {
            <span class="text-[16px] text-ink-2"> {{ date }}</span>
          }
        </p>
        @if (!submission().isMine) {
          <app-submission-actions
            [submissionId]="submission().id"
            [authorName]="submission().authorName"
            [hasComment]="!!submission().comment"
            [photoIds]="photoIds()"
            (changed)="changed.emit()"
          />
        }
      </header>

      @if (submission().comment) {
        <p class="mt-2.5 text-[17px] leading-relaxed text-ink">{{ submission().comment }}</p>
      }

      @if (submission().photos.length > 0) {
        <div class="mt-3 flex gap-2 overflow-x-auto pb-1">
          @for (photo of submission().photos; track photo.id) {
            <button
              type="button"
              class="size-[72px] flex-none overflow-hidden rounded-[10px]"
              [attr.aria-label]="'Abrir ' + altText(photo)"
              (click)="photoClick.emit(photo.url)"
            >
              <app-photo-placeholder [seed]="photo.thumbUrl || photo.url" [alt]="altText(photo)" />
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
  readonly changed = output<void>();

  protected photoIds(): readonly number[] {
    return this.submission().photos.map((photo) => photo.id);
  }

  protected dateText(): string {
    return dayMonth(this.submission().createdAt);
  }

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
