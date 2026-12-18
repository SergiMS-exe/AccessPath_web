import { isPlatformBrowser } from '@angular/common';
import { Injectable, PLATFORM_ID, effect, inject, signal } from '@angular/core';

const KEY_THEME = 'ap_theme_dark';

/**
 * Tema claro/oscuro con la misma paleta que `Theme.kt`. En móvil respeta el
 * ajuste del sistema; el usuario puede forzarlo desde el drawer o ajustes.
 */
@Injectable({ providedIn: 'root' })
export class ThemeService {
  private readonly isBrowser = isPlatformBrowser(inject(PLATFORM_ID));
  private readonly _dark = signal<boolean>(this.readInitial());

  readonly dark = this._dark.asReadonly();

  constructor() {
    effect(() => {
      if (!this.isBrowser) {
        return;
      }
      const dark = this._dark();
      document.documentElement.classList.toggle('dark', dark);
      localStorage.setItem(KEY_THEME, dark ? '1' : '0');
    });
  }

  setDark(dark: boolean): void {
    this._dark.set(dark);
  }

  toggle(): void {
    this._dark.update((dark) => !dark);
  }

  private readInitial(): boolean {
    if (!this.isBrowser) {
      return false;
    }
    const stored = localStorage.getItem(KEY_THEME);
    if (stored === '1' || stored === '0') {
      return stored === '1';
    }
    return window.matchMedia?.('(prefers-color-scheme: dark)').matches ?? false;
  }
}
