import {
  ChangeDetectionStrategy,
  Component,
  computed,
  effect,
  inject,
  input,
  output,
  signal,
} from '@angular/core';
import { RouterLink } from '@angular/router';

import { ViewportService } from '../../../core/layout/viewport.service';
import { dayMonth } from '../../../shared/domain/format';
import { Icon } from '../../../shared/ui/icon/icon';
import { Modal } from '../../../shared/ui/modal/modal';
import {
  ACCESSIBILITY_STATE_META,
  type AccessibilityState,
  type CriterionScore,
  type DimensionScore,
  type GalleryPhoto,
  type MyAnswer,
} from '../domain/accessibility.models';
import {
  criterionAnswer,
  criterionName,
  sectionSummary,
  sectionsToOpen,
  visibleCriteria,
  type SummaryLine,
} from '../domain/accessibility-summary';
import type { Fit } from '../domain/fit.models';
import { photoAltText, photosForCriterion } from '../domain/photo-labels';

const STATE_LABELS: Readonly<Record<AccessibilityState, string>> = {
  green: ACCESSIBILITY_STATE_META.green.label,
  yellow: ACCESSIBILITY_STATE_META.yellow.label,
  red: ACCESSIBILITY_STATE_META.red.label,
  no_data: ACCESSIBILITY_STATE_META.no_data.label,
};

/**
 * «Toda la accesibilidad»: desglose completo por dimensiones, en el orden de
 * la API. En escritorio ocupa dos columnas con todo abierto; en móvil las
 * secciones son plegables y se abren solas las que tienen una pega que afecta
 * a la persona. La cabecera de cada sección resume sus criterios, nunca
 * `dimension.state` (que solo mira los imprescindibles).
 */
