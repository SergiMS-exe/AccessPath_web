import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  ElementRef,
  afterNextRender,
  computed,
  inject,
  input,
  output,
  signal,
  viewChild,
} from '@angular/core';

import { Icon } from '../../../shared/ui/icon/icon';
import { AccessibilityChip } from '../../places/components/accessibility-chip';
import { CategoryChip } from '../../places/components/category-chip';
import { PLACE_CATEGORY_META, type Place } from '../../places/domain/place.model';

/**
 * Bottom sheet del lugar seleccionado, 1:1 con `PlaceBottomSheet.kt`:
 * handle, nombre, categoría, dirección, semáforo y dos acciones.
 * La entrada/salida la anima la página (`animate.enter` / `animate.leave`).
 * En táctil se puede arrastrar hacia abajo para cerrarlo; también se cierra
 * con el botón de cerrar, con Escape y con un clic en el mapa.
 */
@Component({
  selector: 'app-place-sheet',
  imports: [Icon, AccessibilityChip, CategoryChip],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    '(document:keydown.escape)': 'dismiss.emit()',
  },
  template: `
    <div class="mx-auto w-full max-w-xl">
      <section
        class="rounded-3xl border border-line/60 bg-surface p-5 shadow-e3 sm:p-6"
        role="dialog"
        aria-modal="false"
        [attr.aria-label]="place().name"
        [style.transform]="'translateY(' + dragOffset() + 'px)'"
      >
        <div
          class="mx-auto -mt-1 mb-4 flex h-8 w-16 cursor-grab touch-none items-center justify-center active:cursor-grabbing"
          role="button"
          tabindex="0"
          aria-label="Deslizar hacia abajo para cerrar"
          (pointerdown)="startDrag($event)"
          (pointermove)="moveDrag($event)"
          (pointerup)="endDrag()"
          (pointercancel)="endDrag()"
          (keydown.enter)="onHandleActivate($event)"
          (keydown.space)="onHandleActivate($event)"
        >
          <span class="h-1 w-10 rounded-full bg-line-strong/70"></span>
        </div>

        <div class="flex items-start gap-4">
          <span
            class="grid size-14 flex-none place-items-center rounded-2xl bg-primary/10 text-primary"
            aria-hidden="true"
          >
            <app-icon [name]="categoryIcon()" [size]="28" />
          </span>

          <div class="min-w-0 flex-1">
            <div class="flex items-start justify-between gap-3">
              <h2 class="text-[22px] font-bold leading-tight tracking-tight text-ink sm:text-[24px]">
                {{ place().name }}
              </h2>
              <button
                #closeButton
                type="button"
                class="-mr-1 -mt-1 grid size-12 flex-none place-items-center rounded-full text-ink-2 transition-colors hover:bg-surface-variant hover:text-ink"
                aria-label="Cerrar ficha"
                (click)="dismiss.emit()"
              >
                <app-icon name="close" [size]="20" />
              </button>
            </div>
            <div class="mt-1.5"><app-category-chip [category]="place().category" /></div>
          </div>
        </div>

        @if (place().address) {
          <p class="mt-3 flex items-start gap-2 text-[13px] leading-relaxed text-ink-2">
            <app-icon name="location_on" [size]="17" class="mt-0.5 flex-none text-ink-3" />
            <span>{{ place().address }}</span>
          </p>
        }

        <div class="mt-4 flex flex-wrap items-center gap-2">
          <app-accessibility-chip [state]="place().overallState" />
        </div>

        <div class="mt-5 grid grid-cols-2 gap-3">
          <button
            type="button"
            class="inline-flex min-h-12 items-center justify-center gap-2 rounded-2xl border border-line text-[14px] font-semibold text-primary transition-colors hover:bg-primary/6 active:scale-[0.99]"
            (click)="details.emit()"
          >
            Detalles
            <app-icon name="arrow_forward" [size]="18" />
          </button>
          <a
            [href]="directionsUrl()"
            target="_blank"
            rel="noopener noreferrer"
            class="inline-flex min-h-12 items-center justify-center gap-2 rounded-2xl bg-primary text-[14px] font-semibold text-on-primary shadow-e1 transition hover:brightness-110 active:scale-[0.99]"
          >
            Ir ahora
            <app-icon name="location_on" [size]="18" />
          </a>
        </div>
      </section>
    </div>
  `,
})
export class PlaceSheet {
  readonly place = input.required<Place>();
  readonly dismiss = output<void>();
  readonly details = output<void>();

  protected readonly dragOffset = signal(0);
  private dragStart: number | null = null;

  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly closeButton = viewChild<ElementRef<HTMLButtonElement>>('closeButton');
  private readonly previouslyFocused =
    typeof document !== 'undefined' && document.activeElement instanceof HTMLElement
      ? document.activeElement
      : null;

  protected readonly categoryIcon = computed(() => PLACE_CATEGORY_META[this.place().category].icon);

  protected readonly directionsUrl = computed(
    () =>
      `https://www.google.com/maps/dir/?api=1&destination=${this.place().latitude},${this.place().longitude}`,
  );

  constructor() {
    afterNextRender(() => {
      this.closeButton()?.nativeElement.focus({ preventScroll: true });
    });

    inject(DestroyRef).onDestroy(() => {
      const previous = this.previouslyFocused;
      const sheet = this.host.nativeElement;
      setTimeout(() => {
        if (!previous?.isConnected) {
          return;
        }
        const active = document.activeElement;
        const focusLost = !active || active === document.body || !active.isConnected;
        if (focusLost || sheet.contains(active)) {
          previous.focus({ preventScroll: true });
        }
      });
    });
  }

  protected onHandleActivate(event: Event): void {
    event.preventDefault();
    this.dismiss.emit();
  }

  protected startDrag(event: PointerEvent): void {
    this.dragStart = event.clientY;
    (event.target as HTMLElement).setPointerCapture?.(event.pointerId);
  }

  protected moveDrag(event: PointerEvent): void {
    if (this.dragStart === null) {
      return;
    }
    const delta = event.clientY - this.dragStart;
    this.dragOffset.set(Math.max(0, delta));
  }

  protected endDrag(): void {
    if (this.dragOffset() > 120) {
      this.dragOffset.set(0);
      this.dismiss.emit();
      this.dragStart = null;
      return;
    }
    this.dragOffset.set(0);
    this.dragStart = null;
  }
}
