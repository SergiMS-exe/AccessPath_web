import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { vi } from 'vitest';

import { AuthStore } from '../../../../core/auth/auth.store';
import { LandingPage } from './landing.page';

describe('LandingPage', () => {
  beforeEach(async () => {
    localStorage.clear();
    await TestBed.configureTestingModule({
      imports: [LandingPage],
      providers: [provideHttpClient(), provideHttpClientTesting(), provideRouter([])],
    }).compileComponents();
  });

  it('muestra la propuesta del proyecto y enlaza a la web app', async () => {
    const fixture = TestBed.createComponent(LandingPage);
    await fixture.whenStable();
    const compiled = fixture.nativeElement as HTMLElement;

    expect(compiled.querySelector('h1')?.textContent).toContain('accesibles');
    const links = Array.from(compiled.querySelectorAll('a')).map((link) =>
      link.getAttribute('href'),
    );
    expect(links).toContain('/mapa');
    expect(links).toContain('/auth');
    expect(compiled.textContent).toContain('Tres formas de ayudar');
    expect(compiled.textContent).toContain('Ninguna es obligatoria');
  });

  it('cambia entre las tres formas opcionales de aportar', async () => {
    const fixture = TestBed.createComponent(LandingPage);
    await fixture.whenStable();
    const compiled = fixture.nativeElement as HTMLElement;
    const tabs = Array.from(compiled.querySelectorAll<HTMLButtonElement>('[role="tab"]'));
    expect(tabs).toHaveLength(3);

    tabs[1].click();
    fixture.detectChanges();
    expect(tabs[1].getAttribute('aria-selected')).toBe('true');
    expect(compiled.textContent).toContain('Comentario (opcional)');

    tabs[2].click();
    fixture.detectChanges();
    expect(compiled.textContent).toContain('Foto (opcional)');
  });

  it('activa la sesion demo desde el boton de probar sin cuenta', async () => {
    const fixture = TestBed.createComponent(LandingPage);
    await fixture.whenStable();
    const router = TestBed.inject(Router);
    const auth = TestBed.inject(AuthStore);
    const navigate = vi.spyOn(router, 'navigateByUrl').mockResolvedValue(true);

    const compiled = fixture.nativeElement as HTMLElement;
    const demoButton = Array.from(compiled.querySelectorAll('button')).find((button) =>
      button.textContent?.includes('Probar demo sin cuenta'),
    );
    expect(demoButton).toBeTruthy();
    demoButton!.click();

    expect(auth.isDemo()).toBe(true);
    expect(navigate).toHaveBeenCalledWith('/mapa');
  });
});
