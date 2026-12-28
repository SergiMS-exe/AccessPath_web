import { answerOutcomeLabel, answerSummaryText } from './answer-summary';

describe('resumen de respuestas', () => {
  it('etiqueta cada resultado sin depender solo del color', () => {
    expect(answerOutcomeLabel('favorable')).toBe('A favor');
    expect(answerOutcomeLabel('parcial')).toBe('Parcial');
    expect(answerOutcomeLabel('desfavorable')).toBe('En contra');
    expect(answerOutcomeLabel('sin_dato')).toBe('Sin dato');
  });

  it('resume los recuentos por resultado', () => {
    expect(
      answerSummaryText([
        { outcome: 'favorable' },
        { outcome: 'favorable' },
        { outcome: 'desfavorable' },
      ]),
    ).toBe('2 a favor · 1 en contra');
    expect(answerSummaryText([{ outcome: 'parcial' }, { outcome: 'sin_dato' }])).toBe(
      '1 parcial · 1 sin dato',
    );
    expect(answerSummaryText([])).toBe('');
  });
});
