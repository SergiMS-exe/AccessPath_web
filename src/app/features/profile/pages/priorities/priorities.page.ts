import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';

import { MobileHeader } from '../../../../core/layout/mobile-header/mobile-header';
import { apiErrorMessage } from '../../../../core/http/api-error';
import { FitHttp, FitStore, type Priority } from '../../../places';

const OPTIONS: readonly { value: Priority['level']; text: string }[] = [
  { value: 'imprescindible', text: 'Imprescindible' },
  { value: 'preferible', text: 'Preferible' },
  { value: 'no_afecta', text: 'No me afecta' },
];

/** Elegir qué criterios son imprescindibles, preferibles o no te afectan. */
@Component({
  selector: 'app-priorities-page',
  imports: [MobileHeader, RouterLink],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <app-mobile-header title="" [back]="true" />
    <div class="mx-auto w-full max-w-[860px] px-4 pb-12 pt-2 lg:px-8 lg:py-12">
      <h1
        class="m-0 text-[30px] font-semibold leading-[1.12] tracking-[-0.03em] text-ink lg:text-[38px]"
      >
        Mis prioridades
      </h1>
      <p class="mt-2 max-w-[38em] text-[17px] leading-relaxed text-ink-2">
        Si falla algo imprescindible, el sitio no encaja. Si falla algo preferible, te avisamos.
      </p>

      @if (error()) {
        <p class="mt-3 rounded-xl bg-error/10 px-4 py-2.5 text-[15px] text-error" role="alert">
          {{ error() }}
        </p>
      }
      @if (loading()) {
        <p class="mt-4 text-[15px] text-ink-3" role="status">Cargando…</p>
      } @else if (items().length === 0) {
        <p class="mt-4 text-[17px] text-ink-2">
          Aún no hay prioridades: elige tus necesidades en
          <a routerLink="/perfil" class="text-primary underline">tu perfil</a>.
        </p>
      } @else {
        <div class="mt-6 overflow-x-auto">
          <table class="w-full min-w-[620px] border-collapse text-left">
            <thead>
              <tr>
                <th
                  scope="col"
                  class="w-[46%] border-b-2 border-ink pb-3 pr-3 text-[16px] font-semibold text-ink"
                >
                  Criterio
                </th>
                @for (o of options; track o.value) {
                  <th
                    scope="col"
                    class="w-[18%] border-b-2 border-ink pb-3 pr-3 text-[16px] font-semibold text-ink"
                  >
                    {{ o.text }}
                  </th>
                }
              </tr>
            </thead>
            <tbody>
              @for (it of items(); track it.criterion_key) {
                <tr>
                  <th
                    scope="row"
                    class="border-b border-line py-1 pr-3 text-[17px] font-medium leading-snug text-ink lg:text-[18px]"
                  >
                    {{ it.prompt }}
                    @if (it.custom) {
                      <span class="mt-0.5 block text-[15px] font-normal text-ink-3"
                        >Cambiado por ti.</span
                      >
                    }
                  </th>
                  @for (o of options; track o.value) {
                    <td class="border-b border-line py-1 pr-3">
                      <label class="flex size-12 cursor-pointer items-center">
                        <input
                          type="radio"
                          class="size-6 accent-[var(--ap-primary)]"
                          [name]="'prio-' + it.criterion_key"
                          [attr.aria-label]="it.prompt + ': ' + o.text"
                          [checked]="it.level === o.value"
                          (change)="change(it, o.value)"
                        />
                      </label>
                    </td>
                  }
                </tr>
              }
            </tbody>
          </table>
        </div>
        <div class="mt-6">
          <button
            type="button"
            class="min-h-12 text-[17px] text-primary underline underline-offset-4 disabled:opacity-50"
            [disabled]="busy()"
            (click)="reset()"
          >
            {{ busy() ? 'Restableciendo…' : 'Volver a la propuesta inicial' }}
          </button>
        </div>
      }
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
