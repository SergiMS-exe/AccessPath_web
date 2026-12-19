import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { RouterLink } from '@angular/router';

import { ProfileStore } from '../../data-access/profile.store';
import { MobileHeader } from '../../../../core/layout/mobile-header/mobile-header';
import { Button } from '../../../../shared/ui/button/button';
import { Icon } from '../../../../shared/ui/icon/icon';
import { delayedLoading } from '../../../../shared/ui/skeleton/loading-state';
import { Skeleton } from '../../../../shared/ui/skeleton/skeleton';
import { FUNCTIONAL_NEEDS } from '../../../places';

/**
 * Perfil funcional opt-in, 1:1 con `ProfileScreen.kt`: propósito explícito,
 * necesidades apiladas, consentimiento a la vista, guardar y borrar.
 */
@Component({
  selector: 'app-profile-page',
  imports: [RouterLink, MobileHeader, Button, Icon, Skeleton],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <p class="sr-only" role="status" aria-live="polite" aria-atomic="true">
      {{ loadingStatus() }}
    </p>
    <app-mobile-header title="Mi perfil de accesibilidad" [back]="true" />

    <div
      class="mx-auto w-full max-w-2xl px-4 pb-12 lg:px-6 lg:py-8"
      [attr.aria-busy]="store.loading() || loadingSkeleton() ? 'true' : 'false'"
    >
      <header class="mb-5 hidden lg:block">
        <h1 class="text-[28px] font-bold tracking-tight text-ink">Mi perfil de accesibilidad</h1>
        <p class="mt-1 text-[14px] text-ink-2">
          Opcional. Nos ayuda a preguntarte primero lo que más te afecta.
        </p>
      </header>

      @if (store.loading() || loadingSkeleton()) {
        <div
          class="transition-opacity duration-150"
          [class.opacity-0]="!loadingSkeleton()"
          [class.ap-skeleton-group]="loadingSkeleton()"
          aria-hidden="true"
        >
          <div class="rounded-2xl bg-surface-variant p-4">
            <app-skeleton class="h-5 w-48 rounded-md"></app-skeleton>
            <div class="mt-2.5 space-y-2">
              <app-skeleton class="h-3 w-full rounded-md"></app-skeleton>
              <app-skeleton class="h-3 w-full rounded-md"></app-skeleton>
              <app-skeleton class="h-3 w-3/4 rounded-md"></app-skeleton>
            </div>
          </div>

          <app-skeleton class="mt-5 h-5 w-40 rounded-md"></app-skeleton>

          <div class="mt-3 flex flex-col gap-2.5">
            @for (need of needs; track need.key) {
              <div
                class="flex min-h-14 w-full items-center rounded-2xl bg-surface px-4 py-2.5 shadow-e1"
              >
                <div class="min-w-0 flex-1">
                  <app-skeleton class="h-4 w-1/2 rounded-md"></app-skeleton>
                  <app-skeleton class="mt-1.5 h-3 w-2/3 rounded-md"></app-skeleton>
                </div>
              </div>
            }
          </div>

          <div class="mt-5 space-y-2">
            <app-skeleton class="h-3 w-full rounded-md"></app-skeleton>
            <app-skeleton class="h-3 w-4/5 rounded-md"></app-skeleton>
          </div>

          <app-skeleton class="mt-3 block h-14 w-full rounded-xl"></app-skeleton>
        </div>
      } @else {
        <div class="rounded-2xl bg-surface-variant p-4">
          <h2 class="text-[15px] font-semibold text-ink">¿Para qué sirve esto?</h2>
          <p class="mt-1.5 text-[13px] leading-relaxed text-ink-2">
            Si nos cuentas qué necesidades tienes, te haremos primero las preguntas que más te
            afectan y podrás ver de un vistazo lo que te importa. Es totalmente opcional: sin
            perfil, la app funciona igual. No es un diagnóstico y puedes borrarlo cuando quieras.
          </p>
        </div>

        <h2 class="mt-5 text-[16px] font-bold text-ink">Mis necesidades</h2>

        <div class="mt-3 flex flex-col gap-2.5" role="group" aria-label="Mis necesidades">
          @for (need of needs; track need.key) {
            <button
              type="button"
              class="flex min-h-14 w-full items-center justify-between gap-3 rounded-2xl px-4 py-2.5 text-left shadow-e1 transition-colors"
              [class]="
                store.selectedNeeds().has(need.key)
                  ? 'bg-primary/12 text-primary'
                  : 'bg-surface text-ink hover:bg-surface-variant'
              "
              [attr.aria-pressed]="store.selectedNeeds().has(need.key)"
              (click)="store.toggle(need.key)"
            >
              <span class="min-w-0">
                <span
                  class="block text-[15px] leading-tight"
                  [class.font-semibold]="store.selectedNeeds().has(need.key)"
                  >{{ need.label }}</span
                >
                <span class="mt-0.5 block text-[11px] leading-snug text-ink-3">{{
                  need.description
                }}</span>
              </span>
              @if (store.selectedNeeds().has(need.key)) {
                <app-icon name="check" [size]="22" label="Seleccionado" />
              }
            </button>
          }
        </div>

        @if (store.error()) {
          <p class="mt-4 rounded-xl bg-error/10 px-4 py-2.5 text-[13px] text-error" role="alert">
            {{ store.error() }}
          </p>
        }

        @if (store.saved()) {
          <p class="mt-4 flex items-center gap-2 text-[13px] text-ink-2">
            <app-icon name="check" [size]="18" class="text-success" />
            Perfil guardado
          </p>
        }

        <p class="mt-5 text-[11px] leading-relaxed text-ink-3">
          Al guardar aceptas que AccessPath use estas necesidades solo para personalizar preguntas y
          filtros. Nunca se muestran a otros usuarios ni se usan para otra cosa.
        </p>

        <div class="mt-3">
          <app-button
            size="lg"
            [block]="true"
            [loading]="store.saving()"
            [disabled]="store.selectedNeeds().size === 0"
            (click)="store.save()"
            >Guardar y dar consentimiento</app-button
          >
        </div>

        @if (store.hasConsent()) {
          <div class="mt-2 text-center">
            <button
              type="button"
              class="min-h-11 rounded-xl px-4 text-[13px] text-error hover:bg-error/8"
              [disabled]="store.saving()"
              (click)="store.remove()"
            >
              Borrar mi perfil y retirar el consentimiento
            </button>
          </div>
        }

        <p class="mt-6 text-center text-[11px] text-ink-3">
          <a routerLink="/ajustes" class="text-primary hover:underline">Volver a configuración</a>
        </p>
      }
    </div>
  `,
})
export class ProfilePage {
  protected readonly store = inject(ProfileStore);
  protected readonly needs = FUNCTIONAL_NEEDS;
  protected readonly loadingSkeleton = delayedLoading(() => this.store.loading());
  protected readonly loadingStatus = computed(() =>
    this.store.loading() || this.loadingSkeleton()
      ? 'Cargando perfil de accesibilidad…'
      : 'Perfil de accesibilidad cargado',
  );

  constructor() {
    void this.store.load();
  }
}
