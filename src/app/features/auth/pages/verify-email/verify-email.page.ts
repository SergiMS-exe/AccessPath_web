import { ChangeDetectionStrategy, Component, OnInit, inject, signal } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';

import { AuthStore } from '../../../../core/auth/auth.store';
import { apiErrorMessage } from '../../../../core/http/api-error';
import { Logo } from '../../../../shared/ui/logo/logo';

/** Confirma el correo con el token del enlace (un solo uso, caduca a las 48 h). */
@Component({
  selector: 'app-verify-email-page',
  imports: [Logo, RouterLink],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <main
      id="contenido"
      class="mx-auto flex min-h-dvh w-full max-w-[420px] flex-col justify-center px-6 py-12"
    >
      <div class="mb-8 flex justify-center"><app-logo [markSize]="28" [wordSize]="20" /></div>
      <h1 class="text-[24px] font-medium tracking-[-0.02em] text-ink">Confirmación del correo</h1>
      <div
        class="mt-6 rounded-2xl border border-line bg-surface p-5"
        role="status"
        aria-live="polite"
      >
        @switch (state()) {
          @case ('loading') {
            <p class="text-[14px] text-ink-2">Comprobando el enlace…</p>
          }
          @case ('ok') {
            <p class="text-[14px] text-ink">¡Listo! Tu correo está confirmado.</p>
          }
          @default {
            <p class="text-[14px] text-error">{{ error() }}</p>
          }
        }
      </div>
      <p class="mt-6 text-center">
        <a routerLink="/mapa" class="font-medium text-primary underline">Ir al mapa</a>
      </p>
    </main>
  `,
})
export class VerifyEmailPage implements OnInit {
  private readonly auth = inject(AuthStore);
  private readonly token = inject(ActivatedRoute).snapshot.queryParamMap.get('token');

  protected readonly state = signal<'loading' | 'ok' | 'error'>('loading');
  protected readonly error = signal('El enlace no es válido o ha caducado.');

  ngOnInit(): void {
    if (!this.token) {
      this.state.set('error');
      return;
    }
    this.auth
      .verifyEmail(this.token)
      .then(() => this.state.set('ok'))
      .catch((err) => {
        this.error.set(apiErrorMessage(err, 'El enlace no es válido o ha caducado.'));
        this.state.set('error');
      });
  }
}
