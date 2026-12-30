import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';

import { Icon } from '../icon/icon';
import { Spinner } from '../spinner/spinner';

export type ButtonVariant = 'filled' | 'outlined' | 'text' | 'surface' | 'danger';
export type ButtonSize = 'sm' | 'md' | 'lg';

/**
 * Botón Material. Réplica de `Button`, `OutlinedButton` y `TextButton` de
 * Material 3 usados en la app móvil. Solo el principal va en morado sólido.
 */
@Component({
  selector: 'app-button',
  imports: [Icon, Spinner],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <button
      [type]="type()"
      [disabled]="disabled() || loading()"
      [class]="classes()"
      [attr.aria-busy]="loading() ? 'true' : null"
    >
      @if (loading()) {
        <app-spinner [size]="18" [label]="loadingLabel()" />
      } @else if (icon() && iconPosition() === 'start') {
        <app-icon [name]="icon()!" [size]="iconSize()" />
      }
      <ng-content />
      @if (!loading() && icon() && iconPosition() === 'end') {
        <app-icon [name]="icon()!" [size]="iconSize()" />
      }
    </button>
  `,
})
export class Button {
  readonly variant = input<ButtonVariant>('filled');
  readonly size = input<ButtonSize>('md');
  readonly type = input<'button' | 'submit' | 'reset'>('button');
  readonly disabled = input(false);
  readonly loading = input(false);
  readonly loadingLabel = input('Cargando');
  readonly block = input(false);
  readonly icon = input<string | null>(null);
  readonly iconPosition = input<'start' | 'end'>('start');
  readonly rounded = input<'md' | 'lg' | 'full'>('md');

  protected readonly iconSize = computed(() => (this.size() === 'sm' ? 18 : 20));

  protected readonly classes = computed(() => {
    const base =
      'inline-flex items-center justify-center gap-2 font-medium transition-[background-color,box-shadow,transform,color] duration-150 active:scale-[0.985] disabled:pointer-events-none disabled:opacity-50 select-none';
    const sizes: Record<ButtonSize, string> = {
      sm: 'min-h-11 px-3 text-[15px]',
      md: 'min-h-[50px] px-[22px] text-[17px]',
      lg: 'min-h-[54px] px-[22px] text-[17px]',
    };
    const variants: Record<ButtonVariant, string> = {
      filled: 'bg-primary text-on-primary hover:bg-primary-variant',
      outlined: 'border border-line-strong bg-surface text-ink hover:bg-surface-variant',
      text: 'text-primary bg-transparent hover:bg-surface-variant px-3',
      surface: 'bg-surface text-ink border border-line-strong hover:bg-surface-variant',
      danger: 'bg-error text-white hover:opacity-90 dark:text-black',
    };
    const radius: Record<'md' | 'lg' | 'full', string> = {
      md: 'rounded-[10px]',
      lg: 'rounded-2xl',
      full: 'rounded-full',
    };
    return [
      base,
      sizes[this.size()],
      variants[this.variant()],
      radius[this.rounded()],
      this.block() ? 'w-full' : '',
    ].join(' ');
  });
}
