import {
  ChangeDetectionStrategy,
  Component,
  afterNextRender,
  computed,
  inject,
  signal,
} from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';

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
import { AccessibilityChip } from '../../components/accessibility-chip';

type Confirm =
  | { readonly kind: 'comment' }
  | { readonly kind: 'existing'; readonly id: number }
  | { readonly kind: 'new'; readonly clientId: string }
  | null;

/** Preguntas que se ofrecen al empezar; se pueden pedir más. */
const INITIAL_QUESTIONS = 5;
const MORE_QUESTIONS = 3;

/**
 * «Contar mi experiencia»: un solo flujo con preguntas, comentario, fotos y
 * resumen. Todo es opcional, pero no se puede publicar vacío. El comentario y
 * las fotos se guardan en un borrador local hasta pulsar «Publicar».
 */
@Component({
  selector: 'app-experience-page',
  imports: [Button, Icon, Modal, AccessibilityChip],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="min-h-[100dvh] bg-canvas lg:min-h-0">
      <div class="mx-auto w-full max-w-2xl px-4 pb-24 pt-safe lg:px-6 lg:py-8">
        <header class="flex items-center gap-3 py-2">
          <div class="min-w-0 flex-1">
            <h1 class="truncate text-[20px] font-semibold text-ink">
              {{ editing() ? 'Editar mi experiencia' : 'Contar mi experiencia' }}
            </h1>
            <p class="truncate text-[13px] text-ink-3">{{ placeName() }}</p>
          </div>
          <button
            type="button"
            class="grid size-11 flex-none place-items-center rounded-full text-icon hover:bg-surface-variant"
            aria-label="Salir sin publicar"
            (click)="leave()"
          >
            <app-icon name="close" [size]="20" />
          </button>
        </header>

        @if (store.demoMode()) {
          <p
            class="mb-3 inline-flex rounded-full bg-warning/15 px-3 py-1 text-[11px] font-semibold text-warning"
          >
            Modo demo · respuestas no enviadas
          </p>
        }

        <p class="pb-4 text-[13px] text-ink-2">
          Todo es opcional: responde, escribe o sube fotos solo de lo que quieras contar.
        </p>

        @if (exp.error(); as err) {
          <p class="mb-3 rounded-xl bg-error/10 px-4 py-2.5 text-[13px] text-error" role="alert">
            {{ err }}
          </p>
        }

        <!-- 1. Preguntas -->
        <section
          id="exp-q"
          class="mb-6 scroll-mt-20 outline-none"
          aria-labelledby="exp-q-title"
          tabindex="-1"
        >
          <h2 id="exp-q-title" class="text-[16px] font-semibold text-ink">1. Preguntas rápidas</h2>
          <p class="sr-only" role="status" aria-live="polite">
            {{ store.answeredCount() }} respuestas guardadas
          </p>
          @if (store.lastResult(); as result) {
            <div
              class="mt-2 flex items-center justify-between gap-3 rounded-2xl bg-surface p-3 shadow-e1"
            >
              <div class="min-w-0">
                <p class="truncate text-[12px] text-ink-2">{{ result.dimension.name }}</p>
                <app-accessibility-chip [state]="result.dimension.state" />
              </div>
              <button
                type="button"
                class="inline-flex min-h-11 flex-none items-center gap-1.5 rounded-xl px-3 text-[13px] font-semibold text-primary hover:bg-surface-variant disabled:opacity-50"
                [disabled]="store.saving()"
                (click)="store.undo()"
              >
                <app-icon name="undo" [size]="18" /> Deshacer
              </button>
            </div>
          }
          @if (store.loading()) {
            <p class="mt-3 text-[13px] text-ink-3">Cargando preguntas…</p>
          } @else if (store.question()?.criterion && store.answeredCount() < shown()) {
            @if (store.question()?.criterion; as criterion) {
              <fieldset class="mt-3">
                <legend class="py-2 text-[22px] font-semibold leading-tight text-ink">
                  {{ criterion.prompt }}
                </legend>
                <div class="mt-2 flex flex-col gap-3">
                  @for (option of store.question()?.options ?? []; track option.id) {
                    <button
                      type="button"
                      class="min-h-14 w-full rounded-2xl px-5 text-left text-[15px] font-medium disabled:opacity-60"
                      [class]="
                        option.isUnsure
                          ? 'bg-surface-variant text-ink-2'
                          : 'bg-surface text-ink hover:bg-surface-variant'
                      "
                      [disabled]="store.saving()"
                      (click)="store.answer(option)"
                    >
                      {{ option.label }}
                    </button>
                  }
                </div>
              </fieldset>
            }
          } @else if (store.question()?.criterion) {
            <div class="mt-3">
              <app-button variant="outlined" (click)="moreQuestions()"
                >Seguir respondiendo preguntas</app-button
              >
            </div>
          } @else {
            <p class="mt-3 rounded-2xl bg-surface-variant px-4 py-3 text-[13px] text-ink-2">
              No hay más preguntas pendientes en este sitio.
            </p>
          }
        </section>

        <!-- 2. Comentario -->
        <section
          id="exp-c"
          class="mb-6 scroll-mt-20 outline-none"
          aria-labelledby="exp-c-title"
          tabindex="-1"
        >
          <h2 id="exp-c-title" class="text-[16px] font-semibold text-ink">2. Comentario</h2>
          <label for="exp-comment" class="mt-2 block text-[13px] text-ink-2">
            Cuéntalo con tus palabras (opcional)
          </label>
          <textarea
            id="exp-comment"
            class="mt-1 min-h-32 w-full rounded-2xl border border-line bg-surface p-3 text-[15px] text-ink outline-none focus-visible:ring-2 focus-visible:ring-primary"
            [attr.maxlength]="maxComment"
            [value]="exp.commentText()"
            (input)="exp.setComment($any($event.target).value)"
          ></textarea>
          <div class="mt-1 flex items-center justify-between gap-3">
            <span class="text-[12px] text-ink-3"
              >{{ exp.commentText().length }}/{{ maxComment }}</span
            >
            @if (exp.mine()?.comment && !exp.commentChanged()) {
              <button
                type="button"
                class="min-h-11 rounded-xl px-3 text-[13px] font-medium text-error hover:bg-error/8"
                (click)="confirm.set({ kind: 'comment' })"
              >
                Borrar comentario
              </button>
            }
          </div>
          @if (exp.commentChanged() && exp.commentText() === '' && exp.mine()?.comment) {
            <p class="text-[12px] text-ink-2" role="status">
              Se borrará tu comentario al publicar.
            </p>
          }
        </section>

        <!-- 3. Fotos -->
        <section
          id="exp-p"
          class="mb-6 scroll-mt-20 outline-none"
          aria-labelledby="exp-p-title"
          tabindex="-1"
        >
          <h2 id="exp-p-title" class="text-[16px] font-semibold text-ink">
            3. Fotos ({{ exp.photoCount() }}/{{ maxPhotos }})
          </h2>
          <p
            class="mt-1 rounded-xl bg-warning/10 px-3 py-2 text-[12px] leading-relaxed text-ink"
            role="note"
          >
            <strong>Antes de subirla:</strong> evita que salgan caras, matrículas u otros datos
            personales. Eliminamos la ubicación y los metadatos de la imagen, pero no lo que se ve
            en ella. Las fotos son públicas y se publican junto a tu comentario.
          </p>

          <ul class="mt-3 flex flex-col gap-3">
            @for (photo of exp.keptPhotos(); track photo.id) {
              <li class="rounded-2xl bg-surface p-3 shadow-e1">
                <img
                  [src]="photo.thumbUrl || photo.url"
                  [alt]="altFor(photo.description, photo.suggestedSlot)"
                  loading="lazy"
                  class="h-40 w-full rounded-xl bg-surface-variant object-contain"
                />
                <div class="mt-2 grid gap-2 sm:grid-cols-2">
                  <label class="text-[12px] text-ink-2">
                    Etiqueta
                    <select
                      class="mt-1 min-h-11 w-full rounded-xl border border-line bg-surface px-2 text-[14px] text-ink"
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
                  <label class="text-[12px] text-ink-2">
                    Descripción (texto alternativo)
                    <input
                      type="text"
                      class="mt-1 min-h-11 w-full rounded-xl border border-line bg-surface px-3 text-[14px] text-ink"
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
                  class="mt-2 min-h-11 rounded-xl px-3 text-[13px] font-medium text-error hover:bg-error/8"
                  (click)="confirm.set({ kind: 'existing', id: photo.id })"
                >
                  Borrar foto
                </button>
              </li>
            }
            @for (photo of exp.newPhotos(); track photo.clientId) {
              <li class="rounded-2xl bg-surface p-3 shadow-e1">
                <img
                  [src]="photo.previewUrl"
                  [alt]="altFor(photo.description, photo.label || null)"
                  class="h-40 w-full rounded-xl bg-surface-variant object-contain"
                />
                <p class="mt-1 text-[12px] text-ink-3">Nueva · se publicará al pulsar «Publicar»</p>
                <div class="mt-2 grid gap-2 sm:grid-cols-2">
                  <label class="text-[12px] text-ink-2">
                    Etiqueta
                    <select
                      class="mt-1 min-h-11 w-full rounded-xl border border-line bg-surface px-2 text-[14px] text-ink"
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
                  <label class="text-[12px] text-ink-2">
                    Descripción (texto alternativo)
                    <input
                      type="text"
                      class="mt-1 min-h-11 w-full rounded-xl border border-line bg-surface px-3 text-[14px] text-ink"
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
                  class="mt-2 min-h-11 rounded-xl px-3 text-[13px] font-medium text-error hover:bg-error/8"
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
              {{ exp.canAddPhoto() ? 'Añadir foto' : 'Máximo de fotos alcanzado' }}
            </app-button>
            @if (photoError()) {
              <p class="mt-2 text-[13px] text-error" role="alert">{{ photoError() }}</p>
            }
          </div>
        </section>

        <!-- 4. Resumen y publicar -->
        <section
          id="exp-s"
          class="scroll-mt-20 rounded-2xl bg-surface p-4 shadow-e1 outline-none"
          aria-labelledby="exp-s-title"
          tabindex="-1"
        >
          <h2 id="exp-s-title" class="text-[16px] font-semibold text-ink">4. Resumen</h2>
          @if (savedAnswers().length > 0) {
            <div class="mt-2">
              <p class="text-[12px] font-semibold text-ink-2">Tus respuestas guardadas</p>
              <ul class="mt-1.5 flex flex-col gap-1.5" aria-label="Resumen de respuestas">
                @for (answer of savedAnswers(); track answer.contributionId) {
                  <li
                    class="flex items-start justify-between gap-3 rounded-xl bg-surface-variant px-3 py-2 text-[13px]"
                  >
                    <span class="min-w-0 flex-1 leading-snug text-ink-2">{{ answer.prompt }}</span>
                    <span
                      class="flex flex-none items-center gap-1.5 text-[12px] font-semibold"
                      [class]="outcomeText(answer.outcome)"
                    >
                      <span
                        class="size-2 rounded-full"
                        [class]="outcomeDot(answer.outcome)"
                        aria-hidden="true"
                      ></span>
                      {{ answer.label }}
                      <span class="font-normal text-ink-3"
                        >({{ answerOutcome(answer.outcome) }})</span
                      >
                    </span>
                  </li>
                }
              </ul>
            </div>
          }
          <ul class="mt-2 list-disc pl-5 text-[14px] text-ink-2">
            <li>{{ store.answeredCount() }} respuesta(s) guardada(s) en esta sesión</li>
            <li>
              Comentario:
              {{
                exp.commentChanged()
                  ? exp.commentText()
                    ? 'se publicará'
                    : 'se borrará'
                  : exp.mine()?.comment
                    ? 'sin cambios'
                    : 'ninguno'
              }}
            </li>
            <li>
              {{ exp.newPhotos().length }} foto(s) nueva(s), {{ exp.deletedIds().length }} por
              borrar
            </li>
          </ul>
          <div class="mt-4">
            <app-button
              size="lg"
              [block]="true"
              [loading]="exp.publishing()"
              loadingLabel="Publicando"
              [disabled]="!canPublish()"
              (click)="publish()"
            >
              Publicar
            </app-button>
            @if (!canPublish() && !exp.publishing()) {
              <p class="mt-2 text-[12px] text-ink-3">
                Añade un comentario, una foto o cambios para poder publicar.
              </p>
            }
          </div>
        </section>
      </div>

      <app-modal [open]="confirm() !== null" title="¿Seguro?" (dismiss)="confirm.set(null)">
        <p class="text-[14px] text-ink-2">{{ confirmText() }}</p>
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

  protected readonly placeName = computed(
    () => this.detailStore.detail()?.name ?? 'Valorar accesibilidad',
  );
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

  protected outcomeText(outcome: Parameters<typeof answerOutcomeLabel>[0]): string {
    return ACCESSIBILITY_STATE_META[this.outcomeState(outcome)].textClass;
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

  protected async publish(): Promise<void> {
    if (await this.exp.publish()) {
      this.record();
      await this.router.navigate(['/lugares', this.placeId]);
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
