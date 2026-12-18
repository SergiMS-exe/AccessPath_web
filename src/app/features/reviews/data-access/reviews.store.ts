import { isPlatformBrowser } from '@angular/common';
import { Injectable, PLATFORM_ID, effect, inject, signal } from '@angular/core';

import { AuthStore } from '../../../core/auth/auth.store';
import { NavigationCountsService } from '../../../core/layout/navigation-counts.service';

export interface RecentRating {
  readonly placeId: string;
  readonly name: string;
  readonly address: string;
  readonly ratedAt: string;
}

const KEY_PREFIX = 'ap_recent_ratings';

/**
 * Historial local de valoraciones recientes. El backend no expone todavía un
 * endpoint "mis valoraciones"; esto mantiene la sección útil y honesta hasta
 * que exista (ver docs/PLAN_TECNICO_PENDIENTE.md).
 */
@Injectable({ providedIn: 'root' })
export class ReviewsStore {
  private readonly auth = inject(AuthStore);
  private readonly isBrowser = isPlatformBrowser(inject(PLATFORM_ID));
  private readonly counts = inject(NavigationCountsService);
  private readonly _items = signal<readonly RecentRating[]>(this.read());

  readonly items = this._items.asReadonly();

  constructor() {
    // Al cambiar de cuenta o entrar/salir de demo, relee el historial correcto.
    effect(() => {
      this.auth.user();
      this.auth.isDemo();
      const items = this.read();
      this._items.set(items);
      this.counts.setReviews(items.length);
    });
  }

  record(place: { id: string; name: string; address: string }): void {
    const next = [
      {
        placeId: place.id,
        name: place.name,
        address: place.address,
        ratedAt: new Date().toISOString(),
      },
      ...this._items().filter((item) => item.placeId !== place.id),
    ].slice(0, 50);
    this._items.set(next);
    this.counts.setReviews(next.length);
    this.write(next);
  }

  clear(): void {
    this._items.set([]);
    this.counts.setReviews(0);
    this.write([]);
  }

  private storageKey(): string {
    const user = this.auth.user();
    if (user) {
      return `${KEY_PREFIX}_user_${user.id}`;
    }
    return this.auth.isDemo() ? `${KEY_PREFIX}_demo` : KEY_PREFIX;
  }

  private read(): RecentRating[] {
    if (!this.isBrowser) {
      return [];
    }
    try {
      const raw = localStorage.getItem(this.storageKey());
      const parsed = raw ? (JSON.parse(raw) as RecentRating[]) : [];
      return Array.isArray(parsed) ? parsed.filter((item) => item?.placeId) : [];
    } catch {
      return [];
    }
  }

  private write(items: readonly RecentRating[]): void {
    if (this.isBrowser) {
      localStorage.setItem(this.storageKey(), JSON.stringify(items));
    }
  }
}
