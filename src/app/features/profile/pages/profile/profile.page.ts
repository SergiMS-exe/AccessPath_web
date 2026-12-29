import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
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
    <app-mobile-header title="" [back]="true" />

    <div
      class="mx-auto w-full max-w-[760px] px-4 pb-12 pt-2 lg:px-8 lg:py-12"
      [attr.aria-busy]="store.loading() || loadingSkeleton() ? 'true' : 'false'"
    >
      <header class="mb-6">
        <h1
          class="m-0 text-[30px] font-semibold leading-[1.12] tracking-[-0.03em] text-ink lg:text-[38px]"
        >
          Perfil de accesibilidad
        </h1>
        <p class="m-0 mt-2 max-w-[38em] text-[17px] leading-relaxed text-ink-2">
          Marca lo que te afecta. Te haremos antes esas preguntas y verás qué sitios encajan
          contigo. Es opcional y no es un diagnóstico.
        </p>
      </header>

      @if (store.loading() || loadingSkeleton()) {
        <div
          class="transition-opacity duration-150"
          [class.opacity-0]="!loadingSkeleton()"
          [class.ap-skeleton-group]="loadingSkeleton()"
          aria-hidden="true"
        >
          <div class="flex flex-col gap-2.5">
            @for (need of needs; track need.key) {
              <div class="flex min-h-[64px] items-center rounded-xl bg-surface px-4 py-3">
                <div class="min-w-0 flex-1">
                  <app-skeleton class="h-4 w-1/2 rounded-md"></app-skeleton>
                  <app-skeleton class="mt-1.5 h-3 w-2/3 rounded-md"></app-skeleton>
                </div>
              </div>
            }
          </div>

          <div class="mt-6 space-y-2">
            <app-skeleton class="h-3 w-full rounded-md"></app-skeleton>
            <app-skeleton class="h-3 w-4/5 rounded-md"></app-skeleton>
          </div>

          <app-skeleton class="mt-4 block h-14 w-64 rounded-xl"></app-skeleton>
        </div>
      } @else {
        <fieldset class="m-0 p-0">
          <legend class="sr-only">Mis necesidades</legend>
          <div class="overflow-hidden rounded-xl border border-line bg-surface">
            @for (need of needs; track need.key) {
              <label
                class="flex min-h-[64px] cursor-pointer items-center gap-4 border-t border-line px-4 py-3.5 transition-colors first:border-t-0 hover:bg-surface-variant lg:px-[22px]"
              >
                <input
                  type="checkbox"
                  class="size-6 flex-none accent-[var(--ap-primary)]"
                  [checked]="store.selectedNeeds().has(need.key)"
                  (change)="store.toggle(need.key)"
                />
                <span class="min-w-0">
                  <span class="block text-[18px] font-semibold leading-snug text-ink">{{
                    need.label
                  }}</span>
                  <span class="block text-[16px] leading-snug text-ink-2">{{
                    need.description
                  }}</span>
                </span>
              </label>
            }
          </div>
        </fieldset>

        <a
          routerLink="/perfil/prioridades"
          class="mt-3 inline-flex min-h-11 items-center self-start text-[17px] text-primary underline underline-offset-4"
          >Ajustar qué es imprescindible</a
        >

        @if (store.error()) {
          <p class="mt-4 rounded-xl bg-error/10 px-4 py-2.5 text-[15px] text-error" role="alert">
            {{ store.error() }}
          </p>
        }

        @if (store.saved()) {
          <p class="mt-4 flex items-center gap-2 text-[15px] text-ink-2">
            <app-icon name="check" [size]="18" class="text-success" />
            Perfil guardado
          </p>
        }

        <section class="mt-6 max-w-[40em]" aria-labelledby="consent-h">
          <h2
            id="consent-h"
            class="m-0 text-[21px] font-semibold leading-tight text-ink lg:text-[24px]"
          >
            Antes de guardar: cómo usamos este perfil
          </h2>
          <ul class="mt-3 list-disc space-y-1.5 pl-5 text-[17px] leading-relaxed text-ink-2">
            <li>
              <strong>Qué es:</strong> las necesidades que eliges pueden revelar información sobre
              tu salud. La ley las considera datos especialmente protegidos y solo las tratamos si
              nos das tu consentimiento explícito.
            </li>
            <li>
              <strong>Para qué:</strong> únicamente para elegir qué preguntas te hacemos y
              personalizar lo que ves. Nunca se muestran a otras personas, no se envían en
              direcciones web ni se usan para publicidad.
            </li>
            <li>
              <strong>Retirada:</strong> puedes borrar tu perfil y retirar el consentimiento cuando
              quieras desde esta pantalla; se borran las necesidades al instante.
            </li>
            <li>
              Es opcional: puedes usar AccessPath sin perfil. Más información en la
              <a routerLink="/legal/privacidad" class="font-medium text-primary underline"
                >política de privacidad</a
              >.
            </li>
          </ul>
          @if (!store.hasConsent()) {
            <label class="mt-3 flex min-h-11 items-start gap-3 text-[17px] leading-snug text-ink">
              <input
                type="checkbox"
                class="mt-1 size-5 flex-none accent-[var(--ap-primary)]"
                [checked]="consent()"
                (change)="consent.set($any($event.target).checked)"
              />
              <span
                >Doy mi consentimiento explícito para tratar mi perfil de accesibilidad con esta
                finalidad.</span
              >
            </label>
          }
        </section>

        <div class="mt-6 flex flex-wrap items-center gap-x-7 gap-y-3">
          <app-button
            size="lg"
            [loading]="store.saving()"
            [disabled]="store.selectedNeeds().size === 0 || (!store.hasConsent() && !consent())"
            (click)="store.save()"
            >Guardar y dar consentimiento</app-button
          >
          @if (store.hasConsent()) {
            <button
              type="button"
              class="min-h-12 text-[17px] text-error underline underline-offset-4 disabled:opacity-50"
              [disabled]="store.saving()"
              (click)="store.remove()"
            >
              Borrar mi perfil y retirar el consentimiento
            </button>
          }
        </div>

        <p class="mt-6 text-[15px] text-ink-3">
          <a routerLink="/ajustes" class="text-primary hover:underline">Volver a configuración</a>
        </p>
      }
    </div>
  `,
})
export class ProfilePage {
  protected readonly store = inject(ProfileStore);
  protected readonly needs = FUNCTIONAL_NEEDS;
  protected readonly consent = signal(false);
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
