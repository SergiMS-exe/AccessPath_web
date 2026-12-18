import { ChangeDetectionStrategy, Component, input, model } from '@angular/core';

/** Switch Material 3 con el mismo tamaño y colores que `DrawerMenu.kt`. */
@Component({
  selector: 'app-switch',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <button
      type="button"
      role="switch"
      [attr.aria-checked]="checked()"
      [attr.aria-label]="label()"
      [disabled]="disabled()"
      class="relative inline-flex h-8 w-[52px] flex-none items-center rounded-full border-2 border-transparent transition-colors duration-200 disabled:opacity-50"
      [class.bg-primary]="checked()"
      [class.bg-line-strong]="!checked()"
      (click)="toggle()"
    >
      <span
        class="pointer-events-none inline-block size-6 rounded-full bg-white shadow transition-transform duration-200"
        [class.translate-x-5]="checked()"
        [class.translate-x-0]="!checked()"
      ></span>
    </button>
  `,
})
export class Switch {
  readonly checked = model(false);
  readonly label = input('Activar');
  readonly disabled = input(false);

  protected toggle(): void {
    this.checked.set(!this.checked());
  }
}
