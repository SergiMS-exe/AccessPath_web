import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';

import { Icon } from '../icon/icon';
import { Spinner } from '../spinner/spinner';

export type ButtonVariant = 'filled' | 'outlined' | 'text' | 'surface' | 'danger';
export type ButtonSize = 'sm' | 'md' | 'lg';

/**
 * Botón Material. Réplica de `Button`, `OutlinedButton` y `TextButton` de
 * Material 3 usados en la app móvil: radios 12–16 px y altura mínima 48/56.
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
      sm: 'min-h-9 px-3 text-[13px]',
      md: 'min-h-12 px-4 text-[14px]',
      lg: 'min-h-14 px-5 text-[15px]',
    };
    const variants: Record<ButtonVariant, string> = {
      filled: 'bg-primary text-on-primary shadow-e1 hover:brightness-110',
      outlined: 'border border-line text-primary bg-transparent hover:bg-primary/6',
      text: 'text-primary bg-transparent hover:bg-primary/6 px-3',
      surface: 'bg-surface text-ink border border-line shadow-e1 hover:bg-surface-variant',
      danger: 'bg-error text-white shadow-e1 hover:brightness-110',
    };
    const radius: Record<'md' | 'lg' | 'full', string> = {
      md: 'rounded-xl',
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
