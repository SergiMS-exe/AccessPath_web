import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { Router, RouterLink } from '@angular/router';

import { AuthStore } from '../../../../core/auth/auth.store';
import { apiErrorMessage } from '../../../../core/http/api-error';
import { MobileHeader } from '../../../../core/layout/mobile-header/mobile-header';
import { Button } from '../../../../shared/ui/button/button';
import { TextField } from '../../../../shared/ui/text-field/text-field';

/** Eliminar la cuenta con confirmación de contraseña. */
@Component({
  selector: 'app-delete-account-page',
  imports: [MobileHeader, Button, TextField, RouterLink],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <app-mobile-header title="Eliminar mi cuenta" [back]="true" />
    <div class="mx-auto w-full max-w-xl px-4 pb-10 pt-[22px] lg:px-6 lg:py-8">
      <h1 class="mb-4 hidden text-[28px] font-semibold tracking-tight text-ink lg:block">
        Eliminar mi cuenta
      </h1>
      <section class="rounded-2xl bg-surface p-5 shadow-e1" aria-labelledby="que-pasa">
        <h2 id="que-pasa" class="text-[15px] font-semibold text-ink">Qué ocurrirá</h2>
        <ul class="mt-2 list-disc space-y-1 pl-5 text-[14px] leading-relaxed text-ink-2">
          <li>
            Se eliminan tu correo, perfil de accesibilidad, sesiones, sitios guardados, comentarios
            y fotos.
          </li>
          <li>
            Tus respuestas sobre la accesibilidad de lugares se conservan sin vínculo contigo.
          </li>
          <li>No se puede deshacer.</li>
        </ul>
        <p class="mt-3 text-[13px] text-ink-2">
          ¿Quieres una copia antes?
          <button type="button" class="font-medium text-primary underline" (click)="download()">
            Descargar mis datos
          </button>
        </p>
        <form class="mt-5 flex flex-col gap-4" (submit)="submit($event)">
          <app-text-field
            label="Contraseña para confirmar"
            type="password"
            leadingIcon="lock"
            autocomplete="current-password"
            [value]="password()"
            (valueChange)="password.set($event)"
            (submit)="submit()"
          />
          @if (error()) {
            <div class="rounded-xl bg-error/10 px-4 py-2.5 text-[12px] text-error" role="alert">
              {{ error() }}
            </div>
          }
          <app-button
            type="submit"
            variant="danger"
            size="lg"
            [block]="true"
            [loading]="busy()"
            loadingLabel="Eliminando"
            [disabled]="!password()"
          >
            Eliminar mi cuenta definitivamente
          </app-button>
          <a
            routerLink="/ajustes"
            class="min-h-11 text-center text-[14px] font-medium text-primary underline"
            >Cancelar</a
          >
        </form>
      </section>
    </div>
  `,
})
export class DeleteAccountPage {
  private readonly auth = inject(AuthStore);
  private readonly router = inject(Router);
  protected readonly password = signal('');
  protected readonly busy = signal(false);
  protected readonly error = signal<string | null>(null);

  protected submit(event?: Event): void {
    event?.preventDefault();
    void this.doDelete();
  }

  protected async download(): Promise<void> {
    try {
      await this.auth.exportData();
    } catch (err) {
      this.error.set(apiErrorMessage(err, 'No se pudieron descargar tus datos.'));
    }
  }

  private async doDelete(): Promise<void> {
    if (this.busy() || !this.password()) {
      return;
    }
    this.busy.set(true);
    this.error.set(null);
    try {
      await this.auth.deleteAccount(this.password());
      await this.router.navigateByUrl('/');
    } catch (err) {
      this.error.set(apiErrorMessage(err, 'No se pudo eliminar la cuenta.'));
    } finally {
      this.busy.set(false);
    }
  }
}
