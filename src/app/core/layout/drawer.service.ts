import { Injectable, signal } from '@angular/core';

/** Drawer lateral móvil compartido por todas las pantallas (como en la app). */
@Injectable({ providedIn: 'root' })
export class DrawerService {
  private readonly _open = signal(false);
  readonly open = this._open.asReadonly();

  show(): void {
    this._open.set(true);
  }

  hide(): void {
    this._open.set(false);
  }

  toggle(): void {
    this._open.update((open) => !open);
  }
}
