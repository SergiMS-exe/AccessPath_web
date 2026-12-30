import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { RouterOutlet } from '@angular/router';

import { ThemeService } from './core/config/theme.service';
import { MobileDrawer } from './core/layout/mobile-drawer/mobile-drawer';
import { ToastHost } from './shared/ui/toast-host/toast-host';

@Component({
  selector: 'app-root',
  imports: [RouterOutlet, MobileDrawer, ToastHost],
  templateUrl: './app.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class App {
  /** Aplica el tema en todas las pantallas, también en las que no lo cambian. */
  protected readonly theme = inject(ThemeService);
}
