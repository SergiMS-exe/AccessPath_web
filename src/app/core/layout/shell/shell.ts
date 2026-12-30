import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterOutlet } from '@angular/router';

import { Sidebar } from '../sidebar/sidebar';

/** Layout de escritorio: barra lateral + contenido. En móvil solo el outlet. */
@Component({
  selector: 'app-shell',
  imports: [RouterOutlet, Sidebar],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <a
      href="#main-content"
      class="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-50 focus:rounded-[10px] focus:bg-primary focus:px-4 focus:py-2 focus:text-[15px] focus:font-semibold focus:text-on-primary"
    >
      Saltar al contenido
    </a>
    <div class="flex min-h-dvh bg-canvas">
      <div class="sticky top-0 hidden h-dvh flex-none lg:block">
        <app-sidebar />
      </div>

      <main id="main-content" tabindex="-1" class="min-w-0 flex-1 outline-none">
        <router-outlet />
      </main>
    </div>
  `,
})
export class Shell {}
