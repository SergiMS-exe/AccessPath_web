import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { Router } from '@angular/router';

import { AuthStore } from '../../../../core/auth/auth.store';
import { apiErrorMessage } from '../../../../core/http/api-error';
import { MobileHeader } from '../../../../core/layout/mobile-header/mobile-header';
import { Button } from '../../../../shared/ui/button/button';
import { TextField } from '../../../../shared/ui/text-field/text-field';

const MIN_PASSWORD = 10;

/** Seguridad de la cuenta: cambio de contraseña, correo verificado y sesiones. */
@Component({
  selector: 'app-security-page',
  imports: [MobileHeader, Button, TextField],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <app-mobile-header title="Seguridad de la cuenta" [back]="true" />
    <div class="mx-auto w-full max-w-3xl px-4 pb-10 pt-[22px] lg:px-6 lg:py-8">
      <header class="mb-6 hidden lg:block">
        <h1 class="text-[28px] font-semibold tracking-tight text-ink">Seguridad de la cuenta</h1>
      </header>

      <div class="flex flex-col gap-4">
        <section class="rounded-2xl bg-surface p-5 shadow-e1" aria-labelledby="sec-email">
          <h2 id="sec-email" class="text-[15px] font-semibold text-ink">Correo electrónico</h2>
          <p class="mt-1 text-[14px] text-ink-2">{{ auth.user()?.email }}</p>
          @if (auth.user()?.emailVerified) {
            <p class="mt-2 text-[13px] text-ink" role="status">Correo confirmado.</p>
          } @else {
            <p class="mt-2 text-[13px] text-ink-2">
              Tu correo aún no está confirmado. Puedes seguir usando AccessPath, pero lo
              necesitaremos para recuperar tu contraseña.
            </p>
            <div class="mt-3">
              <app-button
                variant="outlined"
                size="sm"
                [loading]="resending()"
                loadingLabel="Enviando"
                (click)="resend()"
              >
                Reenviar correo de confirmación
              </app-button>
            </div>
            @if (resendMsg()) {
              <p class="mt-2 text-[13px] text-ink" role="status">{{ resendMsg() }}</p>
            }
          }
        </section>

        <section class="rounded-2xl bg-surface p-5 shadow-e1" aria-labelledby="sec-pass">
          <h2 id="sec-pass" class="text-[15px] font-semibold text-ink">Cambiar contraseña</h2>
          <p class="mt-1 text-[13px] text-ink-2">
            Mínimo {{ min }} caracteres. Al cambiarla se cerrarán tus sesiones en otros
            dispositivos.
          </p>
          <form class="mt-4 flex flex-col gap-4" (submit)="change($event)">
            <app-text-field
              label="Contraseña actual"
              type="password"
              leadingIcon="lock"
              autocomplete="current-password"
              [value]="current()"
              (valueChange)="current.set($event)"
            />
            <app-text-field
              label="Contraseña nueva"
              type="password"
              leadingIcon="lock"
              autocomplete="new-password"
              [value]="next()"
              (valueChange)="next.set($event)"
            />
            <app-text-field
              label="Repite la contraseña nueva"
              type="password"
              leadingIcon="lock"
              autocomplete="new-password"
              [value]="confirm()"
              (valueChange)="confirm.set($event)"
              (submit)="change()"
            />
            @if (passError()) {
              <div class="rounded-xl bg-error/10 px-4 py-2.5 text-[12px] text-error" role="alert">
                {{ passError() }}
              </div>
            }
            @if (passOk()) {
              <div
                class="rounded-xl bg-surface-variant px-4 py-2.5 text-[13px] text-ink"
                role="status"
              >
                Contraseña cambiada.
              </div>
            }
            <app-button type="submit" [loading]="changing()" loadingLabel="Guardando"
              >Cambiar contraseña</app-button
            >
          </form>
        </section>

        <section class="rounded-2xl bg-surface p-5 shadow-e1" aria-labelledby="sec-sessions">
          <h2 id="sec-sessions" class="text-[15px] font-semibold text-ink">Sesiones</h2>
          <p class="mt-1 text-[13px] text-ink-2">
            Cierra la sesión en todos los dispositivos, incluido este.
          </p>
          @if (sessionsError()) {
            <p class="mt-2 text-[12px] text-error" role="alert">{{ sessionsError() }}</p>
          }
          <div class="mt-3">
            <app-button
              variant="danger"
              size="sm"
              [loading]="closing()"
              loadingLabel="Cerrando"
              (click)="logoutAll()"
            >
              Cerrar todas las sesiones
            </app-button>
          </div>
        </section>
      </div>
    </div>
  `,
})
export class SecurityPage {
  protected readonly auth = inject(AuthStore);
  private readonly router = inject(Router);
  protected readonly min = MIN_PASSWORD;

  protected readonly current = signal('');
  protected readonly next = signal('');
  protected readonly confirm = signal('');
  protected readonly changing = signal(false);
  protected readonly passError = signal<string | null>(null);
  protected readonly passOk = signal(false);

  protected readonly resending = signal(false);
  protected readonly resendMsg = signal<string | null>(null);
  protected readonly closing = signal(false);
  protected readonly sessionsError = signal<string | null>(null);

  protected change(event?: Event): void {
    event?.preventDefault();
    void this.doChange();
  }

  private async doChange(): Promise<void> {
    if (this.changing()) {
      return;
    }
    this.passOk.set(false);
    this.passError.set(null);
    if (this.next().length < MIN_PASSWORD) {
      this.passError.set(`La contraseña nueva debe tener al menos ${MIN_PASSWORD} caracteres.`);
      return;
    }
    if (this.next() !== this.confirm()) {
      this.passError.set('Las contraseñas nuevas no coinciden.');
      return;
    }
    this.changing.set(true);
    try {
      await this.auth.changePassword(this.current(), this.next());
      this.current.set('');
      this.next.set('');
      this.confirm.set('');
      this.passOk.set(true);
    } catch (err) {
      this.passError.set(apiErrorMessage(err, 'No se pudo cambiar la contraseña.'));
    } finally {
      this.changing.set(false);
    }
  }

  protected async resend(): Promise<void> {
    this.resending.set(true);
    try {
      await this.auth.resendVerification();
      this.resendMsg.set('Te hemos enviado un nuevo enlace de confirmación.');
    } catch (err) {
      this.resendMsg.set(apiErrorMessage(err, 'No se pudo reenviar el correo.'));
    } finally {
      this.resending.set(false);
    }
  }

  protected async logoutAll(): Promise<void> {
    this.closing.set(true);
    this.sessionsError.set(null);
    try {
      await this.auth.logoutAll();
      await this.router.navigateByUrl('/auth');
    } catch (err) {
      this.sessionsError.set(apiErrorMessage(err, 'No se pudieron cerrar las sesiones.'));
    } finally {
      this.closing.set(false);
    }
  }
}
