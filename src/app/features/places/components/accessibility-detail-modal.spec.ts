import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';

import { ViewportService } from '../../../core/layout/viewport.service';
import type { CriterionScore, DimensionScore, GalleryPhoto } from '../domain/accessibility.models';
import type { Fit } from '../domain/fit.models';
import { AccessibilityDetailModal } from './accessibility-detail-modal';

function criterion(extra: Partial<CriterionScore> = {}): CriterionScore {
  return {
    criterionId: 10,
    key: 'acceso.entrada',
    prompt: '¿La entrada es accesible?',
    shortLabel: 'Entrada',
    answer: { label: 'Entrada sin escalón', shortLabel: 'Sin escalón' },
    dependsOnCriterionId: null,
    isBlocking: true,
    profileTags: [],
    state: 'green',
    conflict: false,
    nYes: 2,
    nNo: 0,
    nUnsure: 0,
    qualityP50: 4,
    nFavorable: 2,
    nParcial: 0,
    nDesfavorable: 0,
    confidence: {
      level: 'medium',
      nDefined: 2,
      nUnsure: 0,
      photoRatio: 0.5,
      lastContributionAt: '2026-12-12T00:00:00Z',
    },
    ...extra,
  };
}

const DIMENSION: DimensionScore = {
  dimensionId: 1,
  key: 'fisica',
  name: 'Movilidad física',
  state: 'green',
  conflict: false,
  nContributions: 2,
  criteria: [criterion()],
};

const PHOTO: GalleryPhoto = {
  id: '1-1',
  url: 'foto-entrada',
  thumbUrl: null,
  description: null,
  label: 'entrada',
  authorName: 'Lucía M.',
  createdAt: null,
  contributionId: null,
};

function setup(inputs: {
  dimensions?: readonly DimensionScore[];
  photos?: readonly GalleryPhoto[];
  fit?: Fit | null;
  mobile?: boolean;
}) {
  TestBed.configureTestingModule({
    imports: [AccessibilityDetailModal],
    providers: [
      provideRouter([]),
      ...(inputs.mobile
        ? [{ provide: ViewportService, useValue: { isMobile: signal(true) } }]
        : []),
    ],
  });
  const fixture = TestBed.createComponent(AccessibilityDetailModal);
  fixture.componentRef.setInput('open', true);
  fixture.componentRef.setInput('dimensions', inputs.dimensions ?? [DIMENSION]);
  fixture.componentRef.setInput('photos', inputs.photos ?? []);
  fixture.componentRef.setInput('fit', inputs.fit ?? null);
  fixture.detectChanges();
  return fixture;
}

describe('AccessibilityDetailModal', () => {
  it('muestra la fila con nombre corto, respuesta, estado oculto y fotos', () => {
    const fixture = setup({ photos: [PHOTO] });
    const host = fixture.nativeElement as HTMLElement;
    const row = host.querySelector('dl > div');
    expect(row?.querySelector('dt')?.textContent).toContain('Entrada');
    expect(row?.querySelector('dd')?.textContent).toContain('Sin escalón');
    expect(row?.querySelector('dd .sr-only')?.textContent).toContain('accesible');
    expect(host.textContent).toContain('Ver 1 foto');
    expect(host.textContent).toContain('Último dato: 12 de diciembre');
    expect(host.textContent).toContain('Es orientativo, confírmalo con el sitio antes de ir.');
    expect(host.textContent).not.toContain('Para ti');
    expect(host.textContent).not.toContain('Ver el resto');

    let opened = '';
    fixture.componentInstance.photoClick.subscribe((url) => (opened = url));
    host.querySelector<HTMLButtonElement>('button[aria-label^="Ver 1 foto"]')?.click();
    expect(opened).toBe('foto-entrada');
  });

  it('oculta dimensiones vacías y criterios dependientes sin datos, y usa la etiqueta de estado sin answer', () => {
    const sinAseo = criterion({
      criterionId: 20,
      key: 'aseos.existe',
      shortLabel: 'Aseo adaptado',
      state: 'red',
      answer: null,
      nYes: 0,
      nNo: 3,
    });
    const barras = criterion({
      criterionId: 21,
      key: 'aseos.barras',
      shortLabel: 'Barras de apoyo',
      state: 'no_data',
      answer: null,
      dependsOnCriterionId: 20,
    });
    const dim = { ...DIMENSION, criteria: [sinAseo, barras] };
    const empty: DimensionScore = {
      ...DIMENSION,
      dimensionId: 2,
      key: 'vacia',
      name: 'Dimensión vacía',
      criteria: [],
    };
    const fixture = setup({ dimensions: [dim, empty] });
    const host = fixture.nativeElement as HTMLElement;
    expect(host.textContent).toContain('Aseo adaptado');
    expect(host.textContent).toContain('No accesible');
    expect(host.textContent).not.toContain('Barras de apoyo');
    expect(host.textContent).not.toContain('Dimensión vacía');
  });

  it('marca las opiniones divididas', () => {
    const dimension = {
      ...DIMENSION,
      criteria: [criterion({ conflict: true, state: 'yellow' })],
    };
    const fixture = setup({ dimensions: [dimension] });
    expect((fixture.nativeElement as HTMLElement).textContent).toContain('Opiniones divididas');
  });

  it('en móvil usa cabecera plegable con summary y abre las secciones con pegas', () => {
    const dimension = {
      ...DIMENSION,
      state: 'green' as const,
      criteria: [
        criterion({
          criterionId: 20,
          key: 'aseos.existe',
          shortLabel: 'Aseo adaptado',
          state: 'green',
        }),
        criterion({
          criterionId: 21,
          key: 'aseos.giro',
          shortLabel: 'Giro con silla',
          state: 'yellow',
          answer: { label: 'Giro justo', shortLabel: 'Justo' },
        }),
      ],
    };
    const fit: Fit = {
      available: true,
      result: 'con_reservas',
      met: [],
      failed: [],
      reservations: [
        {
          criterion_key: 'aseos.giro',
          prompt: '¿Se gira con silla?',
          level: 'preferible',
          state: 'yellow',
          n_defined: 1,
        },
      ],
      unconfirmed: [],
      not_applicable: [],
      confirmations: 1,
    };
    const fixture = setup({ dimensions: [dimension], fit, mobile: true });
    const host = fixture.nativeElement as HTMLElement;
    const headerButton = host.querySelector<HTMLButtonElement>('h3 button[aria-expanded]');
    expect(headerButton).not.toBeNull();
    expect(host.textContent).toContain('Con salvedades: giro con silla');
    expect(headerButton?.getAttribute('aria-expanded')).toBe('true');
    expect(host.textContent).toContain('Giro con silla');
    headerButton?.click();
    fixture.detectChanges();
    expect(headerButton?.getAttribute('aria-expanded')).toBe('false');
    expect(host.textContent).toContain('Abrir todo');
    const toggleAll = Array.from(host.querySelectorAll<HTMLButtonElement>('button')).find((b) =>
      b.textContent?.includes('Abrir todo'),
    );
    toggleAll?.click();
    fixture.detectChanges();
    expect(host.textContent).toContain('Cerrar todo');
  });
});
