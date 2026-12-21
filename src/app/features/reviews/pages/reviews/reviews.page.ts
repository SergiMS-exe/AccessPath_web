import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { RouterLink } from '@angular/router';

import { ReviewsStore } from '../../data-access/reviews.store';
import { MobileHeader } from '../../../../core/layout/mobile-header/mobile-header';
import { Icon } from '../../../../shared/ui/icon/icon';
import { EmptyState } from '../../../../shared/ui/empty-state/empty-state';
import { shortDate } from '../../../../shared/domain/format';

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
    <app-mobile-header title="Mis valoraciones" [subtitle]="countLabel()" />

    <div class="mx-auto w-full max-w-page px-4 pb-12 lg:px-8 lg:py-8">
      <header class="mb-6 hidden items-end justify-between gap-4 lg:flex">
        <div>
          <h1 class="text-[28px] font-semibold tracking-tight text-ink">Mis valoraciones</h1>
          <p class="mt-1 text-[14px] text-ink-2">
            Los sitios en los que has aportado información de accesibilidad.
          </p>
        </div>
        <span
          class="rounded-full bg-surface px-3 py-1.5 text-[12px] font-semibold text-ink-2 shadow-e1"
        >
          {{ countLabel() }}
        </span>
      </header>

      @if (items().length === 0) {
        <app-empty-state
          icon="rate_review"
          title="Aún no has valorado ningún sitio"
          description="Abre un lugar en el mapa y contesta alguna pregunta. No hace falta responder todo: cada dato suma."
        >
          <a
            routerLink="/mapa"
            class="mt-3 inline-flex min-h-11 items-center gap-2 rounded-xl bg-primary px-4 text-[13px] font-semibold text-on-primary shadow-e1"
          >
            <app-icon name="map" [size]="18" /> Explorar el mapa
          </a>
        </app-empty-state>
      } @else {
        <ul class="flex flex-col gap-3">
          @for (item of items(); track item.placeId) {
            <li>
              <a
                [routerLink]="['/lugares', item.placeId]"
                class="flex items-center gap-4 rounded-2xl bg-surface p-4 transition-colors hover:bg-surface-variant"
              >
                <span
                  class="grid size-11 flex-none place-items-center rounded-xl bg-surface-variant text-ink-2"
                  aria-hidden="true"
                >
                  <app-icon name="star" [size]="23" />
                </span>
                <span class="min-w-0 flex-1">
                  <span class="block truncate text-[15px] font-semibold text-ink">{{
                    item.name
                  }}</span>
                  <span class="mt-0.5 block truncate text-[12px] text-ink-2">{{
                    item.address || 'Dirección no disponible'
                  }}</span>
                  <span class="mt-1 block text-[11px] text-ink-3"
                    >Valorado el {{ shortDate(item.ratedAt) }}</span
                  >
                </span>
                <app-icon name="chevron_right" [size]="20" class="text-ink-3" />
              </a>
            </li>
          }
        </ul>

        <div class="mt-6 flex justify-center">
          <button
            type="button"
            class="min-h-10 rounded-xl px-4 text-[13px] text-ink-3 hover:bg-surface-variant"
            (click)="reviews.clear()"
          >
            Borrar historial local
          </button>
        </div>
      }
    </div>
  `,
})
export class ReviewsPage {
  protected readonly reviews = inject(ReviewsStore);
  protected readonly items = this.reviews.items;
  protected readonly shortDate = shortDate;
  protected readonly countLabel = computed(() => {
    const count = this.items().length;
    return `${count} ${count === 1 ? 'valoración' : 'valoraciones'}`;
  });
}
