import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';

import type { PlaceSubmission } from '../domain/accessibility.models';
import { SubmissionCard } from './submission-card';

describe('SubmissionCard', () => {
  it('muestra el resumen de respuestas de la experiencia', () => {
    const submission: PlaceSubmission = {
      id: 1,
      userId: 2,
      authorName: 'Marta',
      comment: 'Muy bien',
      createdAt: '2026-10-12T09:20:00Z',
      photos: [],
      answers: [
        {
          contributionId: 1,
          criterionId: 1,
          criterionKey: 'acceso.entrada',
          answerOptionId: 1,
          label: 'Sí',
          outcome: 'favorable',
        },
        {
          contributionId: 2,
          criterionId: 2,
          criterionKey: 'aseos.existe',
          answerOptionId: 2,
          label: 'No',
          outcome: 'desfavorable',
        },
      ],
    };
    TestBed.configureTestingModule({
      imports: [SubmissionCard],
      providers: [provideRouter([])],
    });
    const fixture = TestBed.createComponent(SubmissionCard);
    fixture.componentRef.setInput('submission', submission);
    fixture.detectChanges();
    const text = (fixture.nativeElement as HTMLElement).textContent ?? '';
    expect(text).toContain('Resumen de respuestas');
    expect(text).toContain('1 a favor · 1 en contra');
  });
});
