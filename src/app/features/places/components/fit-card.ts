import {
  ChangeDetectionStrategy,
  Component,
  effect,
  inject,
  input,
  signal,
  untracked,
} from '@angular/core';
import { RouterLink } from '@angular/router';

import { Icon } from '../../../shared/ui/icon/icon';
import { shortDate } from '../../../shared/domain/format';
import { FitHttp, type Fit, type FitItem, type FitResultKey } from '../data-access/fit.http';

const META: Record<FitResultKey, { icon: string; box: string; text: string }> = {
  encaja: { icon: 'check_circle', box: 'bg-success/12', text: 'text-success' },
  con_reservas: { icon: 'warning', box: 'bg-warning/15', text: 'text-warning' },
  no_encaja: { icon: 'cancel', box: 'bg-error/10', text: 'text-error' },
  faltan_datos: { icon: 'help', box: 'bg-surface-variant', text: 'text-ink-2' },
};

/**
 * «Apto para mí»: resultado personalizado con texto e icono (nunca solo color) y
 * el motivo: qué se cumple, qué falla y qué falta por confirmar. Se distingue del
 * semáforo general. Si no hay sesión, perfil o consentimiento, solo muestra una
 * invitación discreta; el resto de la ficha sigue igual.
 */
@Component({
  selector: 'app-fit-card',
  imports: [Icon, RouterLink],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (fit(); as f) {
      @if (!f.available) {
        <section
          class="rounded-2xl border border-line bg-surface px-4 py-3"
          aria-labelledby="fit-title"
        >
          <h2 id="fit-title" class="text-[14px] font-semibold text-ink">Apto para mí</h2>
          <p class="mt-1 text-[13px] text-ink-2">
            {{
              f.reason === 'no_consent'
                ? 'Si lo deseas, activa tu perfil de necesidades (opcional) para ver si este sitio encaja contigo.'
                : 'Elige tus necesidades en tu perfil para ver si este sitio encaja contigo.'
            }}
          </p>
          <a
            routerLink="/perfil"
            class="mt-1 inline-flex min-h-11 items-center text-[13px] font-semibold text-primary underline"
          >
            Ir a mi perfil de accesibilidad
          </a>
        </section>
      } @else if (f.result) {
        <section
          class="rounded-2xl px-4 py-3"
          [class]="meta(f.result).box"
          aria-labelledby="fit-title"
        >
          <h2 id="fit-title" class="text-[13px] font-semibold text-ink-2">Apto para mí</h2>
          <p
            class="mt-1 flex items-center gap-2 text-[17px] font-semibold"
            [class]="meta(f.result).text"
          >
            <app-icon [name]="meta(f.result).icon" [size]="22" aria-hidden="true" />
            {{ f.label }}
          </p>

          @if (f.failed.length > 0) {
            <h3 class="mt-3 text-[13px] font-semibold text-ink">Lo que falla</h3>
            <ul class="list-disc pl-5 text-[13px] text-ink-2">
              @for (i of f.failed; track i.criterion_key) {
                <li>
                  {{ i.prompt }} <span class="text-ink-3">({{ levelText(i) }})</span>
                </li>
              }
            </ul>
          }
          @if (f.reservations.length > 0) {
            <h3 class="mt-3 text-[13px] font-semibold text-ink">Con reservas</h3>
            <ul class="list-disc pl-5 text-[13px] text-ink-2">
              @for (i of f.reservations; track i.criterion_key) {
                <li>
                  {{ i.prompt }} <span class="text-ink-3">({{ levelText(i) }})</span>
                </li>
              }
            </ul>
          }
          @if (f.met.length > 0) {
            <h3 class="mt-3 text-[13px] font-semibold text-ink">Lo que se cumple</h3>
            <ul class="list-disc pl-5 text-[13px] text-ink-2">
              @for (i of f.met; track i.criterion_key) {
                <li>{{ i.prompt }}</li>
              }
            </ul>
          }
          @if (f.unconfirmed.length > 0) {
            <h3 class="mt-3 text-[13px] font-semibold text-ink">Sin confirmar</h3>
            <ul class="list-disc pl-5 text-[13px] text-ink-2">
              @for (i of f.unconfirmed; track i.criterion_key) {
                <li>
                  {{ i.prompt }} <span class="text-ink-3">({{ levelText(i) }})</span>
                </li>
              }
            </ul>
            <a
              [routerLink]="['/lugares', placeId(), 'experiencia']"
              class="mt-1 inline-flex min-h-11 items-center text-[13px] font-semibold text-primary underline"
            >
              Aportar lo que sepas de este sitio
            </a>
          }

          <p class="mt-3 text-[12px] text-ink-3">
            {{ f.disclaimer }}
            @if (f.confirmations > 0) {
              · {{ f.confirmations }}
              {{ f.confirmations === 1 ? 'persona lo confirma' : 'personas lo confirman' }}
            }
            @if (f.last_data_at) {
              · dato más reciente: {{ date(f.last_data_at) }}
            }
          </p>
          <a
            routerLink="/perfil/prioridades"
            class="inline-flex min-h-11 items-center text-[12px] text-primary underline"
          >
            Cambiar qué es imprescindible para mí
          </a>
        </section>
      }
    }
  `,
})
export class FitCard {
  private readonly http = inject(FitHttp);

  readonly placeId = input.required<string>();
  protected readonly fit = signal<Fit | null>(null);
  protected readonly date = (v: string | null | undefined) => shortDate(v ?? null);

  constructor() {
    effect(() => {
      const id = this.placeId();
      untracked(() => void this.load(id));
    });
  }

  private async load(id: string): Promise<void> {
    try {
      this.fit.set(await this.http.forPlace(id));
    } catch {
      this.fit.set(null); // sin resultado: la ficha sigue siendo utilizable
    }
  }

  protected meta(r: FitResultKey) {
    return META[r];
  }

  protected levelText(i: FitItem): string {
    return i.level === 'imprescindible' ? 'imprescindible' : 'preferible';
  }
}
