import { ChangeDetectionStrategy, Component, inject, input } from '@angular/core';
import { Router, RouterLink } from '@angular/router';

import { AuthStore } from '../../auth/auth.store';
import { ThemeService } from '../../config/theme.service';
import { Icon } from '../../../shared/ui/icon/icon';

@Component({
  selector: 'app-topbar',
  imports: [Icon, RouterLink],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './topbar.html',
})
export class Topbar {
  private readonly router = inject(Router);
  protected readonly auth = inject(AuthStore);
  protected readonly theme = inject(ThemeService);

  readonly title = input('AccessPath');

  protected logout(): void {
    this.auth.logout();
    void this.router.navigateByUrl('/auth');
  }
}
