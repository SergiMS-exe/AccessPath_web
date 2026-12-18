import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { RouterLink } from '@angular/router';

import { AuthStore } from '../../../../core/auth/auth.store';
import { SavedStore } from '../../../saved';
import { ReviewsStore } from '../../../reviews';
import { ProfileStore } from '../../../profile';
import { Icon } from '../../../../shared/ui/icon/icon';
import {
  AccessibilityChip,
  AccessibilityLegend,
  PLACE_CATEGORY_META,
  type Place,
} from '../../../places';

/** Inicio de escritorio: resumen personal, accesos rápidos y actividad. */
@Component({
  selector: 'app-home-page',
  imports: [RouterLink, Icon, AccessibilityChip, AccessibilityLegend],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="mx-auto w-full max-w-page px-4 py-6 lg:px-8 lg:py-8">
      <header class="mb-6 flex flex-wrap items-end justify-between gap-4">
        <div>
          <p class="text-[13px] font-medium text-ink-3">Tu espacio de accesibilidad</p>
          <h1 class="mt-1 text-[30px] font-bold tracking-tight text-ink">
            Hola, {{ auth.displayName() || 'Invitado' }}
          </h1>
          <p class="mt-1 text-[14px] text-ink-2">
            Esto es lo que tienes guardado y lo que has aportado a la comunidad.
          </p>
        </div>
        <a
          routerLink="/mapa"
          class="inline-flex min-h-11 items-center gap-2 rounded-xl bg-primary px-4 text-[13px] font-semibold text-on-primary shadow-e1 hover:brightness-110"
        >
          <app-icon name="map" [size]="18" /> Abrir el mapa
        </a>
      </header>

      <section class="grid gap-3 sm:grid-cols-3" aria-label="Resumen">
        <a
          routerLink="/guardados"
          class="rounded-2xl bg-surface p-5 shadow-e1 transition-shadow hover:shadow-e2"
        >
          <span class="grid size-10 place-items-center rounded-xl bg-primary/10 text-primary">
            <app-icon name="bookmark" [size]="22" />
          </span>
          <p class="mt-4 text-[26px] font-bold leading-none text-ink">{{ saved.count() }}</p>
          <p class="mt-1 text-[13px] text-ink-2">Sitios guardados</p>
        </a>
        <a
          routerLink="/mis-valoraciones"
          class="rounded-2xl bg-surface p-5 shadow-e1 transition-shadow hover:shadow-e2"
        >
          <span class="grid size-10 place-items-center rounded-xl bg-primary/10 text-primary">
            <app-icon name="star" [size]="22" />
          </span>
          <p class="mt-4 text-[26px] font-bold leading-none text-ink">
            {{ reviews.items().length }}
          </p>
          <p class="mt-1 text-[13px] text-ink-2">Valoraciones recientes</p>
        </a>
        <a
          routerLink="/perfil"
          class="rounded-2xl bg-surface p-5 shadow-e1 transition-shadow hover:shadow-e2"
        >
          <span class="grid size-10 place-items-center rounded-xl bg-primary/10 text-primary">
            <app-icon name="accessibility_new" [size]="22" />
          </span>
          <p class="mt-4 text-[26px] font-bold leading-none text-ink">
            {{ profile.selectedNeeds().size }}
          </p>
          <p class="mt-1 text-[13px] text-ink-2">Necesidades en tu perfil</p>
        </a>
      </section>

      <div class="mt-6 grid gap-6 lg:grid-cols-[1.4fr_1fr]">
        <section>
          <div class="mb-3 flex items-center justify-between">
            <h2 class="text-[17px] font-bold text-ink">Guardados recientes</h2>
            <a
              routerLink="/guardados"
              class="rounded-lg px-2 py-1 text-[13px] font-semibold text-primary hover:bg-primary/6"
              >Ver todos</a
            >
          </div>

          @if (saved.places().length === 0) {
            <div
              class="rounded-2xl border border-dashed border-line bg-surface px-6 py-10 text-center"
            >
              <span
                class="mx-auto grid size-12 place-items-center rounded-full bg-surface-variant text-ink-3"
              >
                <app-icon name="bookmark_border" [size]="24" />
              </span>
              <h3 class="mt-3 text-[15px] font-semibold text-ink">Tu lista está vacía</h3>
              <p class="mx-auto mt-1 max-w-sm text-[13px] leading-relaxed text-ink-3">
                Abre un lugar en el mapa, entra en su detalle y pulsa el marcador para guardarlo.
              </p>
              <a
                routerLink="/mapa"
                class="mt-4 inline-flex min-h-10 items-center gap-2 rounded-xl bg-primary px-4 text-[13px] font-semibold text-on-primary"
              >
                <app-icon name="explore" [size]="18" /> Explorar el mapa
              </a>
            </div>
          } @else {
            <ul class="flex flex-col gap-2.5">
              @for (place of recentSaved(); track place.id) {
                <li>
                  <a
                    [routerLink]="['/lugares', place.id]"
                    class="flex items-center gap-3 rounded-2xl bg-surface p-4 shadow-e1 transition-shadow hover:shadow-e2"
                  >
                    <span
                      class="grid size-11 flex-none place-items-center rounded-xl bg-primary/10 text-primary"
                    >
                      <app-icon [name]="categoryIcon(place)" [size]="22" />
                    </span>
                    <span class="min-w-0 flex-1">
                      <span class="block truncate text-[14px] font-semibold text-ink">{{
                        place.name
                      }}</span>
                      <span class="block truncate text-[12px] text-ink-2">{{ place.address }}</span>
                    </span>
                    <app-accessibility-chip [state]="place.overallState" />
                  </a>
                </li>
              }
            </ul>
          }
        </section>

        <div class="flex flex-col gap-4">
          <section class="rounded-2xl bg-primary p-5 text-on-primary shadow-e2">
            <div class="flex items-center gap-2">
              <app-icon name="tips_and_updates" [size]="22" />
              <h2 class="text-[15px] font-semibold">Cómo funciona el semáforo</h2>
            </div>
            <p class="mt-2 text-[13px] leading-relaxed text-on-primary/80">
              Verde: accesible. Naranja: con salvedades. Rojo: no accesible. Gris: sin datos. El
              estado global es siempre el peor resultado con datos; nunca una media.
            </p>
            <div class="mt-3 rounded-xl bg-on-primary/10 p-3">
              <app-accessibility-legend [inverse]="true" />
            </div>
          </section>

          <section class="rounded-2xl bg-surface p-5 shadow-e1">
            <h2 class="text-[15px] font-semibold text-ink">Atajos</h2>
            <div class="mt-3 flex flex-col gap-1">
              <a
                routerLink="/mis-valoraciones"
                class="flex min-h-10 items-center gap-2 rounded-xl px-2 text-[13px] text-ink-2 hover:bg-surface-variant"
              >
                <app-icon name="star" [size]="18" /> Ver mis valoraciones
              </a>
              <a
                routerLink="/perfil"
                class="flex min-h-10 items-center gap-2 rounded-xl px-2 text-[13px] text-ink-2 hover:bg-surface-variant"
              >
                <app-icon name="accessibility_new" [size]="18" /> Editar mi perfil funcional
              </a>
              <a
                routerLink="/ajustes"
                class="flex min-h-10 items-center gap-2 rounded-xl px-2 text-[13px] text-ink-2 hover:bg-surface-variant"
              >
                <app-icon name="settings" [size]="18" /> Configuración
              </a>
            </div>
          </section>

          @if (auth.isDemo()) {
            <p class="rounded-xl bg-warning/12 px-4 py-3 text-[12px] leading-relaxed text-warning">
              Estás en modo demo: no hay servidor conectado. Los sitios y valoraciones se guardan
              solo en este navegador.
            </p>
          }
        </div>
      </div>
    </div>
  `,
})
export class HomePage {
  protected readonly auth = inject(AuthStore);
  protected readonly saved = inject(SavedStore);
  protected readonly reviews = inject(ReviewsStore);
  protected readonly profile = inject(ProfileStore);

  protected readonly recentSaved = computed(() => this.saved.places().slice(0, 4));

  constructor() {
    void this.saved.refresh();
    void this.profile.load();
  }

  protected categoryIcon(place: Place): string {
    return PLACE_CATEGORY_META[place.category].icon;
  }
}
