import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { RouterLink } from '@angular/router';

import { ReviewsStore } from '../../data-access/reviews.store';
import { MobileHeader } from '../../../../core/layout/mobile-header/mobile-header';
import { Icon } from '../../../../shared/ui/icon/icon';
import { EmptyState } from '../../../../shared/ui/empty-state/empty-state';
import { dayMonth } from '../../../../shared/domain/format';

/**
 * Mis valoraciones. El backend aún no expone un listado propio de submissions,
 * así que se muestra el historial local de los sitios que has valorado desde
 * este dispositivo (ver plan técnico pendiente).
 */
@Component({
  selector: 'app-reviews-page',
  imports: [RouterLink, MobileHeader, Icon, EmptyState],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <app-mobile-header title="" />

    <div class="mx-auto w-full max-w-[860px] px-4 pb-12 lg:px-8 lg:py-12">
      <header class="mb-6">
        <h1
          class="m-0 text-[30px] font-semibold leading-[1.12] tracking-[-0.03em] text-ink lg:text-[38px]"
        >
          Mis valoraciones
        </h1>
        <p class="mt-2 max-w-[38em] text-[17px] leading-relaxed text-ink-2">
          Si algo ha cambiado, edítalo: el dato vuelve a contar como reciente.
        </p>
      </header>

      @if (items().length === 0) {
        <app-empty-state
          icon="rate_review"
          title="Aún no has valorado ningún sitio"
          description="Abre un lugar en el mapa y contesta alguna pregunta. No hace falta responder todo: cada dato suma."
        >
          <a
            routerLink="/mapa"
            class="mt-3 inline-flex min-h-11 items-center gap-2 rounded-xl bg-primary px-4 text-[15px] font-semibold text-on-primary shadow-e1"
          >
            <app-icon name="map" [size]="18" /> Explorar el mapa
          </a>
        </app-empty-state>
      } @else {
        <ul class="overflow-hidden rounded-xl border border-line bg-surface">
          @for (item of items(); track item.placeId) {
            <li
              class="flex items-center justify-between gap-4 border-t border-line px-4 py-4 first:border-t-0 lg:px-[22px]"
            >
              <span class="min-w-0 flex-1">
                <a
                  [routerLink]="['/lugares', item.placeId]"
                  class="block truncate text-[18px] font-semibold text-ink hover:underline"
                  >{{ item.name }}</a
                >
                <span class="mt-0.5 block text-[16px] leading-snug text-ink-2">
                  {{ dayMonth(item.ratedAt) }}
                  @if (item.address) {
                    · {{ item.address }}
                  }
                </span>
              </span>
              <a
                [routerLink]="['/lugares', item.placeId, 'experiencia']"
                class="inline-flex min-h-12 flex-none items-center text-[17px] text-primary underline underline-offset-4"
                >Editar</a
              >
            </li>
          }
        </ul>

        <div class="mt-6">
          <button
            type="button"
            class="inline-flex min-h-12 items-center text-[17px] text-error underline underline-offset-4"
            (click)="reviews.clear()"
          >
            Borrar el historial de este navegador
          </button>
        </div>
      }
    </div>
  `,
})
export class ReviewsPage {
  protected readonly reviews = inject(ReviewsStore);
  protected readonly items = this.reviews.items;
  protected readonly dayMonth = dayMonth;
  protected readonly countLabel = computed(() => {
    const count = this.items().length;
    return `${count} ${count === 1 ? 'valoración' : 'valoraciones'}`;
  });
}
