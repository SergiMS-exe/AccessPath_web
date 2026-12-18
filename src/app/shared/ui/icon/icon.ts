import { ChangeDetectionStrategy, Component, input } from '@angular/core';

/**
 * Icono Material (`material-icons`), la misma familia que usa Compose en la
 * app móvil. El tamaño se controla con `size` o con clases de texto.
 */
@Component({
  selector: 'app-icon',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <span
      class="material-icons"
      [style.font-size.px]="size()"
      [attr.aria-hidden]="label() ? null : 'true'"
      [attr.aria-label]="label() || null"
      [attr.role]="label() ? 'img' : null"
      >{{ name() }}</span
    >
  `,
  styles: `
    :host {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      flex: none;
    }
  `,
})
export class Icon {
  readonly name = input.required<string>();
  readonly size = input(24);
  /** Si se indica, el icono es informativo y necesita etiqueta accesible. */
  readonly label = input<string | null>(null);
}
