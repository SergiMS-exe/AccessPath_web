import {
  AfterViewInit,
  Directive,
  ElementRef,
  OnDestroy,
  OnInit,
  inject,
  input,
} from '@angular/core';

const FOCUSABLE_SELECTOR = [
  'a[href]',
  'area[href]',
  'button:not([disabled])',
  'input:not([disabled]):not([type="hidden"])',
  'select:not([disabled])',
  'textarea:not([disabled])',
  'iframe',
  'summary',
  '[contenteditable="true"]',
  '[tabindex]:not([tabindex="-1"])',
].join(',');

/** Elementos enfocables y visibles dentro de un contenedor. */
export function focusableElements(root: HTMLElement): HTMLElement[] {
  return Array.from(root.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR)).filter((element) => {
    if (element.hasAttribute('hidden') || element.getAttribute('aria-hidden') === 'true') {
      return false;
    }
    if (element.closest('[inert]')) {
      return false;
    }
    const style = window.getComputedStyle(element);
    return (
      style.display !== 'none' &&
      style.visibility !== 'hidden' &&
      element.getClientRects().length > 0
    );
  });
}

/**
 * Atrapa el foco dentro de un diálogo mientras está montado: mueve el foco
 * inicial al primer control (o al selector indicado) y lo devuelve al elemento
 * que abrió el diálogo al desmontarse.
 */
@Directive({
  selector: '[appFocusTrap]',
  host: {
    '(keydown)': 'onKeydown($event)',
  },
})
export class FocusTrap implements OnInit, AfterViewInit, OnDestroy {
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  private previouslyFocused: HTMLElement | null = null;

  /** Selector opcional del elemento que debe recibir el foco al abrir. */
  readonly initial = input<string | null>(null, { alias: 'appFocusTrap' });

  ngOnInit(): void {
    this.previouslyFocused =
      typeof document !== 'undefined' && document.activeElement instanceof HTMLElement
        ? document.activeElement
        : null;
  }

  ngAfterViewInit(): void {
    const root = this.host.nativeElement;
    const selector = this.initial();
    const target =
      (selector ? root.querySelector<HTMLElement>(selector) : null) ??
      focusableElements(root)[0] ??
      root;
    target.focus({ preventScroll: true });
  }

  ngOnDestroy(): void {
    const previous = this.previouslyFocused;
    if (!previous) {
      return;
    }
    setTimeout(() => {
      if (!previous.isConnected) {
        return;
      }
      const active = document.activeElement;
      if (!active || active === document.body || !active.isConnected) {
        previous.focus({ preventScroll: true });
      }
    });
  }

  protected onKeydown(event: KeyboardEvent): void {
    if (event.key !== 'Tab') {
      return;
    }
    const root = this.host.nativeElement;
    const items = focusableElements(root);
    if (items.length === 0) {
      event.preventDefault();
      root.focus({ preventScroll: true });
      return;
    }
    const first = items[0];
    const last = items[items.length - 1];
    const active = document.activeElement;
    if (event.shiftKey) {
      if (active === first || active === root || !root.contains(active)) {
        event.preventDefault();
        last.focus();
      }
    } else if (active === last || active === root || !root.contains(active)) {
      event.preventDefault();
      first.focus();
    }
  }
}
