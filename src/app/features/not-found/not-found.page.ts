import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';

import { SeoService } from '../../core/seo/seo.service';
import { useResponseStatus } from '../../core/seo/response-status';

/** 404 real: el servidor responde con estado 404 y la página no se indexa. */
@Component({
  selector: 'app-not-found-page',
  imports: [RouterLink],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section class="mx-auto flex min-h-[60dvh] w-full max-w-xl flex-col justify-center px-6 py-16">
      <p class="font-mono text-[13px] text-ink-3">Error 404</p>
      <h1 class="mt-2 text-[28px] font-semibold tracking-tight text-ink">
        No encontramos esta página
      </h1>
      <p class="mt-2 text-[15px] leading-relaxed text-ink-2">
        La dirección no existe o el lugar ya no está disponible. Puedes volver al inicio o buscar un
        sitio en el mapa.
      </p>
      <div class="mt-6 flex flex-wrap gap-3">
        <a
          routerLink="/"
          class="inline-flex min-h-12 items-center rounded-xl bg-primary px-5 text-[14px] font-semibold text-on-primary"
          >Ir al inicio</a
        >
        <a
          routerLink="/mapa"
          class="inline-flex min-h-12 items-center rounded-xl border border-line px-5 text-[14px] font-semibold text-primary"
          >Abrir el mapa</a
        >
      </div>
    </section>
  `,
})
export class NotFoundPage {
  constructor() {
    useResponseStatus().set(404);
    inject(SeoService).setNoindex('Página no encontrada · AccessPath');
  }
}
