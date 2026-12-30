import {
  ChangeDetectionStrategy,
  Component,
  Injectable,
  computed,
  inject,
  input,
} from '@angular/core';

/** Contador por aplicación para que los id de SVG sean únicos y estables en SSR. */
@Injectable({ providedIn: 'root' })
class LogoIdService {
  private next = 0;

  nextId(): string {
    this.next += 1;
    return `ap-logo-${this.next}`;
  }
}

/**
 * Marca de AccessPath: una persona de brazos abiertos cuyo cuerpo es un camino.
 * A partir de 48 px usa el icono completo con la línea discontinua; por debajo,
 * la versión simplificada. Con `symbol` se pinta solo la figura en morado,
 * sin el cuadrado, para fondos suaves.
 */
@Component({
  selector: 'app-logo',
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './logo.html',
})
export class Logo {
  private readonly uid = inject(LogoIdService).nextId();

  protected readonly clipId = `${this.uid}-clip`;
  protected readonly maskId = `${this.uid}-mask`;

  readonly markSize = input(40);
  readonly wordSize = input(19);
  readonly wordmark = input(true);
  /** Solo la figura, en el color primario. */
  readonly symbol = input(false);

  protected readonly figure = computed(() => (this.symbol() ? 'var(--ap-primary)' : '#ffffff'));

  /** Por debajo de 48 px no lleva la línea discontinua. */
  protected readonly small = computed(() => this.markSize() < 48);
}
