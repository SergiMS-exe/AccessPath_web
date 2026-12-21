import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';

import { ContributeStore } from '../../data-access/contribute.store';
import { PlaceDetailStore } from '../../data-access/place-detail.store';
import { ReviewsStore } from '../../../reviews';
import { Button } from '../../../../shared/ui/button/button';
import { Icon } from '../../../../shared/ui/icon/icon';
import { delayedLoading } from '../../../../shared/ui/skeleton/loading-state';
import { Skeleton } from '../../../../shared/ui/skeleton/skeleton';
import { AccessibilityChip } from '../../components/accessibility-chip';
import { CommentDetail } from '../../components/comment-detail';
import { PhotoDetail } from '../../components/photo-detail';

type ContributeView = 'rating' | 'comment' | 'photo';

/**
 * Flujo de contribucion equivalente a `ContributeScreen.kt`: la vista principal
 * se centra en valorar aspectos (una pregunta a la vez, opciones grandes, "No
 * lo sé" siempre, deshacer y semáforo en vivo). El comentario y la foto son
 * aportes opcionales e independientes que se abren en su propia pantalla desde
 * dos botones. Se puede entrar directamente a comentario o foto con
 * `?seccion=comentario` / `?seccion=foto`.
 */
@Component({
  selector: 'app-contribute-page',
  imports: [Button, Icon, Skeleton, AccessibilityChip, CommentDetail, PhotoDetail],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="min-h-[100dvh] bg-canvas lg:min-h-0">
      <p class="sr-only" role="status" aria-live="polite" aria-atomic="true">
        {{ loadingStatus() }}
      </p>
      @switch (view()) {
        @case ('comment') {
          <app-comment-detail
            [placeName]="placeName()"
            [saved]="store.commentSaved()"
            [saving]="store.saving()"
            [error]="store.error()"
            (save)="saveComment($event)"
            (edited)="store.onCommentEdited()"
            (back)="backToRating()"
          />
        }
        @case ('photo') {
          <app-photo-detail
            [placeName]="placeName()"
            [saved]="store.photoSaved()"
            [saving]="store.saving()"
            [error]="store.error()"
            (save)="savePhoto($event)"
            (edited)="store.onPhotoEdited()"
            (back)="backToRating()"
          />
        }
        @default {
          <div class="mx-auto w-full max-w-2xl px-4 pb-10 pt-safe lg:px-6 lg:py-8">
            <!-- Cabecera -->
            <header class="flex items-center gap-3 py-2">
              <div class="min-w-0 flex-1">
                <h1 class="truncate text-[20px] font-semibold text-ink">{{ placeName() }}</h1>
                @if (store.answeredCount() > 0) {
                  <p class="text-[12px] text-ink-3">
                    {{ store.answeredCount() }}
                    {{
                      store.answeredCount() === 1 ? 'respuesta guardada' : 'respuestas guardadas'
                    }}
                  </p>
                }
              </div>
              <button
                type="button"
                class="grid size-11 flex-none place-items-center rounded-full text-icon hover:bg-surface-variant"
                aria-label="Salir"
                (click)="close()"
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
              Valora los aspectos que quieras. Puedes parar cuando quieras.
            </p>

            <!-- Semaforo en vivo + deshacer -->
            @if (store.lastResult(); as result) {
              <div
                class="mb-4 flex items-center justify-between gap-3 rounded-2xl bg-surface p-3 shadow-e1"
              >
                <div class="flex min-w-0 items-center gap-2">
                  <app-icon name="check" [size]="18" class="text-success" />
                  <div class="min-w-0">
                    <p class="truncate text-[12px] text-ink-2">{{ result.dimension.name }}</p>
                    <app-accessibility-chip [state]="result.dimension.state" />
                  </div>
                </div>
                <button
                  type="button"
                  class="inline-flex min-h-10 flex-none items-center gap-1.5 rounded-xl px-3 text-[13px] font-semibold text-primary hover:bg-surface-variant disabled:opacity-50"
                  [disabled]="store.saving()"
                  (click)="store.undo()"
                >
                  <app-icon name="undo" [size]="18" /> Deshacer
                </button>
              </div>
            }

            @if (store.error()) {
              <p class="mb-3 rounded-xl bg-error/10 px-4 py-2.5 text-[13px] text-error" role="alert">
                {{ store.error() }}
              </p>
            }

            <!-- Zona de pregunta -->
            <div [attr.aria-busy]="store.loading() || loadingSkeleton() ? 'true' : 'false'">
              @if (store.loading() || loadingSkeleton()) {
                <div
                  class="transition-opacity duration-150"
                  [class.opacity-0]="!loadingSkeleton()"
                  [class.ap-skeleton-group]="loadingSkeleton()"
                  aria-hidden="true"
                >
                  <div class="py-2">
                    <app-skeleton class="h-7 w-11/12 rounded-lg"></app-skeleton>
                    <app-skeleton class="mt-2.5 h-7 w-2/3 rounded-lg"></app-skeleton>
                  </div>
                  <div class="mt-4 flex flex-col gap-3">
                    @for (option of [1, 2, 3, 4]; track option) {
                      <app-skeleton class="h-14 w-full rounded-2xl"></app-skeleton>
                    }
                  </div>
                </div>
              } @else if (noMoreQuestions()) {
                <div class="rounded-2xl bg-surface-variant px-5 py-5">
                  <p class="text-[15px] font-semibold text-ink">
                    {{
                      store.answeredCount() > 0
                        ? '¡Gracias por tu ayuda!'
                        : 'Este sitio ya está muy valorado'
                    }}
                  </p>
                  <p class="mt-1 text-[13px] text-ink-2">
                    No hay más preguntas pendientes. Si quieres, añade un comentario o una foto.
                  </p>
                </div>
              } @else if (store.question()?.criterion; as criterion) {
                <div class="flex flex-col gap-4">
                  <h2 class="py-2 text-[26px] font-semibold leading-tight tracking-tight text-ink">
                    {{ criterion.prompt }}
                  </h2>

                  <div class="flex flex-col gap-3">
                    @for (option of store.question()?.options ?? []; track option.id) {
                      <button
                        type="button"
                        class="min-h-14 w-full rounded-2xl px-5 text-[15px] font-medium transition-transform active:scale-[0.99] disabled:opacity-60"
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
                </div>
              }
            </div>

            <div class="mt-6 flex flex-col gap-2.5">
              <h2 class="text-[14px] font-semibold text-ink">
                ¿Quieres añadir algo más? (opcional)
              </h2>
              <button
                type="button"
                class="inline-flex min-h-14 w-full items-center justify-center gap-2 rounded-2xl border border-line px-5 text-[15px] font-semibold transition-colors hover:bg-surface-variant"
                [class]="store.commentSaved() ? 'text-success' : 'text-primary'"
                (click)="openDetail('comment')"
              >
                <app-icon [name]="store.commentSaved() ? 'check' : 'edit'" [size]="20" />
                {{
                  store.commentSaved()
                    ? 'Comentario añadido'
                    : 'Añadir comentario (opcional)'
                }}
              </button>
              <button
                type="button"
                class="inline-flex min-h-14 w-full items-center justify-center gap-2 rounded-2xl border border-line px-5 text-[15px] font-semibold transition-colors hover:bg-surface-variant"
                [class]="store.photoSaved() ? 'text-success' : 'text-primary'"
                (click)="openDetail('photo')"
              >
                <app-icon [name]="store.photoSaved() ? 'check' : 'photo_camera'" [size]="20" />
                {{ store.photoSaved() ? 'Foto añadida' : 'Añadir foto (opcional)' }}
              </button>
            </div>

            <div class="mt-4">
              <app-button size="lg" [block]="true" (click)="close()">Terminar</app-button>
            </div>
          </div>
        }
      }
    </div>
  `,
})
export class ContributePage {
  protected readonly store = inject(ContributeStore);
  private readonly detailStore = inject(PlaceDetailStore);
  private readonly reviews = inject(ReviewsStore);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);

  protected readonly placeId = this.route.snapshot.paramMap.get('id') ?? '';
  protected readonly view = signal<ContributeView>(this.initialView());
  protected readonly placeName = computed(
    () => this.detailStore.detail()?.name ?? 'Valorar accesibilidad',
  );
  protected readonly noMoreQuestions = computed(
    () => !this.store.loading() && this.store.question()?.criterion === null,
  );
  protected readonly loadingSkeleton = delayedLoading(() => this.store.loading());
  protected readonly loadingStatus = computed(() => {
    if (this.store.loading() || this.loadingSkeleton()) {
      return 'Cargando pregunta…';
    }
    if (this.noMoreQuestions()) {
      return 'No hay más preguntas pendientes';
    }
    return 'Pregunta lista';
  });

  constructor() {
    this.store.reset();
    this.store.setPlace(this.placeId);
    void this.store.load(this.placeId);
    if (!this.detailStore.detail()) {
      void this.detailStore.load(this.placeId);
    }
    if (this.view() !== 'rating') {
      const section = this.view() === 'comment' ? 'comentario' : 'foto';
      this.store.clearError();
      void this.router.navigate([], {
        relativeTo: this.route,
        queryParams: { seccion: section },
        replaceUrl: true,
      });
    }
  }

  protected openDetail(kind: 'comment' | 'photo'): void {
    this.store.clearError();
    this.view.set(kind);
    void this.router.navigate([], {
      relativeTo: this.route,
      queryParams: { seccion: kind === 'comment' ? 'comentario' : 'foto' },
      replaceUrl: true,
    });
  }

  protected backToRating(): void {
    this.store.clearError();
    this.view.set('rating');
    void this.router.navigate([], {
      relativeTo: this.route,
      queryParams: {},
      replaceUrl: true,
    });
  }

  protected async saveComment(comment: string): Promise<void> {
    await this.store.saveComment(comment);
    if (this.store.commentSaved()) {
      this.recordRating();
    }
  }

  protected async savePhoto(base64: string): Promise<void> {
    await this.store.savePhoto(base64);
    if (this.store.photoSaved()) {
      this.recordRating();
    }
  }

  protected close(): void {
    this.recordRating();
    void this.router.navigate(['/lugares', this.placeId]);
  }

  private initialView(): ContributeView {
    const section = this.route.snapshot.queryParamMap.get('seccion');
    if (section === 'comentario') {
      return 'comment';
    }
    if (section === 'foto') {
      return 'photo';
    }
    return 'rating';
  }

  private recordRating(): void {
    const detail = this.detailStore.detail();
    if (
      detail &&
      (this.store.answeredCount() > 0 || this.store.commentSaved() || this.store.photoSaved())
    ) {
      this.reviews.record({
        id: String(detail.id),
        name: detail.name,
        address: detail.address,
      });
    }
  }
}
