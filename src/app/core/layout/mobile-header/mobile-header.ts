import { ChangeDetectionStrategy, Component, inject, input } from '@angular/core';
import { Router } from '@angular/router';

import { DrawerService } from '../drawer.service';
import { Icon } from '../../../shared/ui/icon/icon';

/**
 * Cabecera móvil de las pantallas con drawer o vuelta atrás. Mantiene la
 * jerarquía tipográfica de la app (título 20–22 px, acciones de 44 px).
 */
@Component({
  selector: 'app-mobile-header',
  imports: [Icon],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <header
      class="sticky top-0 z-30 flex min-h-14 items-center gap-1 bg-canvas/95 px-2 py-2 pt-safe backdrop-blur lg:hidden"
    >
      @if (back()) {
        <button
          type="button"
          class="grid size-11 flex-none place-items-center rounded-full text-icon hover:bg-surface-variant"
          aria-label="Volver"
          (click)="goBack()"
        >
          <app-icon name="arrow_back" [size]="20" />
        </button>
      } @else {
        <button
          type="button"
          class="grid size-11 flex-none place-items-center rounded-full text-icon hover:bg-surface-variant"
          aria-label="Abrir menú"
          (click)="drawer.show()"
        >
          <app-icon name="menu" [size]="20" />
        </button>
      }

      <div class="min-w-0 flex-1">
        @if (title()) {
          <h1 class="truncate text-[20px] font-semibold leading-tight text-ink">{{ title() }}</h1>
          @if (subtitle()) {
            <p class="truncate text-[15px] text-ink-3">{{ subtitle() }}</p>
          }
        }
      </div>

      <ng-content />
    </header>
  `,
})
export class MobileHeader {
  protected readonly drawer = inject(DrawerService);
  private readonly router = inject(Router);

  readonly title = input.required<string>();
  readonly subtitle = input<string | null>(null);
  readonly back = input(false);

  protected goBack(): void {
    if (window.history.length > 1) {
      window.history.back();
    } else {
      void this.router.navigateByUrl('/mapa');
    }
  }
}
