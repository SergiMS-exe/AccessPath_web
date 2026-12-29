import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { Router, RouterLink } from '@angular/router';

import { AuthStore } from '../../../../core/auth/auth.store';
import { SeoService } from '../../../../core/seo/seo.service';
import { ThemeService } from '../../../../core/config/theme.service';
import { Icon } from '../../../../shared/ui/icon/icon';
import { LegalNav } from '../../../../shared/ui/legal-nav/legal-nav';
import { Logo } from '../../../../shared/ui/logo/logo';
import { FUNCTIONAL_NEEDS, PlacePin } from '../../../places';

type DemoTab = 'aspectos' | 'comentario' | 'foto';

/**
 * Landing publica del proyecto. Un solo objetivo: explorar el mapa. Presenta
 * AccessPath, explica como funciona el semaforo por dimensiones y las tres
 * formas opcionales de aportar (aspectos, comentario y foto), y repite la misma
 * llamada a la accion principal en cada tramo de la pagina.
 */
@Component({
  selector: 'app-landing-page',
  imports: [RouterLink, Icon, Logo, LegalNav, PlacePin],
  changeDetection: ChangeDetectionStrategy.OnPush,
  styles: `
    summary::-webkit-details-marker {
      display: none;
    }
    summary {
      list-style: none;
    }
  `,
  templateUrl: './landing.page.html',
})
export class LandingPage {
  protected readonly auth = inject(AuthStore);
  protected readonly theme = inject(ThemeService);
  private readonly router = inject(Router);
  protected readonly demoTab = signal<DemoTab>('aspectos');
  protected readonly needs = FUNCTIONAL_NEEDS;
  protected readonly selectedNeed = signal('silla');

  constructor() {
    inject(SeoService).set({
      title: 'AccessPath · La accesibilidad de cada sitio, contada por quienes la viven',
      description:
        'Consulta si un lugar es accesible antes de ir: semáforo por dimensiones, valoraciones de la comunidad y perfil de necesidades opcional.',
      path: '/',
    });
  }

  protected enterDemo(): void {
    this.auth.enterDemo();
    void this.router.navigateByUrl('/mapa');
  }
}
