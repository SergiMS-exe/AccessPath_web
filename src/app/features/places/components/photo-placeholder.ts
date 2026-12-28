import { ChangeDetectionStrategy, Component, computed, inject, input, signal } from '@angular/core';

import { ThemeService } from '../../../core/config/theme.service';
import { Icon } from '../../../shared/ui/icon/icon';

/**
 * Placeholder visual de foto: degradado determinista derivado del seed, igual
 * que `PhotoPlaceholder` en Compose. Si el seed es una URL real, carga la
 * imagen con fallback al degradado.
 */
@Component({
  selector: 'app-photo-placeholder',
  imports: [Icon],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="relative h-full w-full overflow-hidden" [style.background]="gradient()">
      @if (isUrl() && !failed()) {
        <img
          [src]="seed()"
          [alt]="alt()"
          loading="lazy"
          class="h-full w-full object-cover"
          (error)="failed.set(true)"
        />
      } @else {
        <span class="absolute inset-0 grid place-items-center text-white/60">
          <app-icon name="image" [size]="32" />
        </span>
      }
    </div>
  `,
})
export class PhotoPlaceholder {
  private readonly theme = inject(ThemeService);

  readonly seed = input('');
  /** Texto alternativo; vacío = decorativa. */
  readonly alt = input('');
  readonly failed = signal(false);

  protected readonly isUrl = computed(() => /^(https?:)?\/\//.test(this.seed()));

  protected readonly gradient = computed(() => {
    const seed = this.seed();
    let hash = 0;
    for (let i = 0; i < seed.length; i += 1) {
      hash = (hash << 5) - hash + seed.charCodeAt(i);
      hash |= 0;
    }
    const hue = Math.abs(hash) % 360;
    const dark = this.theme.dark();
    const top = `hsl(${hue} 45% ${dark ? 40 : 78}%)`;
    const bottom = `hsl(${(hue + 28) % 360} 55% ${dark ? 26 : 62}%)`;
    return `linear-gradient(135deg, ${top}, ${bottom})`;
  });
}
