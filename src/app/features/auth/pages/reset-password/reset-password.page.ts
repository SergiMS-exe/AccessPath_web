import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';

import { AuthStore } from '../../../../core/auth/auth.store';
import { apiErrorMessage } from '../../../../core/http/api-error';
import { Button } from '../../../../shared/ui/button/button';
import { Logo } from '../../../../shared/ui/logo/logo';
import { TextField } from '../../../../shared/ui/text-field/text-field';

export const MIN_PASSWORD_LENGTH = 10;

/** Elegir contraseña nueva con el token recibido por correo (un solo uso). */
@Component({
  selector: 'app-reset-password-page',
  imports: [Button, Logo, TextField, RouterLink],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <main
      id="contenido"
      class="mx-auto flex min-h-dvh w-full max-w-[420px] flex-col justify-center px-6 py-12"
    >
      <div class="mb-8 flex justify-center"><app-logo [markSize]="28" [wordSize]="20" /></div>
      <h1 class="text-[24px] font-medium tracking-[-0.02em] text-ink">
        Elige una contraseña nueva
      </h1>

      @if (done()) {
        <div class="mt-6 rounded-2xl border border-line bg-surface p-5" role="status">
          <p class="text-[14px] text-ink">
            Contraseña cambiada. Por seguridad se han cerrado todas tus sesiones: inicia sesión de
            nuevo.
          </p>
        </div>
        <p class="mt-6 text-center">
          <a routerLink="/auth" class="font-medium text-primary underline">Iniciar sesión</a>
        </p>
      } @else if (!token) {
        <div class="mt-6 rounded-xl bg-error/10 px-4 py-3 text-[13px] text-error" role="alert">
          El enlace no es válido. Solicita uno nuevo.
        </div>
        <p class="mt-6 text-center">
          <a routerLink="/recuperar-contrasena" class="font-medium text-primary underline"
            >Solicitar un enlace nuevo</a
          >
        </p>
      } @else {
        <p class="mt-1 text-[14px] text-ink-2">Mínimo {{ min }} caracteres.</p>
        <form class="mt-6" (submit)="submit($event)">
          <div class="flex flex-col gap-4 rounded-2xl border border-line bg-surface p-6">
            <app-text-field
              label="Contraseña nueva"
              type="password"
              leadingIcon="lock"
              autocomplete="new-password"
              [passwordVisible]="show()"
              [value]="password()"
              [trailingIcon]="show() ? 'visibility_off' : 'visibility'"
              [trailingLabel]="show() ? 'Ocultar contraseña' : 'Mostrar contraseña'"
              (valueChange)="password.set($event)"
              (trailingClick)="show.set(!show())"
            />
            <app-text-field
              label="Repite la contraseña"
              type="password"
              leadingIcon="lock"
              autocomplete="new-password"
              [passwordVisible]="show()"
              [value]="confirm()"
              (valueChange)="confirm.set($event)"
              (submit)="submit()"
            />
            @if (error()) {
              <div class="rounded-xl bg-error/10 px-4 py-2.5 text-[12px] text-error" role="alert">
                {{ error() }}
              </div>
            }
          </div>
          <div class="mt-6">
            <app-button
              type="submit"
              size="lg"
              [block]="true"
              [loading]="loading()"
              loadingLabel="Guardando"
            >
              Cambiar contraseña
            </app-button>
          </div>
        </form>
      }
    </main>
  `,
})
export class ResetPasswordPage {
  private readonly auth = inject(AuthStore);
  protected readonly token = inject(ActivatedRoute).snapshot.queryParamMap.get('token');
  protected readonly min = MIN_PASSWORD_LENGTH;

  protected readonly password = signal('');
  protected readonly confirm = signal('');
  protected readonly show = signal(false);
  protected readonly loading = signal(false);
  protected readonly done = signal(false);
  protected readonly error = signal<string | null>(null);

  protected submit(event?: Event): void {
    event?.preventDefault();
    void this.doSubmit();
  }

  private async doSubmit(): Promise<void> {
    if (this.loading() || !this.token) {
      return;
    }
    if (this.password().length < MIN_PASSWORD_LENGTH) {
      this.error.set(`La contraseña debe tener al menos ${MIN_PASSWORD_LENGTH} caracteres.`);
      return;
    }
    if (this.password() !== this.confirm()) {
      this.error.set('Las contraseñas no coinciden.');
      return;
    }
    this.loading.set(true);
    this.error.set(null);
    try {
      await this.auth.resetPassword(this.token, this.password());
      this.done.set(true);
    } catch (err) {
      this.error.set(apiErrorMessage(err, 'No se pudo cambiar la contraseña.'));
    } finally {
      this.loading.set(false);
    }
  }
}
