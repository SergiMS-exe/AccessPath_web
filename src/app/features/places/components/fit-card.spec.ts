import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';

import { FitCard } from './fit-card';

function setup() {
  TestBed.configureTestingModule({
    providers: [provideHttpClient(), provideHttpClientTesting(), provideRouter([])],
  });
  const fixture = TestBed.createComponent(FitCard);
  fixture.componentRef.setInput('placeId', '9');
  fixture.detectChanges();
  return { fixture, http: TestBed.inject(HttpTestingController) };
}

describe('FitCard («Apto para mí»)', () => {
  it('sin consentimiento muestra solo una invitación discreta y no pide nada más', async () => {
    const { fixture, http } = setup();
    const req = http.expectOne('/api/v1/me/places/9/fit');
    expect(req.request.params.keys()).toEqual([]); // las necesidades nunca viajan en la URL
    expect(req.request.url).not.toContain('needs');
    req.flush({ data: { available: false, reason: 'no_consent' } });
    await new Promise((r) => setTimeout(r, 0));
    await fixture.whenStable();
    fixture.detectChanges();
    const text = fixture.nativeElement.textContent as string;
    expect(text).toContain('activa tu perfil de necesidades (opcional)');
    expect(text).not.toContain('Encaja contigo');
  });

  it('muestra el resultado con texto e icono, el motivo y la advertencia', async () => {
    const { fixture, http } = setup();
    http.expectOne('/api/v1/me/places/9/fit').flush({
      data: {
        available: true,
        result: 'con_reservas',
        label: 'Con reservas',
        met: [
          {
            criterion_key: 'acceso.entrada',
            prompt: '¿Cómo es la entrada?',
            level: 'imprescindible',
            state: 'green',
            n_defined: 3,
          },
        ],
        failed: [],
        reservations: [
          {
            criterion_key: 'aseos.existe',
            prompt: '¿Hay aseo adaptado?',
            level: 'preferible',
            state: 'yellow',
            n_defined: 2,
          },
        ],
        unconfirmed: [
          {
            criterion_key: 'sensorial_env.ruido',
            prompt: '¿Hay ruido?',
            level: 'preferible',
            state: 'no_data',
            n_defined: 0,
          },
        ],
        not_applicable: [],
        confirmations: 3,
        last_data_at: '2026-11-02T00:00:00Z',
        disclaimer:
          'Según lo que cuenta la comunidad. No garantiza que el sitio sea accesible para ti.',
      },
    });
    await new Promise((r) => setTimeout(r, 0));
    await fixture.whenStable();
    fixture.detectChanges();
    const el = fixture.nativeElement as HTMLElement;
    expect(el.textContent).toContain('Con reservas');
    expect(el.textContent).toContain('Lo que se cumple');
    expect(el.textContent).toContain('Sin confirmar');
    expect(el.textContent).toContain('Según lo que cuenta la comunidad');
    expect(el.textContent).toContain('3 personas lo confirman');
    expect(el.querySelector('app-icon')).not.toBeNull();
  });

  it('si falla la petición no rompe la ficha', async () => {
    const { fixture, http } = setup();
    http
      .expectOne('/api/v1/me/places/9/fit')
      .flush({ error: 'x' }, { status: 500, statusText: 'x' });
    await new Promise((r) => setTimeout(r, 0));
    await fixture.whenStable();
    fixture.detectChanges();
    expect((fixture.nativeElement as HTMLElement).textContent?.trim()).toBe('');
  });
});
