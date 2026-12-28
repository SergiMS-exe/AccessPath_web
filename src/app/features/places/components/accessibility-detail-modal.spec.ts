import { TestBed } from '@angular/core/testing';

import type { DimensionScore, GalleryPhoto } from '../domain/accessibility.models';
import { AccessibilityDetailModal } from './accessibility-detail-modal';

const DIMENSION: DimensionScore = {
  dimensionId: 1,
  key: 'fisica',
  name: 'Movilidad física',
  state: 'green',
  conflict: false,
  nContributions: 2,
  criteria: [
    {
      criterionId: 10,
      key: 'acceso.entrada',
      prompt: '¿La entrada es accesible?',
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
        lastContributionAt: null,
      },
    },
  ],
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

describe('AccessibilityDetailModal', () => {
  it('muestra las fotos junto al criterio que ilustran', () => {
    TestBed.configureTestingModule({ imports: [AccessibilityDetailModal] });
    const fixture = TestBed.createComponent(AccessibilityDetailModal);
    fixture.componentRef.setInput('open', true);
    fixture.componentRef.setInput('dimensions', [DIMENSION]);
    fixture.componentRef.setInput('photos', [PHOTO]);
    fixture.detectChanges();

    const host = fixture.nativeElement as HTMLElement;
    const dimensionButton = host.querySelector<HTMLButtonElement>('button[aria-expanded]');
    dimensionButton?.click();
    fixture.detectChanges();

    const photoButton = host.querySelector<HTMLButtonElement>(
      'button[aria-label^="Abrir Foto de la entrada"]',
    );
    expect(photoButton).not.toBeNull();
    let opened = '';
    fixture.componentInstance.photoClick.subscribe((url) => (opened = url));
    photoButton?.click();
    expect(opened).toBe('foto-entrada');
  });
});
