import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';
import { ThemeService } from '../../../core/config/theme.service';

/**
 * Marca de AccessPath: una persona en silla de ruedas avanzando por una línea
 * de ruta. Usa los tokens de la app para adaptarse a claro y oscuro; la silla
 * se dibuja en tinta y el camino en el azul señal.
 */
@Component({
  selector: 'app-logo',
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './logo.html',
})
export class Logo {
  private readonly theme = inject(ThemeService);

  readonly markSize = input(40);
  readonly wordSize = input(19);
  readonly wordmark = input(true);
  /** Tinta de la silla: sigue al token de texto y se puede forzar sobre paneles de tinta. */
  readonly onInk = input(false);

  protected readonly ink = computed(() => (this.onInk() ? 'var(--ap-canvas)' : 'var(--ap-ink)'));
  protected readonly plate = computed(() => (this.onInk() ? 'var(--ap-ink)' : 'var(--ap-background)'));
}
