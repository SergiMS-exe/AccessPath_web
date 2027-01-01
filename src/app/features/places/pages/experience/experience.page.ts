import {
  ChangeDetectionStrategy,
  Component,
  afterNextRender,
  computed,
  inject,
  signal,
} from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';

import { MobileHeader } from '../../../../core/layout/mobile-header/mobile-header';
import { ReviewsStore } from '../../../reviews';
import { processPhoto } from '../../../../shared/domain/photo-processing';
import { Button } from '../../../../shared/ui/button/button';
import { Icon } from '../../../../shared/ui/icon/icon';
import { Modal } from '../../../../shared/ui/modal/modal';
import { ContributeStore } from '../../data-access/contribute.store';
import {
  ExperienceStore,
  MAX_COMMENT,
  MAX_PHOTO_DESCRIPTION,
  MAX_PHOTOS,
} from '../../data-access/experience.store';
import { PlaceDetailStore } from '../../data-access/place-detail.store';
import {
  ACCESSIBILITY_STATE_META,
  PHOTO_LABELS,
  type AccessibilityState,
  type PhotoLabel,
} from '../../domain/accessibility.models';
import { answerOutcomeLabel } from '../../domain/answer-summary';

type Confirm =
  | { readonly kind: 'comment' }
  | { readonly kind: 'existing'; readonly id: number }
  | { readonly kind: 'new'; readonly clientId: string }
  | null;

/** Preguntas que se ofrecen al empezar; se pueden pedir más. */
const INITIAL_QUESTIONS = 5;
const MORE_QUESTIONS = 3;

interface ProgressPattern {
  readonly d: string;
  readonly points: readonly (readonly [number, number])[];
}

const PROGRESS_PATTERNS: Record<number, ProgressPattern> = {
  5: {
    d: 'M22 58C48 58 70 32 98 32S150 58 180 58S232 32 262 32S310 20 338 20',
    points: [
      [22, 58],
      [98, 32],
      [180, 58],
      [262, 32],
      [338, 20],
    ],
  },
  4: {
    d: 'M22 58C60 58 80 32 120 32S190 58 230 58S300 28 338 20',
    points: [
      [22, 58],
      [120, 32],
      [230, 58],
      [338, 20],
    ],
  },
  3: {
    d: 'M22 58C70 58 120 32 180 32S290 20 338 20',
    points: [
      [22, 58],
      [180, 32],
      [338, 20],
    ],
  },
  2: {
    d: 'M22 58C100 58 260 30 338 30',
    points: [
      [22, 58],
      [338, 30],
    ],
  },
  1: {
    d: 'M180 42',
    points: [[180, 42]],
  },
};

/**
 * «Contar mi experiencia»: un solo flujo con preguntas, comentario, fotos y
 * resumen. Todo es opcional, pero no se puede publicar vacío. El comentario y
 * las fotos se guardan en un borrador local hasta pulsar «Publicar».
 */
