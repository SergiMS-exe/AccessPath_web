import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';

import type {
  AccessibilityState,
  CriterionScore,
  DimensionScore,
} from '../domain/accessibility.models';
import type { Fit } from '../domain/fit.models';
import { AccessibilityCard } from './accessibility-card';

function criterion(extra: Partial<CriterionScore> = {}): CriterionScore {
  return {
    criterionId: 1,
    key: 'acceso.entrada',
    prompt: '¿La entrada es accesible?',
    shortLabel: 'Entrada',
    answer: { label: 'Entrada sin escalón', shortLabel: 'Sin escalón' },
    dependsOnCriterionId: null,
    isBlocking: true,
    profileTags: [],
    state: 'green',
    conflict: false,
    nYes: 3,
    nNo: 0,
    nUnsure: 0,
    qualityP50: 4,
    nFavorable: 3,
    nParcial: 0,
    nDesfavorable: 0,
    confidence: {
      level: 'medium',
      nDefined: 3,
      nUnsure: 0,
      photoRatio: 0,
      lastContributionAt: null,
    },
    ...extra,
  };
}

const DIMENSION: DimensionScore = {
  dimensionId: 1,
  key: 'llegada',
  name: 'Llegada y acceso',
  state: 'yellow',
  conflict: false,
  nContributions: 3,
  criteria: [
    criterion(),
    criterion({
      criterionId: 2,
      key: 'movilidad_interior.desniveles',
      shortLabel: 'Desniveles',
      answer: { label: 'Desniveles salvables', shortLabel: 'Salvables' },
      state: 'yellow',
      nYes: 2,
    }),
  ],
};

function fit(parts: Partial<Fit>): Fit {
  return {
    available: true,
    met: [],
    failed: [],
    reservations: [],
    unconfirmed: [],
    not_applicable: [],
    confirmations: 0,
    ...parts,
  };
}

function setup(inputs: {
  fit?: Fit | null;
  dimensions?: readonly DimensionScore[];
  hasSession?: boolean;
  overallState?: AccessibilityState;
}) {
  TestBed.configureTestingModule({
    imports: [AccessibilityCard],
    providers: [provideRouter([])],
  });
  const fixture = TestBed.createComponent(AccessibilityCard);
  fixture.componentRef.setInput('overallState', inputs.overallState ?? 'yellow');
  fixture.componentRef.setInput('dimensions', inputs.dimensions ?? [DIMENSION]);
  fixture.componentRef.setInput('fit', inputs.fit ?? null);
  fixture.componentRef.setInput('hasSession', inputs.hasSession ?? false);
  fixture.detectChanges();
  return fixture;
}

describe('AccessibilityCard', () => {
  it('con perfil muestra marcador y veredicto, las líneas del fit y el pie del modal', () => {
    const fixture = setup({
      fit: fit({
        result: 'con_reservas',
        label: 'Encaja con salvedades',
        met: [
          {
            criterion_key: 'acceso.entrada',
            prompt: '¿La entrada es accesible?',
            level: 'imprescindible',
            state: 'green',
            n_defined: 3,
          },
        ],
        reservations: [
          {
            criterion_key: 'movilidad_interior.desniveles',
            prompt: '¿Hay desniveles?',
            level: 'preferible',
            state: 'yellow',
            n_defined: 2,
          },
        ],
      }),
      hasSession: true,
    });
    const el = fixture.nativeElement as HTMLElement;
    expect(el.textContent).toContain('Encaja con salvedades');
    expect(el.textContent).toContain('Accesible');
    expect(el.textContent).toContain('Entrada');
    expect(el.textContent).toContain('Con salvedades');
    expect(el.textContent).toContain('Desniveles, salvables');
    expect(el.querySelector('app-place-pin')).not.toBeNull();
    expect(el.querySelector('section')?.classList).toContain('bg-state-yellow-bg');
    const trigger = el.querySelector<HTMLButtonElement>('button[aria-haspopup="dialog"]');
    expect(trigger?.textContent).toContain('Ver toda la accesibilidad');
  });

  it('sin sesión ni perfil usa el estado general y los criterios imprescindibles', () => {
    const fixture = setup({ hasSession: false, fit: null, overallState: 'red' });
    const el = fixture.nativeElement as HTMLElement;
    expect(el.querySelector('h2')?.textContent).toContain('No accesible');
    expect(el.querySelector('section')?.classList).toContain('bg-state-red-bg');
    expect(el.textContent).toContain('Entrada');
    expect(el.textContent).toContain('Desniveles, salvables');
    expect(el.textContent).not.toContain('Ir a mi perfil de accesibilidad');
    expect(el.textContent).not.toContain('Encaja con salvedades');
  });

  it('sin consentimiento muestra solo la invitación discreta para quien tiene sesión', () => {
    const fixture = setup({
      hasSession: true,
      fit: fit({ available: false, reason: 'no_consent' }),
    });
    const text = (fixture.nativeElement as HTMLElement).textContent ?? '';
    expect(text).toContain('Con salvedades');
    expect(text).toContain('activa tu perfil de necesidades (opcional)');
    expect(text).toContain('Ir a mi perfil de accesibilidad');
    expect(text).not.toContain('Encaja contigo');
  });

  it('usa el texto de invitar a elegir necesidades cuando falta el perfil', () => {
    const fixture = setup({
      hasSession: true,
      fit: fit({ available: false, reason: 'no_profile' }),
    });
    const text = (fixture.nativeElement as HTMLElement).textContent ?? '';
    expect(text).toContain('Elige tus necesidades en tu perfil');
  });

  it('sin ningún dato lo dice, con el fondo gris', () => {
    const empty: DimensionScore = {
      ...DIMENSION,
      state: 'no_data',
      criteria: [
        criterion({
          state: 'no_data',
          answer: null,
          nYes: 0,
          nFavorable: 0,
        }),
      ],
    };
    const fixture = setup({ dimensions: [empty] });
    const el = fixture.nativeElement as HTMLElement;
    expect(el.textContent).toContain('Aún no hay datos de accesibilidad');
    expect(el.querySelector('section')?.classList).toContain('bg-state-grey-bg');
    expect(el.querySelector<HTMLButtonElement>('button[aria-haspopup="dialog"]')).not.toBeNull();
  });

  it('emite el aviso de abrir el detalle desde el pie', () => {
    const fixture = setup({});
    let opened = false;
    fixture.componentInstance.showDetail.subscribe(() => (opened = true));
    (fixture.nativeElement as HTMLElement)
      .querySelector<HTMLButtonElement>('button[aria-haspopup="dialog"]')
      ?.click();
    expect(opened).toBe(true);
  });
});
