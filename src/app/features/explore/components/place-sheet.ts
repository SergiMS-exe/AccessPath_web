import { ChangeDetectionStrategy, Component, computed, input, output, signal } from '@angular/core';

import { Icon } from '../../../shared/ui/icon/icon';
import { AccessibilityChip } from '../../places/components/accessibility-chip';
import { CategoryChip } from '../../places/components/category-chip';
import { PLACE_CATEGORY_META, type Place } from '../../places/domain/place.model';

/**
 * Bottom sheet del lugar seleccionado, 1:1 con `PlaceBottomSheet.kt`:
 * handle, nombre, categoría, dirección, semáforo y dos acciones.
 * En táctil se puede arrastrar hacia abajo para cerrarlo.
 */
@Component({
  selector: 'app-place-sheet',
  imports: [Icon, AccessibilityChip, CategoryChip],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="w-full max-w-lg lg:mx-auto">
      <section
        class="animate-sheet-in rounded-3xl bg-surface p-5 shadow-e3"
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
          (keydown.enter)="dismiss.emit()"
        >
          <span class="h-1 w-10 rounded-full bg-line-strong"></span>
        </div>

        <div class="flex items-start justify-between gap-4">
          <div class="min-w-0 flex-1">
            <h2 class="text-[23px] font-bold leading-tight text-ink">{{ place().name }}</h2>
            <div class="mt-1"><app-category-chip [category]="place().category" /></div>
          </div>
          <span
            class="grid size-14 flex-none place-items-center rounded-xl bg-surface-variant text-ink-2"
            aria-hidden="true"
          >
            <app-icon [name]="categoryIcon()" [size]="28" />
          </span>
        </div>

        @if (place().address) {
          <p class="mt-2 text-[13px] leading-relaxed text-ink-2">{{ place().address }}</p>
        }

        <div class="mt-4"><app-accessibility-chip [state]="place().overallState" /></div>

        <div class="mt-4 flex gap-3">
          <button
            type="button"
            class="inline-flex min-h-12 flex-1 items-center justify-center gap-2 rounded-2xl border border-line text-[14px] font-semibold text-primary transition-colors hover:bg-primary/6"
            (click)="details.emit()"
          >
            Detalles
            <app-icon name="arrow_forward" [size]="18" />
          </button>
          <a
            [href]="directionsUrl()"
            target="_blank"
            rel="noopener noreferrer"
            class="inline-flex min-h-12 flex-1 items-center justify-center gap-2 rounded-2xl bg-primary text-[14px] font-semibold text-on-primary shadow-e1 transition hover:brightness-110"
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

  protected readonly categoryIcon = computed(() => PLACE_CATEGORY_META[this.place().category].icon);

  protected readonly directionsUrl = computed(
    () =>
      `https://www.google.com/maps/dir/?api=1&destination=${this.place().latitude},${this.place().longitude}`,
  );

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
