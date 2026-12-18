import { isPlatformBrowser } from '@angular/common';
import { Injectable, PLATFORM_ID, inject, signal } from '@angular/core';

/** Breakpoint `lg` de Tailwind: por debajo, la web usa la UI 1:1 del móvil. */
const MOBILE_QUERY = '(max-width: 1023.98px)';

@Injectable({ providedIn: 'root' })
export class ViewportService {
  private readonly isBrowser = isPlatformBrowser(inject(PLATFORM_ID));
  private readonly _mobile = signal(
    this.isBrowser ? window.matchMedia(MOBILE_QUERY).matches : false,
  );

  readonly isMobile = this._mobile.asReadonly();

  constructor() {
    if (!this.isBrowser) {
      return;
    }
    const query = window.matchMedia(MOBILE_QUERY);
    const update = () => this._mobile.set(query.matches);
    query.addEventListener('change', update);
  }
}
