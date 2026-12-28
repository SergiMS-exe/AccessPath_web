import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';

import { MobileHeader } from '../../../../core/layout/mobile-header/mobile-header';
import { apiErrorMessage } from '../../../../core/http/api-error';
import { Button } from '../../../../shared/ui/button/button';
import { FitHttp, FitStore, type Priority } from '../../../places';

const OPTIONS: readonly { value: Priority['level']; text: string }[] = [
  { value: 'imprescindible', text: 'Imprescindible' },
  { value: 'preferible', text: 'Preferible' },
  { value: 'no_afecta', text: 'No me afecta' },
];

/** Elegir qué criterios son imprescindibles, preferibles o no te afectan. */
@Component({
  selector: 'app-priorities-page',
  imports: [MobileHeader, Button, RouterLink],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <app-mobile-header title="Mis prioridades" />
    <div class="mx-auto w-full max-w-3xl px-4 pb-12 lg:px-6 lg:py-8">
      <h1 class="hidden text-[28px] font-semibold text-ink lg:block">Mis prioridades</h1>
      <p class="mt-2 text-[13px] text-ink-2">
        «Apto para mí» usa estas prioridades. Partimos de una propuesta según las necesidades que
        elegiste; cámbiala como prefieras. Se borran si retiras tu perfil.
      </p>
      @if (error()) {
        <p class="mt-3 rounded-xl bg-error/10 px-4 py-2.5 text-[13px] text-error" role="alert">
          {{ error() }}
        </p>
      }
      @if (loading()) {
        <p class="mt-4 text-[13px] text-ink-3" role="status">Cargando…</p>
      } @else if (items().length === 0) {
        <p class="mt-4 text-[14px] text-ink-2">
          Aún no hay prioridades: elige tus necesidades en
          <a routerLink="/perfil" class="text-primary underline">tu perfil</a>.
        </p>
      }
      <ul class="mt-4 flex flex-col gap-3">
        @for (it of items(); track it.criterion_key) {
          <li class="rounded-2xl bg-surface p-3 shadow-e1">
            <label
              class="block text-[14px] font-medium text-ink"
              [attr.for]="'prio-' + it.criterion_key"
            >
              {{ it.prompt }}
            </label>
            <select
              [id]="'prio-' + it.criterion_key"
              class="mt-2 min-h-11 w-full rounded-xl border border-line bg-surface px-3 text-[14px] text-ink"
              [value]="it.level"
              (change)="change(it, $any($event.target).value)"
            >
              @for (o of options; track o.value) {
                <option [value]="o.value">{{ o.text }}</option>
              }
            </select>
            @if (it.custom) {
              <p class="mt-1 text-[12px] text-ink-3">Cambiado por ti.</p>
            }
          </li>
        }
      </ul>
      <div class="mt-5">
        <app-button
          variant="outlined"
          [loading]="busy()"
          loadingLabel="Restableciendo"
          (click)="reset()"
        >
          Restablecer a las de serie
        </app-button>
      </div>
    </div>
  `,
})
export class PrioritiesPage {
  private readonly http = inject(FitHttp);
  private readonly fit = inject(FitStore);
  protected readonly options = OPTIONS;
  protected readonly items = signal<readonly Priority[]>([]);
  protected readonly loading = signal(true);
  protected readonly busy = signal(false);
  protected readonly error = signal<string | null>(null);

  constructor() {
    void this.load();
  }

  private async load(): Promise<void> {
    this.loading.set(true);
    try {
      this.items.set(await this.http.priorities());
    } catch (e) {
      this.error.set(apiErrorMessage(e, 'No se pudieron cargar tus prioridades.'));
    } finally {
      this.loading.set(false);
    }
  }

  protected async change(item: Priority, level: Priority['level']): Promise<void> {
    this.error.set(null);
    try {
      await this.http.setPriority(item.criterion_key, level);
      this.fit.invalidate();
      this.items.update((list) =>
        list.map((i) =>
          i.criterion_key === item.criterion_key ? { ...i, level, custom: level !== i.default } : i,
        ),
      );
    } catch (e) {
      this.error.set(apiErrorMessage(e, 'No se pudo guardar.'));
    }
  }

  protected async reset(): Promise<void> {
    this.busy.set(true);
    try {
      await this.http.reset();
      this.fit.invalidate();
      await this.load();
    } catch (e) {
      this.error.set(apiErrorMessage(e, 'No se pudo restablecer.'));
    } finally {
      this.busy.set(false);
    }
  }
}
