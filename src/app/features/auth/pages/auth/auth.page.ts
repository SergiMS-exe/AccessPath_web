import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';

import { AuthStore } from '../../../../core/auth/auth.store';
import { apiErrorMessage } from '../../../../core/http/api-error';
import { Button } from '../../../../shared/ui/button/button';
import { Icon } from '../../../../shared/ui/icon/icon';
import { Logo } from '../../../../shared/ui/logo/logo';
import { TextField } from '../../../../shared/ui/text-field/text-field';

type AuthTab = 'login' | 'register';

/**
 * Acceso y registro. La versión móvil es 1:1 con `AuthScreen.kt`; en escritorio
 * se añade un panel de marca a la izquierda sin tocar el formulario.
 */
@Component({
  selector: 'app-auth-page',
  imports: [Button, Icon, TextField, Logo],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './auth.page.html',
})
export class AuthPage {
  private readonly auth = inject(AuthStore);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);

  protected readonly tab = signal<AuthTab>('login');
  protected readonly loading = signal(false);
  protected readonly error = signal<string | null>(null);

  protected readonly loginEmail = signal('');
  protected readonly loginPassword = signal('');
  protected readonly regUsername = signal('');
  protected readonly regEmail = signal('');
  protected readonly regPassword = signal('');
  protected readonly regPasswordConfirm = signal('');

  protected readonly showLoginPassword = signal(false);
  protected readonly showRegPassword = signal(false);
  protected readonly showRegPasswordConfirm = signal(false);

  protected switchTab(tab: AuthTab): void {
    this.tab.set(tab);
    this.error.set(null);
  }

  protected submit(event?: Event): void {
    event?.preventDefault();
    void this.doSubmit();
  }

  private async doSubmit(): Promise<void> {
    if (this.loading()) {
      return;
    }
    this.error.set(null);
    this.loading.set(true);
    try {
      if (this.tab() === 'login') {
        await this.auth.login(this.loginEmail(), this.loginPassword());
      } else {
        if (this.regPassword() !== this.regPasswordConfirm()) {
          this.error.set('Las contraseñas no coinciden');
          return;
        }
        await this.auth.register(this.regUsername(), this.regEmail(), this.regPassword());
      }
      await this.goToRedirect();
    } catch (err) {
      this.error.set(apiErrorMessage(err, 'No se pudo completar la operación.'));
    } finally {
      this.loading.set(false);
    }
  }

  protected enterDemo(): void {
    this.auth.enterDemo();
    void this.goToRedirect();
  }

  private async goToRedirect(): Promise<void> {
    const redirect = this.route.snapshot.queryParamMap.get('redirect');
    await this.router.navigateByUrl(redirect && redirect.startsWith('/') ? redirect : '/mapa');
  }
}
