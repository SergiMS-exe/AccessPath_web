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
import { PlacePin } from '../../places/components/place-pin';
import {
  ACCESSIBILITY_STATE_META,
  FIT_RESULT_META,
  PLACE_CATEGORY_META,
  fitLabelText,
  type AccessibilityState,
  type Fit,
  type Place,
} from '../../places';

/**
 * Ficha del lugar seleccionado en el mapa: marcador, resultado, hasta cuatro
 * dimensiones con datos y las acciones «Ver el sitio» y «Cómo llegar».
 * La entrada/salida la anima la página (`animate.enter` / `animate.leave`).
 * En táctil se puede arrastrar hacia abajo para cerrarlo; también se cierra
 * con el botón de cerrar, con Escape y con un clic en el mapa.
 */
@Component({
  selector: 'app-place-sheet',
  imports: [Icon, PlacePin],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    '(document:keydown.escape)': 'dismiss.emit()',
  },
  templateUrl: './place-sheet.html',
})
export class PlaceSheet {
  readonly place = input.required<Place>();
  /** Resultado de «Apto para mí» si hay sesión real con perfil y consentimiento. */
  readonly fit = input<Fit | null>(null);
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

  protected readonly categoryLabel = computed(
    () => PLACE_CATEGORY_META[this.place().category].label,
  );

  protected readonly directionsUrl = computed(
    () =>
      `https://www.google.com/maps/dir/?api=1&destination=${this.place().latitude},${this.place().longitude}`,
  );

  protected readonly resultState = computed<AccessibilityState>(() => {
    const fit = this.fit();
    return fit?.available && fit.result
      ? FIT_RESULT_META[fit.result].state
      : this.place().overallState;
  });

  protected readonly resultText = computed(
    () => fitLabelText(this.fit()) ?? ACCESSIBILITY_STATE_META[this.place().overallState].label,
  );

  protected readonly visibleDimensions = computed(() =>
    this.place()
      .dimensions.filter((dimension) => dimension.state !== 'no_data')
      .slice(0, 4),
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

  protected stateLabel(state: AccessibilityState): string {
    return ACCESSIBILITY_STATE_META[state].label;
  }

  protected stateDot(state: AccessibilityState): string {
    return ACCESSIBILITY_STATE_META[state].dotClass;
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
