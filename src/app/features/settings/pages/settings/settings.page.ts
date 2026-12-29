import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { Router, RouterLink } from '@angular/router';

import { AuthStore } from '../../../../core/auth/auth.store';
import { apiErrorMessage } from '../../../../core/http/api-error';
import { ThemeService } from '../../../../core/config/theme.service';
import { SavedStore } from '../../../saved';
import { MobileHeader } from '../../../../core/layout/mobile-header/mobile-header';
import { Icon } from '../../../../shared/ui/icon/icon';
import { Switch } from '../../../../shared/ui/switch/switch';
import { LegalNav } from '../../../../shared/ui/legal-nav/legal-nav';

/** Ajustes: cuenta, accesibilidad, datos y estado de la conexión. */
@Component({
  selector: 'app-settings-page',
  imports: [RouterLink, MobileHeader, Icon, Switch, LegalNav],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <app-mobile-header title="" />

    <div class="mx-auto w-full max-w-[760px] px-4 pb-12 pt-2 lg:px-8 lg:py-12">
      <h1
        class="m-0 text-[30px] font-semibold leading-[1.12] tracking-[-0.03em] text-ink lg:text-[38px]"
      >
        Configuración
      </h1>

      <div class="mt-6 flex flex-col gap-8">
        <section aria-labelledby="account-h">
          <h2
            id="account-h"
            class="m-0 text-[21px] font-semibold leading-tight text-ink lg:text-[24px]"
          >
            Cuenta
          </h2>
          <div class="mt-3 overflow-hidden rounded-xl border border-line bg-surface">
            @if (auth.isAuthenticated()) {
              <div class="flex min-h-16 items-center justify-between gap-4 px-4 py-3 lg:px-[22px]">
                <span class="min-w-0 flex-1">
                  <span class="block truncate text-[18px] font-medium text-ink">{{
                    auth.displayName()
                  }}</span>
                  <span class="block truncate text-[16px] text-ink-2">
                    {{
                      auth.isDemo() ? 'Sesión de demostración (sin servidor)' : auth.user()?.email
                    }}
                  </span>
                </span>
                <button
                  type="button"
                  class="inline-flex min-h-12 flex-none items-center text-[17px] text-primary underline underline-offset-4"
                  (click)="logout()"
                >
                  Cerrar sesión
                </button>
              </div>
            } @else {
              <div class="flex min-h-16 items-center justify-between gap-4 px-4 py-3 lg:px-[22px]">
                <p class="m-0 text-[16px] text-ink-2">Inicia sesión para sincronizar tus sitios.</p>
                <a
                  routerLink="/auth"
                  class="inline-flex min-h-12 flex-none items-center text-[17px] text-primary underline underline-offset-4"
                  >Entrar</a
                >
              </div>
            }

            @if (auth.isAuthenticated() && !auth.isDemo()) {
              <a
                routerLink="/ajustes/seguridad"
                class="flex min-h-16 items-center justify-between gap-4 border-t border-line px-4 py-3 transition-colors hover:bg-surface-variant lg:px-[22px]"
              >
                <span class="min-w-0 flex-1">
                  <span class="block text-[18px] font-medium text-ink">Seguridad</span>
                  <span class="block text-[16px] text-ink-2"
                    >Contraseña, correo y sesiones abiertas</span
                  >
                </span>
                <app-icon name="chevron_right" [size]="22" class="text-ink-3" />
              </a>
            }
          </div>
        </section>

        <section aria-labelledby="access-h">
          <h2
            id="access-h"
            class="m-0 text-[21px] font-semibold leading-tight text-ink lg:text-[24px]"
          >
            Accesibilidad
          </h2>
          <div class="mt-3 overflow-hidden rounded-xl border border-line bg-surface">
            <a
              routerLink="/perfil"
              class="flex min-h-16 items-center justify-between gap-4 px-4 py-3 transition-colors hover:bg-surface-variant lg:px-[22px]"
            >
              <span class="min-w-0 flex-1">
                <span class="block text-[18px] font-medium text-ink">Perfil de accesibilidad</span>
                <span class="block text-[16px] text-ink-2"
                  >Elige qué necesidades te importan. Es opcional, editable y borrable cuando
                  quieras.</span
                >
              </span>
              <app-icon name="chevron_right" [size]="22" class="text-ink-3" />
            </a>
            <a
              routerLink="/perfil/prioridades"
              class="flex min-h-16 items-center justify-between gap-4 border-t border-line px-4 py-3 transition-colors hover:bg-surface-variant lg:px-[22px]"
            >
              <span class="min-w-0 flex-1">
                <span class="block text-[18px] font-medium text-ink">Mis prioridades</span>
                <span class="block text-[16px] text-ink-2"
                  >Qué es imprescindible, preferible o no te afecta</span
                >
              </span>
              <app-icon name="chevron_right" [size]="22" class="text-ink-3" />
            </a>
            <div
              class="flex min-h-16 items-center justify-between gap-4 border-t border-line px-4 py-3 lg:px-[22px]"
            >
              <span class="min-w-0 flex-1">
                <span class="block text-[18px] font-medium text-ink">Modo oscuro</span>
                <span class="block text-[16px] text-ink-2">Se guarda en este navegador</span>
              </span>
              <app-switch
                [checked]="theme.dark()"
                label="Modo oscuro"
                (checkedChange)="theme.setDark($event)"
              />
            </div>
          </div>
        </section>

        <section aria-labelledby="data-h">
          <h2
            id="data-h"
            class="m-0 text-[21px] font-semibold leading-tight text-ink lg:text-[24px]"
          >
            Tus datos
          </h2>
          <div class="mt-3 overflow-hidden rounded-xl border border-line bg-surface">
            @if (auth.isAuthenticated() && !auth.isDemo()) {
              <button
                type="button"
                class="flex min-h-16 w-full items-center justify-between gap-4 px-4 py-3 text-left transition-colors hover:bg-surface-variant lg:px-[22px]"
                (click)="download()"
              >
                <span class="min-w-0 flex-1">
                  <span class="block text-[18px] font-medium text-ink">Descargar mis datos</span>
                  <span class="block text-[16px] text-ink-2"
                    >Un archivo JSON con todo lo que guardamos</span
                  >
                </span>
                <app-icon name="download" [size]="22" class="text-ink-2" />
              </button>
              <a
                routerLink="/ajustes/eliminar-cuenta"
                class="flex min-h-16 items-center justify-between gap-4 border-t border-line px-4 py-3 transition-colors hover:bg-surface-variant lg:px-[22px]"
              >
                <span class="min-w-0 flex-1">
                  <span class="block text-[18px] font-medium text-error">Eliminar mi cuenta</span>
                  <span class="block text-[16px] text-ink-2"
                    >Borra la cuenta, los comentarios y las fotos</span
                  >
                </span>
                <app-icon name="chevron_right" [size]="22" class="text-ink-3" />
              </a>
            }
            @if (exportError()) {
              <p class="px-4 py-2 text-[15px] text-error" role="alert">{{ exportError() }}</p>
            }
            <a
              routerLink="/guardados"
              class="flex min-h-16 items-center justify-between gap-4 border-t border-line px-4 py-3 transition-colors hover:bg-surface-variant lg:px-[22px]"
            >
              <span class="min-w-0 flex-1">
                <span class="block text-[18px] font-medium text-ink">Sitios guardados</span>
                <span class="block text-[16px] text-ink-2"
                  >{{ saved.count() }} sitios en este dispositivo o cuenta.</span
                >
              </span>
              <app-icon name="chevron_right" [size]="22" class="text-ink-3" />
            </a>
          </div>
        </section>

        @if (auth.user()?.aliasNeedsReview) {
          <section class="rounded-xl border border-line bg-surface p-4" aria-labelledby="alias-h">
            <h2 id="alias-h" class="m-0 text-[18px] font-semibold text-ink">
              Revisa tu alias público
            </h2>
            <p class="mt-1 text-[16px] text-ink-2">
              Tu alias actual («{{ auth.user()?.username }}») se creó a partir de tu correo y es
              visible junto a tus comentarios. Puedes cambiarlo por otro; no lo cambiaremos
              nosotros.
            </p>
            <form class="mt-3 flex flex-wrap items-end gap-2" (submit)="saveAlias($event)">
              <label class="flex min-w-[12rem] flex-1 flex-col text-[15px] text-ink-2">
                Nuevo alias
                <input
                  class="mt-1 min-h-12 rounded-xl border border-line bg-surface px-3 text-[16px] text-ink"
                  [value]="alias()"
                  (input)="alias.set($any($event.target).value)"
                  maxlength="40"
                  autocomplete="nickname"
                />
              </label>
              <button
                type="submit"
                class="min-h-12 rounded-[10px] bg-primary px-4 text-[16px] font-medium text-on-primary"
              >
                Guardar alias
              </button>
            </form>
            @if (aliasMsg()) {
              <p class="mt-2 text-[15px] text-ink" role="status">{{ aliasMsg() }}</p>
            }
          </section>
        }

        <section class="flex flex-col gap-2">
          <h2 class="m-0 text-[21px] font-semibold leading-tight text-ink lg:text-[24px]">
            Información legal
          </h2>
          <app-legal-nav />
        </section>

        <div class="flex flex-col gap-1 text-[16px] text-ink-2">
          <p class="m-0">Versión web 0.1.0 · Angular 21 LTS</p>
          <p class="m-0">
            Datos: {{ saved.offline() ? 'Modo local / demo' : 'Servidor AccessPath' }}
          </p>
          <p class="m-0 max-w-[46em] text-[15px] leading-relaxed text-ink-3">
            AccessPath nunca colapsa la accesibilidad en una media. Cada dimensión conserva su
            semáforo y el estado global es el peor resultado con datos.
          </p>
        </div>
      </div>
    </div>
  `,
})
export class SettingsPage {
  protected readonly theme = inject(ThemeService);
  protected readonly auth = inject(AuthStore);
  protected readonly saved = inject(SavedStore);
  private readonly router = inject(Router);
  protected readonly alias = signal('');
  protected readonly aliasMsg = signal<string | null>(null);
  protected readonly exportError = signal<string | null>(null);

  protected async saveAlias(event: Event): Promise<void> {
    event.preventDefault();
    try {
      await this.auth.setAlias(this.alias());
      this.aliasMsg.set('Alias actualizado.');
    } catch (err) {
      this.aliasMsg.set(apiErrorMessage(err, 'No se pudo cambiar el alias.'));
    }
  }

  protected async download(): Promise<void> {
    this.exportError.set(null);
    try {
      await this.auth.exportData();
    } catch (err) {
      this.exportError.set(apiErrorMessage(err, 'No se pudieron descargar tus datos.'));
    }
  }

  protected logout(): void {
    this.auth.logout();
    void this.router.navigateByUrl('/auth');
  }
}