@Component({
  selector: 'app-experience-page',
  imports: [Button, Icon, MobileHeader, Modal],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="min-h-[100dvh] bg-canvas lg:min-h-0">
      <app-mobile-header
        [title]="placeName()"
        [back]="true"
        backLabel="Salir sin publicar"
        [backAction]="exit"
      >
        <button
          type="button"
          class="min-h-12 rounded-[10px] bg-primary px-4 text-[16px] font-semibold text-on-primary disabled:opacity-50"
          [disabled]="exp.publishing()"
          (click)="primaryAction()"
        >
          @if (exp.publishing()) {
            Publicando…
          } @else if (exp.hasChanges()) {
            Publicar
          } @else {
            Terminar
          }
        </button>
        <p apSupporting class="m-0 text-[16px] text-ink-2">
          {{ actionLabel() }} · {{ publishHint() }}
        </p>
        <nav
          apHeaderRow
          aria-label="Secciones de la valoración"
          class="grid grid-cols-3 gap-2 px-3 pb-2"
        >
          <a
            href="#exp-q"
            class="flex min-h-12 flex-col items-center justify-center rounded-[10px] bg-surface px-2 py-1 text-[15px] font-semibold text-ink"
            (click)="goToSection('exp-q', $event)"
          >
            Preguntas
          </a>
          <a
            href="#exp-c"
            class="flex min-h-12 flex-col items-center justify-center rounded-[10px] bg-surface px-2 py-1 text-[15px] font-semibold text-ink"
            (click)="goToSection('exp-c', $event)"
          >
            <span>Comentario</span>
            <span class="text-[12px] font-normal text-ink-2">opcional</span>
          </a>
          <a
            href="#exp-p"
            class="flex min-h-12 flex-col items-center justify-center rounded-[10px] bg-surface px-2 py-1 text-[15px] font-semibold text-ink"
            (click)="goToSection('exp-p', $event)"
          >
            <span>Fotos</span>
            <span class="text-[12px] font-normal text-ink-2">
              {{ exp.photoCount() > 0 ? exp.photoCount() : 'opcional' }}
            </span>
          </a>
        </nav>
      </app-mobile-header>

      <nav
        aria-label="Secciones de la valoración"
        class="sticky top-0 z-20 hidden grid-cols-3 gap-2 border-b border-line bg-canvas px-4 py-2 lg:grid"
      >
        <a
          href="#exp-q"
          class="flex min-h-12 items-center justify-center rounded-[10px] bg-surface px-3 text-[16px] font-semibold text-ink"
          (click)="goToSection('exp-q', $event)"
        >
          Preguntas
        </a>
        <a
          href="#exp-c"
          class="flex min-h-12 items-center justify-center gap-1.5 rounded-[10px] bg-surface px-3 text-[16px] font-semibold text-ink"
          (click)="goToSection('exp-c', $event)"
        >
          Comentario <span class="text-[14px] font-normal text-ink-2">opcional</span>
        </a>
        <a
          href="#exp-p"
          class="flex min-h-12 items-center justify-center gap-1.5 rounded-[10px] bg-surface px-3 text-[16px] font-semibold text-ink"
          (click)="goToSection('exp-p', $event)"
        >
          Fotos
          <span class="text-[14px] font-normal text-ink-2">
            {{ exp.photoCount() > 0 ? exp.photoCount() : 'opcional' }}
          </span>
        </a>
      </nav>

      <div
        class="mx-auto flex w-full max-w-[744px] flex-col gap-7 px-4 pb-10 pt-[22px] lg:gap-8 lg:px-8 lg:py-12"
      >
        <header class="hidden lg:block">
          <div class="flex items-start justify-between gap-4">
            <div class="min-w-0">
              <a
                href="#"
                (click)="leave(); $event.preventDefault()"
                class="inline-flex min-h-11 items-center gap-2 text-[17px] text-primary underline underline-offset-4"
              >
                <app-icon name="arrow_back" [size]="20" />
                Salir sin publicar
              </a>
              <p class="m-0 mt-2 text-[15px] text-ink-2">
                {{ actionLabel() }} · {{ publishHint() }}
              </p>
              <h1
                class="m-0 mt-1 text-balance text-[34px] font-semibold leading-[1.12] tracking-[-0.03em] text-ink"
              >
                {{ placeName() }}
              </h1>
            </div>
            <button
              type="button"
              class="mt-1 min-h-12 flex-none rounded-[10px] bg-primary px-5 text-[16px] font-semibold text-on-primary disabled:opacity-50"
              [disabled]="exp.publishing()"
              (click)="primaryAction()"
            >
              @if (exp.publishing()) {
                Publicando…
              } @else if (exp.hasChanges()) {
                Publicar
              } @else {
                Terminar
              }
            </button>
          </div>
        </header>

        @if (store.demoMode()) {
          <p class="m-0 text-[15px] text-ink-2">Modo demo: las respuestas no se envían.</p>
        }

        @if (exp.error(); as err) {
          <p
            id="exp-error"
            tabindex="-1"
            class="scroll-mt-40 rounded-xl bg-error/10 px-4 py-2.5 text-[15px] text-error outline-none"
            role="alert"
          >
            {{ err }}
          </p>
        }

        <!-- 1. Preguntas -->
        <section
          id="exp-q"
          class="scroll-mt-[136px] outline-none lg:scroll-mt-24"
          aria-label="Preguntas"
          tabindex="-1"
        >
          <p class="sr-only" role="status" aria-live="polite">
            {{ store.answeredCount() }} respuestas guardadas
          </p>

          @if (store.loading()) {
            <p class="text-[15px] text-ink-3">Cargando preguntas…</p>
          } @else if (questionActive()) {
            <div class="flex flex-col gap-3.5">
              <svg
                aria-hidden="true"
                viewBox="0 0 360 78"
                fill="none"
                stroke-linecap="round"
                class="block h-auto w-full max-w-[440px]"
              >
                <path [attr.d]="progressPattern().d" stroke="var(--ap-line)" stroke-width="7" />
                <path
                  [attr.d]="progressPattern().d"
                  pathLength="1"
                  stroke="var(--ap-primary)"
                  stroke-width="7"
                  [attr.stroke-dasharray]="progressFraction() + ' 1'"
                  stroke-linecap="butt"
                />
                @for (point of progressPattern().points; track $index) {
                  @if (isCurrentStop($index)) {
                    <circle
                      [attr.cx]="point[0]"
                      [attr.cy]="point[1]"
                      r="11"
                      fill="var(--ap-surface)"
                      stroke="var(--ap-primary)"
                      stroke-width="4"
                    />
                  } @else if (isDoneStop($index)) {
                    <circle
                      [attr.cx]="point[0]"
                      [attr.cy]="point[1]"
                      r="11"
                      fill="var(--ap-primary)"
                      stroke="var(--ap-primary)"
                      stroke-width="4"
                    />
                  } @else {
                    <circle
                      [attr.cx]="point[0]"
                      [attr.cy]="point[1]"
                      r="8"
                      fill="var(--ap-surface)"
                      stroke="var(--ap-line-strong)"
                      stroke-width="4"
                    />
                  }
                }
              </svg>
              <p class="m-0 text-[17px] text-ink-2" aria-live="polite">
                Pregunta {{ currentQuestionNumber() }} de {{ progressTotal() }}
              </p>
            </div>

            @if (store.question()?.criterion; as criterion) {
              <fieldset class="mt-1">
                <legend
                  class="mb-3 p-0 text-balance text-[25px] font-semibold leading-[1.2] tracking-[-0.02em] text-ink lg:text-[30px]"
                >
                  {{ criterion.prompt }}
                </legend>
                <ul class="overflow-hidden rounded-xl border border-line-strong bg-surface">
                  @for (option of store.question()?.options ?? []; track option.id) {
                    <li class="border-t border-line first:border-t-0">
                      <button
                        type="button"
                        class="flex min-h-[60px] w-full items-center px-5 py-2 text-left text-[18px] leading-snug transition-colors disabled:opacity-60"
                        [class]="
                          option.isUnsure
                            ? 'bg-surface text-ink-2 hover:bg-surface-variant'
                            : 'bg-surface text-ink hover:bg-surface-variant'
                        "
                        [disabled]="store.saving()"
                        (click)="store.answer(option)"
                      >
                        {{ option.label }}
                      </button>
                    </li>
                  }
                </ul>
              </fieldset>
            }

            @if (store.lastResult()) {
              <button
                type="button"
                class="inline-flex min-h-11 items-center gap-2 self-start text-[17px] font-medium text-primary disabled:opacity-50"
                [disabled]="store.saving()"
                (click)="store.undo()"
              >
                <app-icon name="undo" [size]="20" />
                Cambiar la respuesta anterior
              </button>
            }
          } @else if (finished()) {
            <div class="flex flex-col gap-3.5">
              <svg
                aria-hidden="true"
                viewBox="0 0 360 78"
                fill="none"
                stroke-linecap="round"
                class="block h-auto w-full max-w-[440px]"
              >
                <path [attr.d]="progressPattern().d" stroke="var(--ap-line)" stroke-width="7" />
                <path
                  [attr.d]="progressPattern().d"
                  pathLength="1"
                  stroke="var(--ap-primary)"
                  stroke-width="7"
                  stroke-dasharray="1 1"
                  stroke-linecap="butt"
                />
                @for (point of progressPattern().points; track $index) {
                  <circle
                    [attr.cx]="point[0]"
                    [attr.cy]="point[1]"
                    r="11"
                    fill="var(--ap-primary)"
                    stroke="var(--ap-primary)"
                    stroke-width="4"
                  />
                }
              </svg>
              <h2
                class="m-0 text-balance text-[25px] font-semibold leading-[1.2] tracking-[-0.02em] text-ink lg:text-[30px]"
              >
                Has contestado {{ store.definedCount() }} preguntas. Gracias.
              </h2>
              @if (hasMoreQuestions()) {
                <div>
                  <app-button variant="outlined" (click)="moreQuestions()"
                    >Responder 3 más</app-button
                  >
                </div>
              }
              @if (store.lastResult()) {
                <button
                  type="button"
                  class="inline-flex min-h-11 items-center gap-2 self-start text-[17px] font-medium text-primary disabled:opacity-50"
                  [disabled]="store.saving()"
                  (click)="store.undo()"
                >
                  <app-icon name="undo" [size]="20" />
                  Cambiar la respuesta anterior
                </button>
              }
            </div>
          } @else {
            <p class="m-0 text-[17px] text-ink-2">No hay más preguntas pendientes en este sitio.</p>
          }
        </section>

        <!-- 2. Comentario -->
        <section
          id="exp-c"
          class="scroll-mt-[136px] outline-none lg:scroll-mt-24"
          aria-labelledby="exp-c-title"
          tabindex="-1"
        >
          <label
            for="exp-comment"
            id="exp-c-title"
            class="block text-[20px] font-semibold text-ink"
          >
            Comentario <span class="font-normal text-ink-2">(opcional)</span>
          </label>
          <textarea
            id="exp-comment"
            rows="4"
            placeholder="Ejemplo: el ascensor está al fondo, detrás de la taquilla"
            class="mt-2 min-h-32 w-full rounded-[10px] border border-line-strong bg-surface px-4 py-3.5 text-[17px] leading-relaxed text-ink outline-none placeholder:text-ink-3 focus-visible:ring-2 focus-visible:ring-primary"
            [attr.maxlength]="maxComment"
            [value]="exp.commentText()"
            (input)="exp.setComment($any($event.target).value)"
          ></textarea>
          <div class="mt-1 flex items-center justify-between gap-3">
            @if (exp.commentText()) {
              <span class="text-[15px] text-ink-2"
                >{{ exp.commentText().length }} de {{ maxComment }}</span
              >
            }
            @if (exp.mine()?.comment && !exp.commentChanged()) {
              <button
                type="button"
                class="min-h-11 rounded-xl px-3 text-[15px] font-medium text-error hover:bg-error/8"
                (click)="confirm.set({ kind: 'comment' })"
              >
                Borrar comentario
              </button>
            }
          </div>
          @if (exp.commentChanged() && exp.commentText() === '' && exp.mine()?.comment) {
            <p class="text-[15px] text-ink-2" role="status">
              Se borrará tu comentario al publicar.
            </p>
          }
        </section>

        <!-- 3. Fotos -->
        <section
          id="exp-p"
          class="scroll-mt-[136px] outline-none lg:scroll-mt-24"
          aria-labelledby="exp-p-title"
          tabindex="-1"
        >
          <h2 id="exp-p-title" class="m-0 text-[20px] font-semibold text-ink">
            Fotos <span class="font-normal text-ink-2">(opcional)</span>
            @if (exp.photoCount() > 0) {
              <span class="font-normal text-ink-2">
                · {{ exp.photoCount() }} de {{ maxPhotos }}</span
              >
            }
          </h2>
          <p class="mt-2.5 max-w-[36em] text-[17px] leading-relaxed text-ink-2" role="note">
            Evita que salgan caras o matrículas: las fotos son públicas.
          </p>

          <ul class="mt-3 flex flex-col gap-3">
            @for (photo of exp.keptPhotos(); track photo.id) {
              <li class="rounded-[14px] border border-line bg-surface p-3">
                <img
                  [src]="photo.thumbUrl || photo.url"
                  [alt]="altFor(photo.description, photo.suggestedSlot)"
                  loading="lazy"
                  class="h-40 w-full rounded-xl bg-surface-variant object-contain"
                />
                <div class="mt-2 grid gap-2 sm:grid-cols-2">
                  <label class="text-[15px] text-ink-2">
                    Etiqueta
                    <select
                      class="mt-1 min-h-11 w-full rounded-xl border border-line bg-surface px-2 text-[15px] text-ink"
                      [value]="labelOf(photo.id, photo.suggestedSlot)"
                      (change)="
                        exp.editExistingPhoto(photo.id, { label: $any($event.target).value })
                      "
                    >
                      <option value="">Sin etiqueta</option>
                      @for (l of labels; track l.value) {
                        <option [value]="l.value">{{ l.text }}</option>
                      }
                    </select>
                  </label>
                  <label class="text-[15px] text-ink-2">
                    Descripción (texto alternativo)
                    <input
                      type="text"
                      class="mt-1 min-h-11 w-full rounded-xl border border-line bg-surface px-3 text-[15px] text-ink"
                      [attr.maxlength]="maxDescription"
                      [value]="descOf(photo.id, photo.description)"
                      (input)="
                        exp.editExistingPhoto(photo.id, { description: $any($event.target).value })
                      "
                    />
                  </label>
                </div>
                <button
                  type="button"
                  class="mt-2 min-h-11 rounded-xl px-3 text-[15px] font-medium text-error hover:bg-error/8"
                  (click)="confirm.set({ kind: 'existing', id: photo.id })"
                >
                  Borrar foto
                </button>
              </li>
            }
            @for (photo of exp.newPhotos(); track photo.clientId) {
              <li class="rounded-[14px] border border-line bg-surface p-3">
                <img
                  [src]="photo.previewUrl"
                  [alt]="altFor(photo.description, photo.label || null)"
                  class="h-40 w-full rounded-xl bg-surface-variant object-contain"
                />
                <p class="mt-1 text-[15px] text-ink-3">Nueva · se publicará al pulsar «Publicar»</p>
                <div class="mt-2 grid gap-2 sm:grid-cols-2">
                  <label class="text-[15px] text-ink-2">
                    Etiqueta
                    <select
                      class="mt-1 min-h-11 w-full rounded-xl border border-line bg-surface px-2 text-[15px] text-ink"
                      [value]="photo.label"
                      (change)="
                        exp.updateNewPhoto(photo.clientId, { label: $any($event.target).value })
                      "
                    >
                      <option value="">Sin etiqueta</option>
                      @for (l of labels; track l.value) {
                        <option [value]="l.value">{{ l.text }}</option>
                      }
                    </select>
                  </label>
                  <label class="text-[15px] text-ink-2">
                    Descripción (texto alternativo)
                    <input
                      type="text"
                      class="mt-1 min-h-11 w-full rounded-xl border border-line bg-surface px-3 text-[15px] text-ink"
                      [attr.maxlength]="maxDescription"
                      [value]="photo.description"
                      (input)="
                        exp.updateNewPhoto(photo.clientId, {
                          description: $any($event.target).value,
                        })
                      "
                    />
                  </label>
                </div>
                <button
                  type="button"
                  class="mt-2 min-h-11 rounded-xl px-3 text-[15px] font-medium text-error hover:bg-error/8"
                  (click)="confirm.set({ kind: 'new', clientId: photo.clientId })"
                >
                  Quitar foto
                </button>
              </li>
            }
          </ul>

          <div class="mt-3">
            <input
              #fileInput
              type="file"
              accept="image/*"
              class="sr-only"
              aria-label="Elegir una foto"
              (change)="onFile($event)"
            />
            <app-button
              variant="outlined"
              icon="photo_camera"
              [disabled]="!exp.canAddPhoto() || processing()"
              (click)="fileInput.click()"
            >
              {{ exp.canAddPhoto() ? 'Añadir fotos' : 'Máximo de fotos alcanzado' }}
            </app-button>
            @if (photoError()) {
              <p class="mt-2 text-[15px] text-error" role="alert">{{ photoError() }}</p>
            }
          </div>
          @if (exp.deletedIds().length > 0) {
            <p class="m-0 mt-2 text-[16px] text-ink-2" role="status">
              {{
                exp.deletedIds().length === 1
                  ? 'Se borrará 1 foto al publicar.'
                  : 'Se borrarán ' + exp.deletedIds().length + ' fotos al publicar.'
              }}
            </p>
          }
        </section>

        <!-- 4. Respuestas ya guardadas (solo al editar) -->
        @if (savedAnswers().length > 0) {
          <section aria-labelledby="exp-s-title">
            <h2 id="exp-s-title" class="m-0 text-[20px] font-semibold text-ink">
              Tus respuestas guardadas
            </h2>
            <dl class="m-0 mt-1">
              @for (answer of savedAnswers(); track answer.contributionId) {
                <div
                  class="flex items-baseline justify-between gap-4 border-t border-line py-2.5 text-[16px] first:border-t-0"
                >
                  <dt class="min-w-0 leading-snug text-ink-2">{{ answer.prompt }}</dt>
                  <dd class="m-0 flex flex-none items-center gap-2 text-ink">
                    <span
                      class="size-3 flex-none rounded-full"
                      [class]="outcomeDot(answer.outcome)"
                      aria-hidden="true"
                    ></span>
                    {{ answer.label }}
                    <span class="sr-only">({{ answerOutcome(answer.outcome) }})</span>
                  </dd>
                </div>
              }
            </dl>
          </section>
        }
      </div>

      <app-modal [open]="confirm() !== null" title="¿Seguro?" (dismiss)="confirm.set(null)">
        <p class="text-[15px] text-ink-2">{{ confirmText() }}</p>
        <div class="mt-4 grid grid-cols-2 gap-2">
          <app-button variant="outlined" (click)="confirm.set(null)">Cancelar</app-button>
          <app-button variant="danger" (click)="doConfirm()">Borrar</app-button>
        </div>
      </app-modal>
    </div>
  `,
})
export class ExperiencePage {
  protected readonly store = inject(ContributeStore);
  protected readonly exp = inject(ExperienceStore);
  private readonly detailStore = inject(PlaceDetailStore);
  private readonly reviews = inject(ReviewsStore);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);

  protected readonly placeId = this.route.snapshot.paramMap.get('id') ?? '';
  protected readonly labels = PHOTO_LABELS;
  protected readonly maxComment = MAX_COMMENT;
  protected readonly maxPhotos = MAX_PHOTOS;
  protected readonly maxDescription = MAX_PHOTO_DESCRIPTION;

  protected readonly shown = signal(INITIAL_QUESTIONS);
  protected readonly confirm = signal<Confirm>(null);
  protected readonly processing = signal(false);
  protected readonly photoError = signal<string | null>(null);

  protected readonly placeName = computed(() => this.detailStore.detail()?.name ?? 'este sitio');
  protected readonly actionLabel = computed(() =>
    this.editing() ? 'Edita tu experiencia' : 'Cuenta cómo es',
  );
  protected readonly publishHint = computed(() =>
    this.canPublish() || this.exp.publishing() || this.exp.hasChanges()
      ? 'todo es opcional'
      : 'tus respuestas ya están guardadas',
  );
  protected readonly exit = (): void => this.leave();
  protected readonly answerOutcome = answerOutcomeLabel;
  protected readonly savedAnswers = computed(() => {
    const mine = this.exp.mine();
    if (!mine) {
      return [];
    }
    const promptsById = new Map<number, string>();
    const promptsByKey = new Map<string, string>();
    for (const dimension of this.detailStore.detail()?.accessibility.dimensions ?? []) {
      for (const criterion of dimension.criteria) {
        promptsById.set(criterion.criterionId, criterion.prompt);
        promptsByKey.set(criterion.key, criterion.prompt);
      }
    }
    return mine.answers.map((answer) => ({
      ...answer,
      prompt:
        promptsById.get(answer.criterionId) ??
        promptsByKey.get(answer.criterionKey) ??
        answer.criterionKey,
    }));
  });
  protected readonly editing = computed(() => this.detailStore.hasMine());
  protected readonly canPublish = computed(() => this.exp.hasChanges() && !this.exp.publishing());
  protected readonly confirmText = computed(() => {
    const c = this.confirm();
    if (c?.kind === 'comment') {
      return 'Se borrará tu comentario cuando publiques. ¿Quieres continuar?';
    }
    return 'Se borrará la foto cuando publiques. ¿Quieres continuar?';
  });

  protected readonly questionActive = computed(
    () =>
      !this.store.loading() &&
      !!this.store.question()?.criterion &&
      this.store.answeredCount() < this.shown(),
  );
  protected readonly finished = computed(
    () =>
      !this.store.loading() &&
      this.store.answeredCount() > 0 &&
      (this.store.answeredCount() >= this.shown() || !this.store.question()?.criterion),
  );
  protected readonly hasMoreQuestions = computed(() => !!this.store.question()?.criterion);

  /** Inicio del lote actual: 0 para las 5 primeras; luego lotes de 3. */
  private readonly batchStart = computed(() => {
    const shown = this.shown();
    if (shown <= INITIAL_QUESTIONS) {
      return 0;
    }
    const batch = Math.ceil((shown - INITIAL_QUESTIONS) / MORE_QUESTIONS);
    return INITIAL_QUESTIONS + (batch - 1) * MORE_QUESTIONS;
  });

  private readonly answeredInBatch = computed(() =>
    Math.max(
      0,
      Math.min(this.shown() - this.batchStart(), this.store.answeredCount() - this.batchStart()),
    ),
  );

  /** Si el servidor se queda sin preguntas, el camino no promete más de las contestadas. */
  protected readonly progressTotal = computed(() => {
    const total = this.shown() - this.batchStart();
    if (!this.store.question()?.criterion && this.store.answeredCount() > 0) {
      return Math.max(1, this.answeredInBatch());
    }
    return total;
  });

  protected readonly currentQuestionNumber = computed(() => {
    const number = this.store.answeredCount() - this.batchStart() + 1;
    return Math.min(Math.max(1, number), this.progressTotal());
  });

  protected readonly progressPattern = computed<ProgressPattern>(
    () => PROGRESS_PATTERNS[this.progressTotal()] ?? PROGRESS_PATTERNS[3],
  );

  protected readonly progressFraction = computed(() => {
    const total = this.progressTotal();
    if (total <= 1) {
      return this.questionActive() ? 0 : 1;
    }
    if (this.questionActive()) {
      return (this.currentQuestionNumber() - 1) / (total - 1);
    }
    return 1;
  });

  constructor() {
    this.store.reset();
    this.store.setPlace(this.placeId);
    void this.store.load(this.placeId);
    void this.init();
    afterNextRender(() => {
      if (typeof document === 'undefined') {
        return;
      }
      const section = this.route.snapshot.queryParamMap.get('seccion')?.toLowerCase() ?? '';
      const targetId =
        section === 'comentario' || section === 'comment'
          ? 'exp-c'
          : section === 'foto' || section === 'fotos' || section === 'photo'
            ? 'exp-p'
            : section === 'preguntas' || section === 'question'
              ? 'exp-q'
              : null;
      if (!targetId) {
        return;
      }
      const target = document.getElementById(targetId);
      target?.scrollIntoView({ block: 'start' });
      target?.focus({ preventScroll: true });
    });
  }

  private async init(): Promise<void> {
    // La ficha trae my_submission del servidor: se recarga para editar lo vigente.
    await this.detailStore.load(this.placeId);
    this.exp.open(this.placeId, this.detailStore.mySubmission());
  }

  protected isCurrentStop(index: number): boolean {
    return this.questionActive() && index === this.currentQuestionNumber() - 1;
  }

  protected isDoneStop(index: number): boolean {
    if (!this.questionActive()) {
      return true;
    }
    return index < this.currentQuestionNumber() - 1;
  }

  protected outcomeDot(outcome: Parameters<typeof answerOutcomeLabel>[0]): string {
    return ACCESSIBILITY_STATE_META[this.outcomeState(outcome)].dotClass;
  }

  private outcomeState(outcome: Parameters<typeof answerOutcomeLabel>[0]): AccessibilityState {
    if (outcome === 'favorable') {
      return 'green';
    }
    if (outcome === 'parcial') {
      return 'yellow';
    }
    if (outcome === 'desfavorable') {
      return 'red';
    }
    return 'no_data';
  }

  protected moreQuestions(): void {
    this.shown.update((n) => n + MORE_QUESTIONS);
  }

  protected labelOf(id: number, original: string | null): string {
    return this.exp.edits()[id]?.label ?? original ?? '';
  }

  protected descOf(id: number, original: string | null): string {
    return this.exp.edits()[id]?.description ?? original ?? '';
  }

  /** Texto alternativo: la descripción o uno genérico («Foto de la entrada»). */
  protected altFor(description: string | null, label: string | null): string {
    if (description?.trim()) {
      return description.trim();
    }
    const names: Record<string, string> = {
      entrada: 'de la entrada',
      aseo: 'del aseo',
      rampa: 'de la rampa',
      ascensor: 'del ascensor',
      interior: 'del interior',
    };
    return `Foto ${(label && names[label]) || 'del lugar'}`;
  }

  protected async onFile(event: Event): Promise<void> {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    input.value = '';
    if (!file) {
      return;
    }
    this.photoError.set(null);
    this.processing.set(true);
    try {
      const photo = await processPhoto(file);
      if (!this.exp.addPhoto({ base64: photo.base64, previewUrl: photo.previewUrl })) {
        this.photoError.set('Ya hay 6 fotos en esta valoración.');
      }
    } catch (error) {
      this.photoError.set(error instanceof Error ? error.message : 'No se pudo leer la imagen.');
    } finally {
      this.processing.set(false);
    }
  }

  protected doConfirm(): void {
    const c = this.confirm();
    if (c?.kind === 'comment') {
      this.exp.clearComment();
    } else if (c?.kind === 'existing') {
      this.exp.deleteExistingPhoto(c.id);
    } else if (c?.kind === 'new') {
      this.exp.removeNewPhoto(c.clientId);
    }
    this.confirm.set(null);
  }

  protected goToSection(id: string, event: Event): void {
    event.preventDefault();
    if (typeof document === 'undefined') {
      return;
    }
    const target = document.getElementById(id);
    target?.scrollIntoView({ block: 'start' });
    target?.focus({ preventScroll: true });
  }

  protected primaryAction(): void {
    if (this.exp.hasChanges()) {
      void this.publish();
    } else {
      this.leave();
    }
  }

  protected async publish(): Promise<void> {
    if (await this.exp.publish()) {
      this.record();
      await this.router.navigate(['/lugares', this.placeId]);
      return;
    }
    if (typeof document !== 'undefined') {
      const error = document.getElementById('exp-error');
      error?.scrollIntoView({ block: 'center' });
      error?.focus({ preventScroll: true });
    }
  }

  protected leave(): void {
    // El borrador se conserva: al volver se restaura.
    if (this.store.answeredCount() > 0) {
      this.record();
    }
    void this.router.navigate(['/lugares', this.placeId]);
  }

  private record(): void {
    const detail = this.detailStore.detail();
    if (detail) {
      this.reviews.record({ id: String(detail.id), name: detail.name, address: detail.address });
    }
  }
}

export type { PhotoLabel };
