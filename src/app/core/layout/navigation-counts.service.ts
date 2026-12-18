import { Injectable, signal } from '@angular/core';

/**
 * Contadores de navegación que las features publican y el layout consume.
 * Vive en `core` para que sidebar/drawer no dependan de `features`.
 */
@Injectable({ providedIn: 'root' })
export class NavigationCountsService {
  private readonly _saved = signal(0);
  private readonly _reviews = signal(0);
  private readonly _needs = signal(0);

  readonly saved = this._saved.asReadonly();
  readonly reviews = this._reviews.asReadonly();
  readonly needs = this._needs.asReadonly();

  setSaved(count: number): void {
    this._saved.set(count);
  }

  setReviews(count: number): void {
    this._reviews.set(count);
  }

  setNeeds(count: number): void {
    this._needs.set(count);
  }
}
