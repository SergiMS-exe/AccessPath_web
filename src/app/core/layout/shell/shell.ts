import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { NavigationEnd, Router, RouterOutlet } from '@angular/router';
import { filter } from 'rxjs';

import { Sidebar } from '../sidebar/sidebar';
import { Topbar } from '../topbar/topbar';

interface RouteMeta {
  title: string;
  fullBleed: boolean;
}

/** Layout de escritorio: sidebar + topbar + contenido. En móvil solo el outlet. */
@Component({
  selector: 'app-shell',
  imports: [RouterOutlet, Sidebar, Topbar],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <a
      href="#main-content"
      class="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-50 focus:rounded-xl focus:bg-primary focus:px-4 focus:py-2 focus:text-[13px] focus:font-semibold focus:text-on-primary"
    >
      Saltar al contenido
    </a>
    <div class="flex min-h-dvh bg-canvas">
      <div class="sticky top-0 hidden h-dvh flex-none lg:block">
        <app-sidebar />
      </div>

      <div class="flex min-w-0 flex-1 flex-col">
        <div class="hidden lg:block">
          <app-topbar [title]="meta().title" />
        </div>

        <main
          id="main-content"
          tabindex="-1"
          class="min-h-0 flex-1 outline-none"
          [class.lg:h-[calc(100dvh-4rem)]]="meta().fullBleed"
        >
          <router-outlet />
        </main>
      </div>
    </div>
  `,
})
export class Shell {
  private readonly router = inject(Router);
  private readonly _meta = signal<RouteMeta>({ title: 'AccessPath', fullBleed: false });
  readonly meta = this._meta.asReadonly();

  constructor() {
    this.updateMeta();
    this.router.events
      .pipe(filter((event): event is NavigationEnd => event instanceof NavigationEnd))
      .subscribe(() => this.updateMeta());
  }

  private updateMeta(): void {
    let route = this.router.routerState.snapshot.root;
    while (route.firstChild) {
      route = route.firstChild;
    }
    const data = route.data as Partial<RouteMeta> | undefined;
    this._meta.set({
      title: data?.['title'] ?? 'AccessPath',
      fullBleed: data?.['fullBleed'] ?? false,
    });
  }
}
