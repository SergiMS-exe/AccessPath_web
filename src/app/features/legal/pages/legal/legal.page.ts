import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute, RouterLink } from '@angular/router';

import { SeoService } from '../../../../core/seo/seo.service';
import { effect } from '@angular/core';
import { map } from 'rxjs';

import { LEGAL_VERSION } from '../../../../core/legal/legal-version';
import { findLegalDoc } from '../../../../core/legal/legal-docs';
import { LegalNav } from '../../../../shared/ui/legal-nav/legal-nav';
import { Logo } from '../../../../shared/ui/logo/logo';

/** Visor de textos legales. Muestra siempre el aviso de borrador. */
@Component({
  selector: 'app-legal-page',
  imports: [RouterLink, Logo, LegalNav],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <main id="contenido" class="mx-auto min-h-dvh w-full max-w-3xl px-5 py-10">
      <a
        routerLink="/"
        class="inline-flex min-h-11 items-center"
        aria-label="AccessPath, ir al inicio"
      >
        <app-logo [markSize]="24" [wordSize]="18" />
      </a>

      @if (doc(); as d) {
        <article class="mt-6">
          <h1 class="text-[28px] font-semibold tracking-tight text-ink">{{ d.title }}</h1>
          <p class="mt-1 text-[14px] text-ink-2">{{ d.summary }}</p>
          <p
            class="mt-4 rounded-xl border border-line bg-surface-variant px-4 py-3 text-[13px] text-ink"
            role="note"
          >
            <strong>Borrador pendiente de revisión legal.</strong> Versión {{ version }}. Los
            apartados marcados con «[PENDIENTE: …]» están por completar por el titular.
          </p>
          @for (s of d.sections; track s.heading) {
            <section class="mt-8" [attr.aria-labelledby]="'h-' + $index">
              <h2 [id]="'h-' + $index" class="text-[18px] font-semibold text-ink">
                {{ s.heading }}
              </h2>
              @for (p of s.paragraphs; track $index) {
                <p class="mt-2 text-[15px] leading-relaxed text-ink-2">{{ p }}</p>
              }
            </section>
          }
        </article>
      } @else {
        <h1 class="mt-6 text-[24px] font-semibold text-ink">Documento no encontrado</h1>
        <p class="mt-2 text-[14px] text-ink-2">Elige uno de los documentos de la lista inferior.</p>
      }

      <div class="mt-12 border-t border-line pt-6"><app-legal-nav /></div>
    </main>
  `,
})
export class LegalPage {
  private readonly slug = toSignal(
    inject(ActivatedRoute).paramMap.pipe(map((p) => p.get('slug'))),
    { initialValue: null },
  );
  protected readonly doc = computed(() => findLegalDoc(this.slug()));
  protected readonly version = LEGAL_VERSION;
  private readonly seo = inject(SeoService);

  constructor() {
    effect(() => {
      const d = this.doc();
      if (d) {
        this.seo.set({
          title: `${d.title} · AccessPath`,
          description: d.summary,
          path: `/legal/${d.slug}`,
        });
      } else {
        this.seo.setNoindex('Documento no encontrado · AccessPath');
      }
    });
  }
}
