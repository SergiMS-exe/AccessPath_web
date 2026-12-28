import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';

import { AuthStore } from '../../../../core/auth/auth.store';
import { apiErrorMessage } from '../../../../core/http/api-error';
import { Button } from '../../../../shared/ui/button/button';
import { Logo } from '../../../../shared/ui/logo/logo';
import { TextField } from '../../../../shared/ui/text-field/text-field';

/** Solicitud de recuperación de contraseña. La respuesta es siempre la misma. */
@Component({
  selector: 'app-forgot-password-page',
  imports: [Button, Logo, TextField, RouterLink],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <main
      id="contenido"
      class="mx-auto flex min-h-dvh w-full max-w-[420px] flex-col justify-center px-6 py-12"
    >
      <div class="mb-8 flex justify-center"><app-logo [markSize]="28" [wordSize]="20" /></div>
      <h1 class="text-[24px] font-medium tracking-[-0.02em] text-ink">Recupera tu contraseña</h1>
      <p class="mt-1 text-[14px] text-ink-2">
        Escribe tu correo y, si existe una cuenta, te enviaremos un enlace para elegir una
        contraseña nueva. El enlace caduca en 1 hora.
      </p>

      @if (sent()) {
        <div class="mt-6 rounded-2xl border border-line bg-surface p-5" role="status">
          <p class="text-[14px] text-ink">
            Si existe una cuenta con ese correo, recibirás un mensaje con instrucciones. Revisa
            también la carpeta de correo no deseado.
          </p>
        </div>
      } @else {
        <form class="mt-6" (submit)="submit($event)">
          <div class="rounded-2xl border border-line bg-surface p-6">
            <app-text-field
              label="Correo electrónico"
              type="email"
              leadingIcon="email"
              autocomplete="email"
              inputmode="email"
              [value]="email()"
              (valueChange)="email.set($event)"
              (submit)="submit()"
            />
            @if (error()) {
              <div
                class="mt-4 rounded-xl bg-error/10 px-4 py-2.5 text-[12px] text-error"
                role="alert"
              >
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
              loadingLabel="Enviando"
            >
              Enviar enlace
            </app-button>
          </div>
        </form>
      }
      <p class="mt-6 text-center text-[13px]">
        <a routerLink="/auth" class="font-medium text-primary underline">Volver a iniciar sesión</a>
      </p>
    </main>
  `,
})
export class ForgotPasswordPage {
  private readonly auth = inject(AuthStore);

  protected readonly email = signal('');
  protected readonly loading = signal(false);
  protected readonly sent = signal(false);
  protected readonly error = signal<string | null>(null);

  protected submit(event?: Event): void {
    event?.preventDefault();
    void this.doSubmit();
  }

  private async doSubmit(): Promise<void> {
    if (this.loading() || !this.email().trim()) {
      return;
    }
    this.loading.set(true);
    this.error.set(null);
    try {
      await this.auth.forgotPassword(this.email());
      this.sent.set(true);
    } catch (err) {
      this.error.set(apiErrorMessage(err, 'No se pudo enviar la solicitud.'));
    } finally {
      this.loading.set(false);
    }
  }
}