@Component({
  selector: 'app-accessibility-detail-modal',
  imports: [Modal, Icon, RouterLink],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <app-modal [open]="open()" title="Toda la accesibilidad" size="lg" (dismiss)="dismiss.emit()">
      @if (visibleDimensions().length === 0) {
        <p class="rounded-2xl bg-surface-variant p-4 text-[17px] text-ink-2">
          Este sitio todavía no tiene datos de accesibilidad.
        </p>
      } @else {
        @if (mobile()) {
          <button
            type="button"
            class="mb-1 inline-flex min-h-11 items-center text-[17px] text-primary underline underline-offset-2"
            (click)="toggleAll()"
          >
            {{ allOpen() ? 'Cerrar todo' : 'Abrir todo' }}
          </button>
        }

        <div [class]="mobile() ? 'flex flex-col' : 'columns-2 gap-x-12'">
          @for (dimension of visibleDimensions(); track dimension.dimensionId) {
            <section [class]="mobile() ? 'border-t border-line' : 'break-inside-avoid pb-6'">
              @if (mobile()) {
                <h3 class="m-0">
                  <button
                    type="button"
                    class="flex min-h-[76px] w-full items-center justify-between gap-3 py-2.5 text-left"
                    [attr.aria-expanded]="expanded().has(dimension.dimensionId)"
                    (click)="toggle(dimension.dimensionId)"
                  >
                    <span class="min-w-0">
                      <span class="block text-[18px] font-semibold leading-snug text-ink">{{
                        dimension.name
                      }}</span>
                      @if (summary(dimension); as s) {
                        <span
                          class="mt-1 inline-flex items-center gap-2 text-[16px] leading-snug text-ink-2"
                        >
                          <span
                            class="size-3 flex-none rounded-full"
                            [class]="dot(s.state)"
                            aria-hidden="true"
                          ></span>
                          <span>{{ s.text }}</span>
                        </span>
                      }
                    </span>
                    <app-icon
                      [name]="expanded().has(dimension.dimensionId) ? 'expand_less' : 'expand_more'"
                      [size]="24"
                      class="text-ink-2"
                    />
                  </button>
                </h3>
              } @else {
                <h3 class="mb-1 text-[18px] font-semibold text-ink">{{ dimension.name }}</h3>
              }

              @if (!mobile() || expanded().has(dimension.dimensionId)) {
                <dl class="m-0" [class.pb-3.5]="mobile()">
                  @for (criterion of dimension.criteria; track criterion.criterionId) {
                    <div class="flex items-baseline justify-between gap-4 py-1.5">
                      <dt class="text-[17px] text-ink-2">{{ name(criterion) }}</dt>
                      <dd class="m-0 flex flex-col items-end text-right">
                        <span class="inline-flex items-center gap-2.5 text-[17px] text-ink">
                          @if (answer(criterion); as value) {
                            <span>{{ value }}</span>
                            <span class="sr-only"> ({{ srStateLabel(criterion.state) }})</span>
                          } @else {
                            <span>{{ stateLabel(criterion.state) }}</span>
                          }
                          <span
                            class="size-3 flex-none rounded-full"
                            [class]="dot(criterion.state)"
                            aria-hidden="true"
                          ></span>
                        </span>
                        @if (criterion.conflict) {
                          <span class="mt-0.5 text-[15px] text-ink-2">Opiniones divididas</span>
                        }
                        @if (photosFor(criterion); as criterionPhotos) {
                          @if (criterionPhotos.length > 0) {
                            <button
                              type="button"
                              class="inline-flex min-h-11 items-center text-[15px] text-primary underline underline-offset-2"
                              [attr.aria-label]="photosLabel(criterionPhotos, criterion)"
                              (click)="photoClick.emit(criterionPhotos[0].url)"
                            >
                              Ver {{ criterionPhotos.length }}
                              {{ criterionPhotos.length === 1 ? 'foto' : 'fotos' }}
                            </button>
                          }
                        }
                      </dd>
                    </div>
                  }
                </dl>
              }
            </section>
          }
        </div>
      }

      <footer class="mt-4 border-t border-line pt-4">
        <div class="flex flex-wrap items-center justify-between gap-x-6 gap-y-1">
          <p class="m-0 text-[17px] text-ink-2">
            @if (lastDataText(); as date) {
              Último dato: {{ date }}.
            }
            Es orientativo, confírmalo con el sitio antes de ir.
          </p>
          <a
            routerLink="/perfil/prioridades"
            class="inline-flex min-h-11 items-center text-[17px] text-primary underline underline-offset-2"
          >
            Cambiar mis prioridades
          </a>
        </div>
      </footer>
    </app-modal>
  `,
})
export class AccessibilityDetailModal {
  private readonly viewport = inject(ViewportService);

  readonly open = input(false);
  readonly dimensions = input<readonly DimensionScore[]>([]);
  readonly fit = input<Fit | null>(null);
  readonly photos = input<readonly GalleryPhoto[]>([]);
  readonly myAnswers = input<readonly MyAnswer[]>([]);
  readonly dismiss = output<void>();
  readonly photoClick = output<string>();

  protected readonly mobile = this.viewport.isMobile;
  protected readonly expanded = signal<ReadonlySet<number>>(new Set());

  protected readonly visibleDimensions = computed<readonly DimensionScore[]>(() =>
    this.dimensions()
      .map((dimension) => ({ ...dimension, criteria: visibleCriteria(dimension) }))
      .filter((dimension) => dimension.criteria.length > 0),
  );

  protected readonly allOpen = computed(() => {
    const dimensions = this.visibleDimensions();
    return (
      dimensions.length > 0 &&
      dimensions.every((dimension) => this.expanded().has(dimension.dimensionId))
    );
  });

  private readonly lastData = computed<string | null>(() => {
    const values: string[] = [];
    for (const dimension of this.dimensions()) {
      for (const criterion of dimension.criteria) {
        if (criterion.confidence.lastContributionAt) {
          values.push(criterion.confidence.lastContributionAt);
        }
      }
    }
    const fitDate = this.fit()?.last_data_at;
    if (fitDate) {
      values.push(fitDate);
    }
    let latest: { readonly time: number; readonly raw: string } | null = null;
    for (const raw of values) {
      const time = Date.parse(raw);
      if (!Number.isNaN(time) && (!latest || time > latest.time)) {
        latest = { time, raw };
      }
    }
    return latest?.raw ?? null;
  });

  protected readonly lastDataText = computed(() => {
    const raw = this.lastData();
    return raw ? dayMonth(raw) || null : null;
  });

  constructor() {
    effect(() => {
      if (!this.open()) {
        return;
      }
      const fit = this.fit();
      const dimensions = this.visibleDimensions();
      this.expanded.set(new Set(sectionsToOpen(fit, dimensions)));
    });
  }

  protected summary(dimension: DimensionScore): SummaryLine {
    return sectionSummary(dimension, STATE_LABELS);
  }

  protected name(criterion: CriterionScore): string {
    return criterionName(criterion);
  }

  protected answer(criterion: CriterionScore): string | null {
    return criterionAnswer(criterion);
  }

  protected stateLabel(state: AccessibilityState): string {
    return STATE_LABELS[state];
  }

  protected srStateLabel(state: AccessibilityState): string {
    return STATE_LABELS[state].toLocaleLowerCase('es');
  }

  protected dot(state: AccessibilityState): string {
    return ACCESSIBILITY_STATE_META[state].dotClass;
  }

  protected photosFor(criterion: CriterionScore): readonly GalleryPhoto[] {
    return photosForCriterion(criterion, this.photos(), this.myAnswers());
  }

  protected photosLabel(photos: readonly GalleryPhoto[], criterion: CriterionScore): string {
    const count = photos.length === 1 ? '1 foto' : `${photos.length} fotos`;
    return `Ver ${count} de ${this.name(criterion)}: ${photoAltText(photos[0])}`;
  }

  protected toggle(id: number): void {
    const next = new Set(this.expanded());
    if (next.has(id)) {
      next.delete(id);
    } else {
      next.add(id);
    }
    this.expanded.set(next);
  }

  protected toggleAll(): void {
    if (this.allOpen()) {
      this.expanded.set(new Set());
      return;
    }
    this.expanded.set(new Set(this.visibleDimensions().map((dimension) => dimension.dimensionId)));
  }
}
