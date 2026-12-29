import {
  fitLines,
  joinNames,
  sectionSummary,
  sectionsToOpen,
  visibleCriteria,
} from './accessibility-summary';
import type { AccessibilityState, CriterionScore, DimensionScore } from './accessibility.models';
import type { Fit, FitItem } from './fit.models';

const LABELS = {
  green: 'Accesible',
  yellow: 'Con salvedades',
  red: 'No accesible',
  no_data: 'Sin datos',
} as const;

function criterion(
  id: number,
  shortLabel: string,
  state: AccessibilityState,
  extra: Partial<CriterionScore> = {},
): CriterionScore {
  return {
    criterionId: id,
    key: `k${id}`,
    prompt: `¿${shortLabel}?`,
    shortLabel,
    answer: state === 'no_data' ? null : { label: 'Respuesta larga', shortLabel: 'Justo' },
    dependsOnCriterionId: null,
    isBlocking: false,
    profileTags: [],
    state,
    conflict: false,
    nYes: 1,
    nNo: 0,
    nUnsure: 0,
    qualityP50: null,
    nFavorable: 0,
    nParcial: 0,
    nDesfavorable: 0,
    confidence: { level: 'low', nDefined: 1, nUnsure: 0, photoRatio: 0, lastContributionAt: null },
    ...extra,
  };
}

function dimension(criteria: readonly CriterionScore[], id = 1): DimensionScore {
  return {
    dimensionId: id,
    key: `d${id}`,
    name: 'Aseos adaptados',
    state: 'green',
    conflict: false,
    criteria,
    nContributions: 1,
  };
}

const item = (id: number): FitItem => ({
  criterion_key: `k${id}`,
  prompt: '¿?',
  level: 'preferible',
  state: 'yellow',
  n_defined: 1,
});

const fit = (parts: Partial<Fit>): Fit => ({
  available: true,
  met: [],
  failed: [],
  reservations: [],
  unconfirmed: [],
  not_applicable: [],
  confirmations: 1,
  ...parts,
});

describe('resumen de accesibilidad', () => {
  it('la cabecera avisa del peor criterio aunque la dimensión sea verde', () => {
    const d = dimension([
      criterion(1, 'Aseo adaptado', 'green'),
      criterion(2, 'Giro con silla', 'yellow'),
    ]);
    expect(sectionSummary(d, LABELS)).toEqual({
      state: 'yellow',
      text: 'Con salvedades: giro con silla',
    });
  });

  it('no repite nombres si toda la sección está igual', () => {
    const d = dimension([criterion(1, 'Entrada', 'green'), criterion(2, 'Puerta', 'green')]);
    expect(sectionSummary(d, LABELS).text).toBe('Accesible');
  });

  it('oculta los criterios que no aplican, no los que faltan por contestar', () => {
    const sinAseo = criterion(1, 'Aseo adaptado', 'red', { nYes: 0, nNo: 3 });
    const barras = criterion(2, 'Barras de apoyo', 'no_data', { dependsOnCriterionId: 1 });
    expect(visibleCriteria(dimension([sinAseo, barras]))).toEqual([sinAseo]);
    const conAseo = criterion(1, 'Aseo adaptado', 'green');
    expect(visibleCriteria(dimension([conAseo, barras]))).toHaveLength(2);
  });

  it('agrupa lo que encaja y detalla la salvedad con su respuesta', () => {
    const dims = [
      dimension([
        criterion(1, 'Entrada', 'green'),
        criterion(2, 'Puerta', 'green'),
        criterion(3, 'Giro con silla', 'yellow'),
      ]),
    ];
    expect(fitLines(fit({ met: [item(1), item(2)], reservations: [item(3)] }), dims)).toEqual([
      { state: 'green', text: 'Entrada y puerta' },
      { state: 'yellow', text: 'Giro con silla, justo' },
    ]);
  });

  it('si algo falla, va primero', () => {
    const dims = [dimension([criterion(1, 'Entrada', 'red'), criterion(2, 'Puerta', 'green')])];
    const lines = fitLines(fit({ met: [item(2)], failed: [item(1)] }), dims);
    expect(lines.map((l) => l.state)).toEqual(['red', 'green']);
  });

  it('abre solo las secciones con una pega que afecta a la persona', () => {
    const dims = [
      dimension([criterion(1, 'Entrada', 'green')], 1),
      dimension([criterion(2, 'Giro con silla', 'yellow')], 2),
      dimension([criterion(3, 'Gente', 'yellow')], 3),
    ];
    expect([...sectionsToOpen(fit({ reservations: [item(2)] }), dims)]).toEqual([2]);
    expect(sectionsToOpen(null, dims).size).toBe(0);
  });

  it('une nombres en español', () => {
    expect(joinNames(['Entrada', 'Puerta', 'Aseo'])).toBe('entrada, puerta y aseo');
    expect(joinNames(['Aseo', 'Interior'])).toBe('aseo e interior');
  });
});
