import type { AccessibilityState, CriterionScore, DimensionScore } from './accessibility.models';
import type { Fit, FitItem } from './fit.models';

/**
 * Resúmenes en texto de la accesibilidad de un lugar. Funciones puras: aquí no
 * se decide ningún color, solo se elige qué contar y en qué orden.
 *
 * Requiere en `CriterionScore`: `shortLabel`, `answer` y `dependsOnCriterionId`
 * (campos nuevos de la API; ver PROMPT.md, fase 1).
 */

export interface SummaryLine {
  readonly state: AccessibilityState;
  readonly text: string;
}

/** De lo que más importa avisar a lo que menos. */
const WORST_FIRST: readonly AccessibilityState[] = ['red', 'yellow', 'no_data', 'green'];

/** Nombre corto del criterio; con un servidor antiguo, la pregunta completa. */
export function criterionName(criterion: CriterionScore): string {
  return criterion.shortLabel || criterion.prompt;
}

/** Respuesta concreta («Sin escalón»); si falta, `null` y se muestra el estado. */
export function criterionAnswer(criterion: CriterionScore): string | null {
  if (criterion.state === 'no_data' || !criterion.answer) {
    return null;
  }
  return criterion.answer.shortLabel || criterion.answer.label;
}

/**
 * Criterios que tiene sentido enseñar. Si no hay aseo adaptado, «Barras de
 * apoyo» no es «Sin datos»: es que no aplica. Se decide por exists (nYes/nNo),
 * nunca por el color, igual que `existsPositive` en question_service.go.
 */
export function visibleCriteria(
  dimension: DimensionScore,
  consensus = 0.4,
): readonly CriterionScore[] {
  const byId = new Map(dimension.criteria.map((c) => [c.criterionId, c]));
  return dimension.criteria.filter((criterion) => {
    if (criterion.state !== 'no_data' || criterion.dependsOnCriterionId === null) {
      return true;
    }
    const parent = byId.get(criterion.dependsOnCriterionId);
    const defined = parent ? parent.nYes + parent.nNo : 0;
    return !parent || defined === 0 || parent.nYes / defined >= consensus;
  });
}

/**
 * Cabecera de una sección plegada: «Con salvedades: giro con silla». Mira TODOS
 * los criterios; no usar `dimension.state`, que solo resume los imprescindibles
 * y diría «Accesible» en Aseos aunque el giro vaya justo.
 */
export function sectionSummary(
  dimension: DimensionScore,
  labels: Readonly<Record<AccessibilityState, string>>,
): SummaryLine {
  const criteria = visibleCriteria(dimension);
  const state = WORST_FIRST.find((s) => criteria.some((c) => c.state === s)) ?? 'no_data';
  const names = criteria.filter((c) => c.state === state).map(criterionName);
  if (state === 'green' || names.length === criteria.length) {
    return { state, text: labels[state] };
  }
  return { state, text: `${labels[state]}: ${joinNames(names)}` };
}

/** Líneas de la tarjeta de la ficha: como mucho una por estado. */
export function fitLines(fit: Fit, dimensions: readonly DimensionScore[]): readonly SummaryLine[] {
  const byKey = new Map(dimensions.flatMap((d) => d.criteria).map((c) => [c.key, c]));
  const name = (item: FitItem) => {
    const criterion = byKey.get(item.criterion_key);
    return criterion ? criterionName(criterion) : item.prompt;
  };
  const withAnswer = (item: FitItem) => {
    const criterion = byKey.get(item.criterion_key);
    const answer = criterion ? criterionAnswer(criterion) : null;
    return answer ? `${name(item)}, ${lowerFirst(answer)}` : name(item);
  };
  const lines: SummaryLine[] = [];
  if (fit.failed.length > 0) {
    lines.push({ state: 'red', text: fit.failed.map(withAnswer).join('. ') });
  }
  if (fit.reservations.length > 0) {
    lines.push({ state: 'yellow', text: fit.reservations.map(withAnswer).join('. ') });
  }
  if (fit.unconfirmed.length > 0) {
    lines.push({ state: 'no_data', text: upperFirst(joinNames(fit.unconfirmed.map(name))) });
  }
  if (fit.met.length > 0) {
    lines.push({ state: 'green', text: upperFirst(joinNames(fit.met.map(name))) });
  }
  // Si nada falla, primero lo bueno; si algo falla, eso va delante.
  return fit.failed.length > 0 ? lines : [...lines].reverse();
}

/** Secciones que se abren solas: las que tienen una pega que afecta a la persona. */
export function sectionsToOpen(
  fit: Fit | null,
  dimensions: readonly DimensionScore[],
): ReadonlySet<number> {
  if (!fit?.available) {
    return new Set();
  }
  const keys = new Set([...fit.failed, ...fit.reservations].map((i) => i.criterion_key));
  return new Set(
    dimensions.filter((d) => d.criteria.some((c) => keys.has(c.key))).map((d) => d.dimensionId),
  );
}

/** «entrada, puerta y aseo»; usa «e» delante de «i» («aseo e interior»). */
export function joinNames(names: readonly string[]): string {
  const list = names.map(lowerFirst);
  if (list.length < 2) {
    return list[0] ?? '';
  }
  const last = list[list.length - 1];
  const and = /^h?i(?![aeo])/i.test(last) ? 'e' : 'y';
  return `${list.slice(0, -1).join(', ')} ${and} ${last}`;
}

function lowerFirst(text: string): string {
  return text.charAt(0).toLocaleLowerCase('es') + text.slice(1);
}

function upperFirst(text: string): string {
  return text.charAt(0).toLocaleUpperCase('es') + text.slice(1);
}
