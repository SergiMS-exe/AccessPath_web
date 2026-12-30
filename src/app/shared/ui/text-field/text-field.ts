import { ChangeDetectionStrategy, Component, computed, input, output } from '@angular/core';

import { Icon } from '../icon/icon';
import { Spinner } from '../spinner/spinner';

let nextFieldId = 1;

/**
 * Campo de texto con la etiqueta siempre visible encima y borde `lineStrong`.
 */
@Component({
  selector: 'app-text-field',
  imports: [Icon, Spinner],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="w-full">
      <label [for]="id" class="mb-1.5 block text-[17px] font-medium text-ink">{{ label() }}</label>
      <div
        class="flex min-h-[54px] items-center gap-3 rounded-[10px] border bg-surface pl-4 pr-1.5 transition-shadow duration-150"
        [class]="containerClasses()"
      >
        @if (leadingIcon()) {
          <app-icon [name]="leadingIcon()!" [size]="18" class="text-ink-2" />
        }

        <div class="relative min-w-0 flex-1">
          <input
            [id]="id"
            [type]="effectiveType()"
            [value]="value()"
            [name]="name()"
            [autocomplete]="autocomplete()"
            [disabled]="disabled()"
            [readonly]="readonly()"
            [placeholder]="placeholder()"
            [attr.inputmode]="inputmode()"
            [attr.aria-invalid]="error() ? 'true' : null"
            [attr.aria-describedby]="error() ? id + '-error' : hint() ? id + '-hint' : null"
            [attr.enterkeyhint]="enterKeyHint()"
            class="h-[52px] w-full appearance-none border-0 bg-transparent text-[17px] text-ink outline-none placeholder:text-ink-3 disabled:opacity-60"
            (input)="onInput($event)"
            (keydown.enter)="submit.emit()"
          />
          @if (loading()) {
            <span class="absolute right-0 top-[18px] text-primary"
              ><app-spinner [size]="16"
            /></span>
          }
        </div>

        @if (trailingIcon()) {
          <button
            type="button"
            class="grid size-11 flex-none place-items-center rounded-[10px] text-ink-2 transition-colors hover:bg-ink/6"
            [attr.aria-label]="trailingLabel()"
            [attr.aria-pressed]="trailingPressed()"
            (click)="trailingClick.emit()"
          >
            <app-icon [name]="trailingIcon()!" [size]="20" />
          </button>
        }

        <ng-content select="[apTrailing]" />
      </div>

      @if (error()) {
        <p [id]="id + '-error'" class="mt-1 text-[15px] text-error" role="alert">
          {{ error() }}
        </p>
      } @else if (hint()) {
        <p [id]="id + '-hint'" class="mt-1 text-[15px] text-ink-3">{{ hint() }}</p>
      }
    </div>
  `,
})
export class TextField {
  readonly id = `ap-field-${nextFieldId++}`;
  readonly label = input.required<string>();
  readonly value = input('');
  readonly type = input<'text' | 'email' | 'password' | 'search' | 'number'>('text');
  readonly name = input('');
  readonly autocomplete = input('off');
  readonly placeholder = input(' ');
  readonly leadingIcon = input<string | null>(null);
  readonly trailingIcon = input<string | null>(null);
  readonly trailingLabel = input<string | null>(null);
  readonly trailingPressed = input(false);
  readonly disabled = input(false);
  readonly readonly = input(false);
  readonly loading = input(false);
  readonly error = input<string | null>(null);
  readonly hint = input<string | null>(null);
  readonly inputmode = input<string | null>(null);
  readonly enterKeyHint = input<string | null>(null);
  readonly passwordVisible = input(false);

  readonly valueChange = output<string>();
  readonly trailingClick = output<void>();
  readonly submit = output<void>();

  protected readonly effectiveType = computed(() => {
    if (this.type() !== 'password') {
      return this.type();
    }
    return this.passwordVisible() ? 'text' : 'password';
  });

  protected readonly containerClasses = computed(() =>
    this.error()
      ? 'border-error ring-1 ring-error'
      : 'border-line-strong focus-within:border-primary focus-within:ring-1 focus-within:ring-primary',
  );

  protected onInput(event: Event): void {
    this.valueChange.emit((event.target as HTMLInputElement).value);
  }
}
