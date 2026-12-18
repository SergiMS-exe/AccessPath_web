import { ChangeDetectionStrategy, Component, computed, input, output, signal } from '@angular/core';

import { Icon } from '../icon/icon';
import { Spinner } from '../spinner/spinner';

let nextFieldId = 1;

/**
 * Campo de texto tipo Material 3 con label flotante, replicando el
 * `OutlinedTextField` de la app móvil (contenedor `surfaceVariant`, radio 12,
 * label que sube al enfocar o escribir).
 */
@Component({
  selector: 'app-text-field',
  imports: [Icon, Spinner],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="w-full">
      <div
        class="flex items-center gap-3 rounded-xl px-4 transition-shadow duration-150"
        [class]="containerClasses()"
      >
        @if (leadingIcon()) {
          <app-icon [name]="leadingIcon()!" [size]="22" class="text-ink-2" />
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
            class="peer w-full appearance-none border-0 bg-transparent pb-1.5 pt-5 text-[15px] text-ink outline-none placeholder:text-transparent disabled:opacity-60"
            (input)="onInput($event)"
            (keydown.enter)="submit.emit()"
            (focus)="focused.set(true)"
            (blur)="focused.set(false)"
          />
          <label
            [for]="id"
            class="pointer-events-none absolute left-0 top-4 origin-left text-[14px] text-ink-2 transition-all duration-150 peer-focus:top-1.5 peer-focus:text-[11px] peer-focus:text-primary peer-[:not(:placeholder-shown)]:top-1.5 peer-[:not(:placeholder-shown)]:text-[11px]"
            [class.text-primary]="focused()"
            >{{ label() }}</label
          >
          @if (loading()) {
            <span class="absolute right-0 top-4 text-primary"><app-spinner [size]="16" /></span>
          }
        </div>

        @if (trailingIcon()) {
          <button
            type="button"
            class="grid size-10 place-items-center rounded-full text-ink-2 transition-colors hover:bg-ink/6"
            [attr.aria-label]="trailingLabel()"
            [attr.aria-pressed]="trailingPressed()"
            (click)="trailingClick.emit()"
          >
            <app-icon [name]="trailingIcon()!" [size]="22" />
          </button>
        }

        <ng-content select="[apTrailing]" />
      </div>

      @if (error()) {
        <p [id]="id + '-error'" class="mt-1 px-1 text-[12px] text-error" role="alert">
          {{ error() }}
        </p>
      } @else if (hint()) {
        <p [id]="id + '-hint'" class="mt-1 px-1 text-[12px] text-ink-3">{{ hint() }}</p>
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
  protected readonly focused = signal(false);

  protected readonly effectiveType = computed(() => {
    if (this.type() !== 'password') {
      return this.type();
    }
    return this.passwordVisible() ? 'text' : 'password';
  });

  protected readonly containerClasses = computed(() =>
    this.error()
      ? 'bg-surface-variant ring-1 ring-error'
      : 'bg-surface-variant ring-1 ring-transparent focus-within:ring-primary/70',
  );

  protected onInput(event: Event): void {
    this.valueChange.emit((event.target as HTMLInputElement).value);
  }
}
