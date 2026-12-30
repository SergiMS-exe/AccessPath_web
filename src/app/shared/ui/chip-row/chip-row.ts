import {
  afterNextRender,
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  ElementRef,
  inject,
  input,
  signal,
  viewChild,
} from '@angular/core';

import { Icon } from '../icon/icon';

/**
 * Fila de opciones con desplazamiento horizontal y sin barra. Un difuminado y
 * una flecha avisan de que hay más hacia ese lado, y desaparecen al llegar al
 * final.
 *
 * Las flechas son una ayuda para ratón y táctil: quedan fuera del tabulador y
 * de los lectores de pantalla porque las opciones ya se alcanzan una a una, y
 * el navegador desplaza la fila al enfocarlas.
 *
 * `edge` debe ser el color del fondo sobre el que se pinta la fila.
 */
@Component({
  selector: 'app-chip-row',
  imports: [Icon],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'relative block' },
  styles: `
    .row {
      scrollbar-width: none;
      scroll-padding-inline: 104px;
    }
    .row::-webkit-scrollbar {
      display: none;
    }
    .edge {
      position: absolute;
      inset-block: 0;
      display: flex;
      align-items: center;
      width: 104px;
      pointer-events: none;
    }
    .edge-start {
      left: 0;
      justify-content: flex-start;
      background: linear-gradient(to left, transparent, var(--edge) 62%);
    }
    .edge-end {
      right: 0;
      justify-content: flex-end;
      background: linear-gradient(to right, transparent, var(--edge) 62%);
    }
    .edge button {
      pointer-events: auto;
    }
  `,
  template: `
    <div
      #row
      class="row flex gap-2 overflow-x-auto px-4 py-1.5"
      role="group"
      [attr.aria-label]="label()"
      (scroll)="sync()"
    >
      <ng-content />
    </div>
    @if (before()) {
      <div class="edge edge-start" aria-hidden="true" [style.--edge]="edge()">
        <button
          type="button"
          tabindex="-1"
          class="grid size-11 place-items-center text-primary"
          (click)="move(-1)"
        >
          <app-icon name="chevron_left" [size]="24" />
        </button>
      </div>
    }
    @if (after()) {
      <div class="edge edge-end" aria-hidden="true" [style.--edge]="edge()">
        <button
          type="button"
          tabindex="-1"
          class="grid size-11 place-items-center text-primary"
          (click)="move(1)"
        >
          <app-icon name="chevron_right" [size]="24" />
        </button>
      </div>
    }
  `,
})
export class ChipRow {
  readonly label = input.required<string>();
  readonly edge = input('var(--ap-surface)');

  protected readonly before = signal(false);
  protected readonly after = signal(false);
  private readonly row = viewChild.required<ElementRef<HTMLElement>>('row');

  constructor() {
    const destroyRef = inject(DestroyRef);
    // Solo en el navegador: en SSR no hay medidas.
    afterNextRender(() => {
      this.sync();
      if (typeof ResizeObserver === 'undefined') {
        return;
      }
      const observer = new ResizeObserver(() => this.sync());
      observer.observe(this.row().nativeElement);
      destroyRef.onDestroy(() => observer.disconnect());
    });
  }

  protected sync(): void {
    const el = this.row().nativeElement;
    this.before.set(el.scrollLeft > 4);
    this.after.set(el.scrollLeft + el.clientWidth < el.scrollWidth - 4);
  }

  protected move(direction: 1 | -1): void {
    const el = this.row().nativeElement;
    const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
    el.scrollBy({
      left: direction * el.clientWidth * 0.7,
      behavior: reduced ? 'auto' : 'smooth',
    });
  }
}
