import { ChangeDetectionStrategy, Component, computed, input, output, signal } from '@angular/core';
import { NgTemplateOutlet } from '@angular/common';

import { Icon } from '../../../shared/ui/icon/icon';
import { Modal } from '../../../shared/ui/modal/modal';
import {
  ACCESSIBILITY_STATE_META,
  type CriterionScore,
  type DimensionScore,
  type GalleryPhoto,
  type MyAnswer,
} from '../domain/accessibility.models';
import { photoAltText, photosForCriterion } from '../domain/photo-labels';
import { PhotoPlaceholder } from './photo-placeholder';

/**
 * Desglose completo por dimensiones. Si el usuario tiene perfil funcional,
 * las dimensiones relevantes van primero bajo "Para ti" y el resto queda
 * plegado tras "Ver el resto", igual que en la app móvil.
 */
@Component({
  selector: 'app-accessibility-detail-modal',
  imports: [Modal, Icon, NgTemplateOutlet, PhotoPlaceholder],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <app-modal
      [open]="open()"
      title="Accesibilidad en detalle"
      subtitle="Semáforo por dimensión, criterio a criterio. Sin medias ni notas globales."
      (dismiss)="dismiss.emit()"
    >
      <div class="flex flex-col gap-2.5">
        @if (userNeeds().length > 0 && relevant().length > 0) {
          <p class="text-[12px] font-semibold text-primary">Para ti</p>
        }

        @for (dimension of relevant(); track dimension.dimensionId) {
          <ng-container *ngTemplateOutlet="dimensionCard; context: { $implicit: dimension }" />
        }

        @if (others().length > 0) {
          @if (!showOthers()) {
            <button
              type="button"
              class="min-h-12 w-full rounded-xl text-[14px] font-semibold text-primary transition-colors hover:bg-surface-variant"
              (click)="showOthers.set(true)"
            >
              Ver el resto ({{ others().length }})
            </button>
          } @else {
            <p class="mt-2 text-[12px] font-semibold text-ink-2">Resto de dimensiones</p>
            @for (dimension of others(); track dimension.dimensionId) {
              <ng-container *ngTemplateOutlet="dimensionCard; context: { $implicit: dimension }" />
            }
          }
        }

        @if (allDimensions().length === 0) {
          <p class="rounded-2xl bg-surface-variant p-4 text-[13px] text-ink-2">
            Este sitio todavía no tiene datos de accesibilidad.
          </p>
        }
      </div>
    </app-modal>

    <ng-template #dimensionCard let-dimension>
      <div class="overflow-hidden rounded-2xl bg-surface shadow-e1">
        <button
          type="button"
          class="flex w-full items-center justify-between gap-3 px-4 py-4 text-left"
          [attr.aria-expanded]="expanded().has(dimension.dimensionId)"
          (click)="toggle(dimension.dimensionId)"
        >
          <span class="min-w-0 flex-1">
            <span class="block text-[15px] font-semibold text-ink">{{ dimension.name }}</span>
            <span class="mt-1.5 flex flex-wrap items-center gap-x-2 gap-y-1">
              <span class="size-2.5 rounded-full" [class]="dot(dimension)"></span>
              <span class="text-[12px] font-semibold" [class]="text(dimension)">{{
                stateLabel(dimension)
              }}</span>
              @if (dimension.nContributions > 0) {
                <span class="text-[12px] text-ink-3"
                  >· {{ dimension.nContributions }}
                  {{ dimension.nContributions === 1 ? 'valoración' : 'valoraciones' }}</span
                >
              }
              @if (dimension.conflict) {
                <span class="text-[12px] text-ink-3">· Opiniones divididas</span>
              }
            </span>
          </span>
          <app-icon
            [name]="expanded().has(dimension.dimensionId) ? 'expand_less' : 'expand_more'"
            [size]="18"
            class="text-icon"
          />
        </button>

        @if (expanded().has(dimension.dimensionId)) {
          <div class="flex flex-col gap-2.5 px-4 pb-4">
            @for (criterion of dimension.criteria; track criterion.criterionId) {
              <div class="rounded-xl bg-surface-variant p-3">
                <div class="flex items-start justify-between gap-3">
                  <p class="min-w-0 flex-1 text-[13px] font-medium leading-snug text-ink">
                    {{ criterion.prompt }}
                  </p>
                  <span class="flex flex-none items-center gap-1.5">
                    <span class="size-2.5 rounded-full" [class]="criterionDot(criterion)"></span>
                    <span class="text-[11px] font-semibold" [class]="criterionText(criterion)">{{
                      criterionLabel(criterion)
                    }}</span>
                  </span>
                </div>
                @if (confidence(criterion); as detail) {
                  <p class="mt-1.5 text-[11px] leading-relaxed text-ink-3">{{ detail }}</p>
                }
                @if (photosFor(criterion); as criterionPhotos) {
                  @if (criterionPhotos.length > 0) {
                    <div
                      class="mt-2 flex flex-wrap gap-2"
                      role="group"
                      [attr.aria-label]="'Fotos de ' + criterion.prompt"
                    >
                      @for (photo of criterionPhotos; track photo.id) {
                        <button
                          type="button"
                          class="size-12 flex-none overflow-hidden rounded-lg"
                          [attr.aria-label]="'Abrir ' + photoAlt(photo)"
                          (click)="photoClick.emit(photo.url)"
                        >
                          <app-photo-placeholder
                            [seed]="photo.thumbUrl || photo.url"
                            [alt]="photoAlt(photo)"
                          />
                        </button>
                      }
                    </div>
                  }
                }
              </div>
            } @empty {
              <p class="text-[12px] text-ink-3">Sin criterios registrados en esta dimensión.</p>
            }
          </div>
        }
      </div>
    </ng-template>
  `,
})
export class AccessibilityDetailModal {
  readonly open = input(false);
  readonly dimensions = input<readonly DimensionScore[]>([]);
  readonly userNeeds = input<readonly string[]>([]);
  readonly photos = input<readonly GalleryPhoto[]>([]);
  readonly myAnswers = input<readonly MyAnswer[]>([]);
  readonly dismiss = output<void>();
  readonly photoClick = output<string>();

  protected readonly showOthers = signal(false);
  protected readonly expanded = signal<ReadonlySet<number>>(new Set());

  private readonly partition = computed(() => {
    const needs = new Set(this.userNeeds());
    if (needs.size === 0) {
      return { relevant: this.dimensions(), others: [] as readonly DimensionScore[] };
    }
    const relevant: DimensionScore[] = [];
    const others: DimensionScore[] = [];
    for (const dimension of this.dimensions()) {
      const matches = dimension.criteria.some((criterion) =>
        criterion.profileTags.some((tag) => needs.has(tag)),
      );
      (matches ? relevant : others).push(dimension);
    }
    return { relevant, others };
  });

  protected readonly relevant = computed(() => this.partition().relevant);
  protected readonly others = computed(() => this.partition().others);
  protected readonly allDimensions = computed(() => this.dimensions());

  protected toggle(id: number): void {
    const next = new Set(this.expanded());
    if (next.has(id)) {
      next.delete(id);
    } else {
      next.add(id);
    }
    this.expanded.set(next);
  }

  protected stateLabel(dimension: DimensionScore): string {
    return ACCESSIBILITY_STATE_META[dimension.state].label;
  }

  protected dot(dimension: DimensionScore): string {
    return ACCESSIBILITY_STATE_META[dimension.state].dotClass;
  }

  protected text(dimension: DimensionScore): string {
    return ACCESSIBILITY_STATE_META[dimension.state].textClass;
  }

  protected criterionLabel(criterion: CriterionScore): string {
    return ACCESSIBILITY_STATE_META[criterion.state].label;
  }

  protected criterionDot(criterion: CriterionScore): string {
    return ACCESSIBILITY_STATE_META[criterion.state].dotClass;
  }

  protected criterionText(criterion: CriterionScore): string {
    return ACCESSIBILITY_STATE_META[criterion.state].textClass;
  }

  protected photosFor(criterion: CriterionScore): readonly GalleryPhoto[] {
    return photosForCriterion(criterion, this.photos(), this.myAnswers());
  }

  protected photoAlt(photo: GalleryPhoto): string {
    return photoAltText(photo);
  }

  protected confidence(criterion: CriterionScore): string {
    const parts: string[] = [];
    if (criterion.confidence.nDefined > 0) {
      parts.push(
        `${criterion.confidence.nDefined} respuesta${criterion.confidence.nDefined === 1 ? '' : 's'}`,
      );
    }
    if (criterion.confidence.nUnsure > 0) {
      parts.push(
        `${criterion.confidence.nUnsure} no lo sabía${criterion.confidence.nUnsure === 1 ? '' : 'n'}`,
      );
    }
    if (criterion.conflict) {
      parts.push('opiniones divididas');
    }
    if (criterion.confidence.lastContributionAt) {
      parts.push(`última valoración: ${criterion.confidence.lastContributionAt.slice(0, 10)}`);
    }
    return parts.join(' · ');
  }
}
