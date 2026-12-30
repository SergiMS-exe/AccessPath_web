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
 * sola pieza, con el fondo suave del estado. El estado siempre va con texto e icono/punto, nunca solo color.
 */
@Component({
  selector: 'app-accessibility-card',
  imports: [Icon, PlacePin, RouterLink],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './accessibility-card.html',
})
export class AccessibilityCard {
  readonly fit = input<Fit | null>(null);
  readonly dimensions = input<readonly DimensionScore[]>([]);
  /** Sesión real (no invitado ni modo demo): solo entonces se invita al perfil. */
  readonly hasSession = input(false);
  /** Estado general que da el servidor: se usa si no hay resultado del perfil. */
  readonly overallState = input<AccessibilityState>('no_data');
  readonly showDetail = output<void>();

  protected readonly noData = computed(
    () =>
      !this.dimensions().some((dimension) =>
        visibleCriteria(dimension).some((criterion) => criterion.state !== 'no_data'),
      ),
  );

  private readonly fitState = computed<AccessibilityState | null>(() => {
    const fit = this.fit();
    return fit?.available && fit.result ? FIT_RESULT_META[fit.result].state : null;
  });

  /** Estado que titula y colorea la tarjeta; nunca se calcula aquí. */
  private readonly cardState = computed<AccessibilityState>(() =>
    this.noData() ? 'no_data' : (this.fitState() ?? this.overallState()),
  );

  /** Marcador del título, solo cuando el título dice ese mismo estado. */
  protected readonly verdictState = computed<AccessibilityState | null>(() =>
    this.fitState() === null && this.cardState() === 'no_data' ? null : this.cardState(),
  );

  protected readonly background = computed(
    () => ACCESSIBILITY_STATE_META[this.cardState()].softBgClass,
  );

  protected readonly title = computed(() => {
    const fit = this.fit();
    if (fit?.available && fit.result) {
      return fit.label?.trim() || FIT_RESULT_META[fit.result].label;
    }
    const state = this.verdictState();
    return state ? this.label(state) : 'Accesibilidad';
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
