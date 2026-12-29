import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';

import { LEGAL_DOCS } from '../../../core/legal/legal-docs';

/** Enlaces a los textos legales (pie de página, registro, ajustes). */
@Component({
  selector: 'app-legal-nav',
  imports: [RouterLink],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <nav aria-label="Información legal" class="flex flex-wrap gap-x-5 gap-y-1 text-[15px]">
      @for (doc of docs; track doc.slug) {
        <a
          [routerLink]="['/legal', doc.slug]"
          class="inline-flex min-h-11 items-center text-ink-2 underline hover:text-ink"
          >{{ doc.title }}</a
        >
      }
      <a
        routerLink="/eliminar-cuenta"
        class="inline-flex min-h-11 items-center text-ink-2 underline hover:text-ink"
        >Cómo eliminar tu cuenta</a
      >
    </nav>
  `,
})
export class LegalNav {
  protected readonly docs = LEGAL_DOCS;
}
