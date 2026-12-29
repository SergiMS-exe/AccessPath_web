import { ChangeDetectionStrategy, Component, computed, input, output } from '@angular/core';
import { RouterLink } from '@angular/router';

import { Icon } from '../../../shared/ui/icon/icon';
import {
  ACCESSIBILITY_STATE_META,
  type AccessibilityState,
  type CriterionScore,
  type DimensionScore,
} from '../domain/accessibility.models';
import {
  criterionAnswer,
  criterionName,
  fitLines,
  joinNames,
  visibleCriteria,
  type SummaryLine,
} from '../domain/accessibility-summary';
import { FIT_RESULT_META, type Fit } from '../domain/fit.models';
import { PlacePin } from './place-pin';

const WORST_FIRST: readonly AccessibilityState[] = ['red', 'yellow', 'no_data', 'green'];

/**
 * Tarjeta de accesibilidad de la ficha del sitio. Une el veredicto de «Apto
 * para mí» (si hay perfil y consentimiento) con el resumen del semáforo en una
 * sola pieza. El estado siempre va con texto e icono/punto, nunca solo color.
 */
@Component({
  selector: 'app-accessibility-card',
  imports: [Icon, PlacePin, RouterLink],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section
      class="rounded-[14px] bg-surface px-5 pb-2 pt-5 shadow-e1"
      aria-labelledby="accessibility-card-title"
    >
      @if (noData()) {
        <h2
          id="accessibility-card-title"
          class="text-[24px] font-semibold leading-tight tracking-tight text-ink"
        >
          Aún no hay datos de accesibilidad
        </h2>
        <a
          [routerLink]="['/lugares', placeId(), 'experiencia']"
          class="mt-4 inline-flex min-h-14 w-full items-center justify-center rounded-xl bg-primary px-5 text-[17px] font-medium text-on-primary transition-colors hover:bg-primary-variant"
        >
          Contar mi experiencia
        </a>
      } @else {
        <h2
          id="accessibility-card-title"
          class="flex items-center gap-3 text-[24px] font-semibold leading-[1.2] tracking-tight text-ink lg:text-[26px]"
        >
          @if (verdictState(); as state) {
            <app-place-pin [state]="state" [width]="22" />
          }
          {{ title() }}
        </h2>

        <div class="mt-4 flex flex-col gap-3.5">
          @for (line of lines(); track line.state) {
            <div class="flex gap-3">
              <span
                class="mt-[7px] size-3 flex-none rounded-full"
                [class]="dot(line.state)"
                aria-hidden="true"
              ></span>
              <p class="m-0">
                <span class="block text-[17px] font-semibold leading-snug text-ink">{{
                  label(line.state)
                }}</span>
                <span class="block text-[17px] leading-snug text-ink-2">{{ line.text }}</span>
              </p>
            </div>
          }
        </div>
      }

      @if (inviteText(); as invite) {
        <div class="mt-3 border-t border-line pt-3">
          <p class="text-[15px] leading-relaxed text-ink-2">{{ invite }}</p>
          <a
            routerLink="/perfil"
            class="inline-flex min-h-11 items-center text-[15px] font-semibold text-primary underline"
          >
            Ir a mi perfil de accesibilidad
          </a>
        </div>
      }

      <button
        type="button"
        class="mt-2 flex min-h-14 w-full items-center justify-between gap-2 rounded-lg text-left text-[17px] font-semibold text-primary transition-colors hover:bg-surface-variant"
        aria-haspopup="dialog"
        (click)="showDetail.emit()"
      >
        Ver toda la accesibilidad
        <app-icon name="chevron_right" [size]="22" />
      </button>
    </section>
  `,
})
export class AccessibilityCard {
  readonly fit = input<Fit | null>(null);
  readonly dimensions = input<readonly DimensionScore[]>([]);
  /** Sesión real (no invitado ni modo demo): solo entonces se invita al perfil. */
  readonly hasSession = input(false);
  readonly placeId = input.required<string>();
  readonly showDetail = output<void>();

  protected readonly noData = computed(
    () =>
      !this.dimensions().some((dimension) =>
        visibleCriteria(dimension).some((criterion) => criterion.state !== 'no_data'),
      ),
  );

  protected readonly verdictState = computed<AccessibilityState | null>(() => {
    const fit = this.fit();
    return fit?.available && fit.result ? FIT_RESULT_META[fit.result].state : null;
  });

  protected readonly title = computed(() => {
    const fit = this.fit();
    if (fit?.available && fit.result) {
      return fit.label?.trim() || FIT_RESULT_META[fit.result].label;
    }
    return 'Accesibilidad';
  });

  protected readonly lines = computed<readonly SummaryLine[]>(() => {
    if (this.noData()) {
      return [];
    }
    const fit = this.fit();
    if (fit?.available) {
      return fitLines(fit, this.dimensions());
    }
    return blockingLines(this.dimensions());
  });

  protected readonly inviteText = computed(() => {
    const fit = this.fit();
    if (!this.hasSession() || !fit || fit.available) {
      return null;
    }
    return fit.reason === 'no_consent'
      ? 'Si lo deseas, activa tu perfil de necesidades (opcional) para ver si este sitio encaja contigo.'
      : 'Elige tus necesidades en tu perfil para ver si este sitio encaja contigo.';
  });

  protected dot(state: AccessibilityState): string {
    return ACCESSIBILITY_STATE_META[state].dotClass;
  }

  protected label(state: AccessibilityState): string {
    return ACCESSIBILITY_STATE_META[state].label;
  }
}

/** Líneas de los criterios imprescindibles cuando no hay perfil ni consentimiento. */
function blockingLines(dimensions: readonly DimensionScore[]): readonly SummaryLine[] {
  const criteria = dimensions
    .flatMap((dimension) => visibleCriteria(dimension))
    .filter((criterion) => criterion.isBlocking);
  const lines: SummaryLine[] = [];
  for (const state of WORST_FIRST) {
    const group = criteria.filter((criterion) => criterion.state === state);
    if (group.length === 0) {
      continue;
    }
    const text =
      state === 'green' || state === 'no_data'
        ? upperFirst(joinNames(group.map(criterionName)))
        : group.map(detailText).join('. ');
    lines.push({ state, text });
  }
  return criteria.some((criterion) => criterion.state === 'red') ? lines : lines.reverse();
}

function detailText(criterion: CriterionScore): string {
  const name = criterionName(criterion);
  const answer = criterionAnswer(criterion);
  return answer ? `${name}, ${lowerFirst(answer)}` : name;
}

function lowerFirst(text: string): string {
  return text.charAt(0).toLocaleLowerCase('es') + text.slice(1);
}

function upperFirst(text: string): string {
  return text.charAt(0).toLocaleUpperCase('es') + text.slice(1);
}
