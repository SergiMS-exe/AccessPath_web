import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { provideRouter } from '@angular/router';

import { FitStore } from '../../places';
import { FiltersPanel } from './filters-panel';

function fitStub(parts: { enabled: boolean; unavailable?: 'no_consent' | 'no_profile' }) {
  const onlyFit = signal(false);
  return {
    enabled: signal(parts.enabled),
    unavailable: signal(parts.unavailable ?? null),
    onlyFit,
    includeReservations: signal(true),
    loading: signal(false),
    error: signal(null),
    filterActive: onlyFit,
    setOnlyFit: (value: boolean) => onlyFit.set(value),
    clearFilter: () => onlyFit.set(false),
  };
}

function setup(fit = fitStub({ enabled: false }), inputs: Record<string, unknown> = {}) {
  TestBed.configureTestingModule({
    imports: [FiltersPanel],
    providers: [
      provideHttpClient(),
      provideHttpClientTesting(),
      provideRouter([]),
      { provide: FitStore, useValue: fit },
    ],
  });
  const fixture = TestBed.createComponent(FiltersPanel);
  const set = (values: Record<string, unknown>) => {
    for (const [key, value] of Object.entries(values)) {
      fixture.componentRef.setInput(key, value);
    }
    fixture.detectChanges();
  };
  set({ open: true, resultCount: 9, ...inputs });
  const root = fixture.nativeElement as HTMLElement;
  const button = (text: string) =>
    [...root.querySelectorAll('button')].find((b) => b.textContent?.trim().startsWith(text));
  return { fixture, root, set, button };
}

describe('FiltersPanel', () => {
  it('sin sesión no ofrece «encajan conmigo»', () => {
    const { root, button } = setup();
    expect(root.textContent).not.toContain('encajan conmigo');
    expect(root.textContent).toContain('Tiene que tener');
    expect(button('Ver 9 sitios')).toBeDefined();
    expect(button('Quitar filtros')).toBeUndefined();
  });

  it('con perfil ofrece «Solo los que encajan conmigo»', () => {
    const { root } = setup(fitStub({ enabled: true }));
    expect(root.textContent).toContain('Solo los que encajan conmigo');
  });

  it('sin consentimiento lleva al perfil en lugar de la casilla', () => {
    const { root } = setup(fitStub({ enabled: true, unavailable: 'no_consent' }));
    expect(root.textContent).not.toContain('Solo los que encajan conmigo');
    expect(root.querySelector('a[href="/perfil"]')).not.toBeNull();
  });

  it('«Me vale también con salvedades» solo aparece con algún criterio', () => {
    const { root, set } = setup();
    expect(root.textContent).not.toContain('Me vale también con salvedades');
    set({ criteria: new Set(['aseos.existe']), activeCount: 1 });
    expect(root.textContent).toContain('Me vale también con salvedades');
  });

  it('mientras carga mantiene el número anterior', () => {
    const { set, button } = setup();
    set({ loading: true, resultCount: 0 });
    expect(button('Ver 9 sitios')).toBeDefined();
    set({ loading: false, resultCount: 1 });
    expect(button('Ver 1 sitio')).toBeDefined();
    set({ resultCount: null });
    expect(button('Ver resultados')).toBeDefined();
  });

  it('sin resultados avisa y sugiere qué quitar', () => {
    const { fixture, root, button } = setup(undefined, {
      categories: new Set(['pharmacy']),
      activeCount: 1,
      resultCount: 0,
    });
    const removed: string[] = [];
    fixture.componentInstance.categoryToggle.subscribe((category) => removed.push(category));
    expect(root.textContent).toContain('Ningún sitio cumple todo');
    button('Quitar «')?.click();
    expect(removed).toEqual(['pharmacy']);
  });

  it('«Más filtros» pide el catálogo al abrirse y usa el nombre corto', async () => {
    const { fixture, root, button } = setup(undefined, { showStates: true });
    const http = TestBed.inject(HttpTestingController);
    http.expectNone((r) => r.url.endsWith('/dimensions'));
    const more = button('Más filtros')!;
    expect(more.getAttribute('aria-expanded')).toBe('false');
    more.click();
    http
      .expectOne((r) => r.url.endsWith('/dimensions'))
      .flush({
        data: [
          {
            criteria: [
              { key: 'acceso.puerta', prompt: '¿Pasa una silla?', short_label: 'Puerta' },
              { key: 'acceso.aparcamiento', prompt: '¿Hay aparcamiento?' },
              { key: 'acceso.entrada', prompt: '¿Cómo es la entrada?' },
            ],
          },
        ],
      });
    await fixture.whenStable();
    fixture.detectChanges();
    const extra = root.querySelector('#more-filters')!.textContent;
    expect(more.getAttribute('aria-expanded')).toBe('true');
    expect(extra).toContain('Puerta');
    expect(extra).toContain('¿Hay aparcamiento?');
    expect(extra).not.toContain('¿Cómo es la entrada?');
    expect(extra).toContain('Estado general del sitio');
    expect(
      [...root.querySelectorAll('#more-filters label')]
        .find((label) => label.textContent?.includes('Solo datos confirmados'))
        ?.querySelector('input')?.disabled,
    ).toBe(true);
  });
});
