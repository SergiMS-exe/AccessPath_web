import type { AnswerOutcome } from './accessibility.models';

/** Etiqueta legible del resultado de una respuesta de accesibilidad. */
export function answerOutcomeLabel(outcome: AnswerOutcome): string {
  switch (outcome) {
    case 'favorable':
      return 'A favor';
    case 'parcial':
      return 'Parcial';
    case 'desfavorable':
      return 'En contra';
    default:
      return 'Sin dato';
  }
}

/** Resumen breve de respuestas por resultado: «2 a favor · 1 en contra». */
export function answerSummaryText(answers: readonly { outcome: AnswerOutcome }[]): string {
  let favorable = 0;
  let parcial = 0;
  let desfavorable = 0;
  let sinDato = 0;
  for (const answer of answers) {
    if (answer.outcome === 'favorable') {
      favorable += 1;
    } else if (answer.outcome === 'parcial') {
      parcial += 1;
    } else if (answer.outcome === 'desfavorable') {
      desfavorable += 1;
    } else {
      sinDato += 1;
    }
  }
  const parts: string[] = [];
  const add = (count: number, singular: string, plural: string) => {
    if (count > 0) {
      parts.push(`${count} ${count === 1 ? singular : plural}`);
    }
  };
  add(favorable, 'a favor', 'a favor');
  add(parcial, 'parcial', 'parciales');
  add(desfavorable, 'en contra', 'en contra');
  add(sinDato, 'sin dato', 'sin dato');
  return parts.join(' · ');
}
