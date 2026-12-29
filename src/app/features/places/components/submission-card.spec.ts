import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';

import type { PlaceSubmission } from '../domain/accessibility.models';
import { SubmissionCard } from './submission-card';

function submission(extra: Partial<PlaceSubmission> = {}): PlaceSubmission {
  return {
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
    ...extra,
  };
}

function setup(data: PlaceSubmission) {
  TestBed.configureTestingModule({
    imports: [SubmissionCard],
    providers: [provideRouter([])],
  });
  const fixture = TestBed.createComponent(SubmissionCard);
  fixture.componentRef.setInput('submission', data);
  fixture.detectChanges();
  return fixture.nativeElement as HTMLElement;
}

describe('SubmissionCard', () => {
  it('muestra nombre y fecha en una línea, el texto y las opciones del comentario', () => {
    const el = setup(submission());
    const header = el.querySelector('article > header');
    expect(header?.textContent).toContain('Marta');
    expect(header?.textContent).toContain('12 de octubre');
    expect(el.textContent).toContain('Muy bien');
    expect(el.textContent).not.toContain('Resumen de respuestas');
    expect(el.textContent).not.toContain('1 a favor');
    expect(el.querySelector('app-submission-actions')?.getAttribute('aria-label')).toBeNull();
    const options = el.querySelector<HTMLButtonElement>('app-submission-actions button');
    expect(options?.getAttribute('aria-label')).toBe(
      'Opciones del comentario de Marta: denunciar o bloquear',
    );
    expect(options?.querySelector('app-icon')).not.toBeNull();
  });

  it('oculta las opciones en el comentario propio', () => {
    const el = setup(submission({ isMine: true }));
    expect(el.querySelector('app-submission-actions')).toBeNull();
  });
});
