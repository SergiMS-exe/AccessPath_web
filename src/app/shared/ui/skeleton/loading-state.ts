import { DestroyRef, Signal, effect, inject, signal, untracked } from '@angular/core';

export interface DelayedLoadingOptions {
  /** Tiempo de espera antes de mostrar el indicador (evita parpadeos). */
  readonly delay?: number;
  /** Tiempo minimo que el indicador permanece visible una vez mostrado. */
  readonly minVisible?: number;
}

/**
 * Retrasa la aparicion del estado de carga para no parpadear en respuestas
 * rapidas y mantiene el indicador un minimo visible cuando la carga es lenta.
 * Debe llamarse en un contexto de inyeccion (inicializador de campo o
 * constructor de un componente/directiva).
 */
export function delayedLoading(
  loading: () => boolean,
  options: DelayedLoadingOptions = {},
): Signal<boolean> {
  const delay = options.delay ?? 250;
  const minVisible = options.minVisible ?? 450;
  const show = signal(false);
  const destroyRef = inject(DestroyRef);

  let shownAt = 0;
  let showTimer: ReturnType<typeof setTimeout> | undefined;
  let hideTimer: ReturnType<typeof setTimeout> | undefined;
  let destroyed = false;

  const clearShowTimer = (): void => {
    if (showTimer !== undefined) {
      clearTimeout(showTimer);
      showTimer = undefined;
    }
  };

  const clearHideTimer = (): void => {
    if (hideTimer !== undefined) {
      clearTimeout(hideTimer);
      hideTimer = undefined;
    }
  };

  destroyRef.onDestroy(() => {
    destroyed = true;
    clearShowTimer();
    clearHideTimer();
  });

  effect(() => {
    const isLoading = loading();
    untracked(() => {
      if (isLoading) {
        clearHideTimer();
        if (show() || showTimer !== undefined) {
          return;
        }
        showTimer = setTimeout(() => {
          showTimer = undefined;
          if (destroyed) {
            return;
          }
          shownAt = Date.now();
          show.set(true);
        }, delay);
        return;
      }

      clearShowTimer();
      if (!show() || hideTimer !== undefined) {
        return;
      }
      const remaining = minVisible - (Date.now() - shownAt);
      hideTimer = setTimeout(
        () => {
          hideTimer = undefined;
          if (destroyed) {
            return;
          }
          show.set(false);
        },
        Math.max(0, remaining),
      );
    });
  });

  return show.asReadonly();
}
