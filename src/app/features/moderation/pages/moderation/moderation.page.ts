import { HttpClient } from '@angular/common/http';
import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { firstValueFrom } from 'rxjs';

import { APP_CONFIG } from '../../../../core/config/app-config';
import { apiErrorMessage } from '../../../../core/http/api-error';
import { MobileHeader } from '../../../../core/layout/mobile-header/mobile-header';
import { Button } from '../../../../shared/ui/button/button';

interface ReportRow {
  readonly id: number;
  readonly target_type: string;
  readonly target_id: number;
  readonly reason: string;
  readonly details?: string | null;
  readonly summary?: string | null;
  readonly report_count: number;
  readonly place_id?: number | null;
}
interface PlaceRow {
  readonly id: number;
  readonly name: string;
  readonly address?: string | null;
  readonly source: string;
}
interface ActionRow {
  readonly id: number;
  readonly action: string;
  readonly target_type: string;
  readonly target_id: number;
  readonly note?: string | null;
  readonly created_at: string;
}

type Tab = 'reports' | 'places' | 'log';

const TARGETS: Record<string, string> = { comment: 'Comentario', photo: 'Foto', place: 'Lugar' };
const ACTIONS: Record<string, string> = {
  hide: 'Ocultado',
  dismiss: 'Descartada',
  verify_place: 'Lugar verificado',
  reject_place: 'Lugar rechazado',
};

/**
 * Panel de moderación: cola de denuncias, lugares pendientes y registro de
 * decisiones. El rol se comprueba en el servidor; si no eres moderador la API
 * responde 404 y aquí solo se muestra un aviso.
 */
@Component({
  selector: 'app-moderation-page',
  imports: [MobileHeader, Button],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <app-mobile-header title="Moderación" />
    <div class="mx-auto w-full max-w-4xl px-4 pb-10 pt-[22px] lg:px-6 lg:py-8">
      <h1 class="mb-4 hidden text-[28px] font-semibold tracking-tight text-ink lg:block">
        Moderación
      </h1>

      @if (denied()) {
        <p class="rounded-xl bg-surface-variant px-4 py-3 text-[14px] text-ink" role="alert">
          No tienes acceso al panel de moderación.
        </p>
      } @else {
        <div class="mb-4 flex gap-2" role="group" aria-label="Secciones">
          @for (t of tabs; track t.key) {
            <button
              type="button"
              class="min-h-11 rounded-xl px-4 text-[14px] font-medium"
              [class]="
                tab() === t.key ? 'bg-primary text-on-primary' : 'bg-surface-variant text-ink'
              "
              [attr.aria-pressed]="tab() === t.key"
              (click)="select(t.key)"
            >
              {{ t.label }}
            </button>
          }
        </div>
        @if (error()) {
          <p class="mb-3 rounded-xl bg-error/10 px-4 py-2 text-[13px] text-error" role="alert">
            {{ error() }}
          </p>
        }

        @switch (tab()) {
          @case ('reports') {
            @if (reports().length === 0) {
              <p class="text-[14px] text-ink-2">No hay denuncias abiertas.</p>
            }
            <ul class="flex flex-col gap-3">
              @for (r of reports(); track r.id) {
                <li class="rounded-2xl bg-surface p-4 shadow-e1">
                  <p class="text-[13px] font-semibold text-ink">
                    {{ label(r.target_type) }} #{{ r.target_id }} · {{ r.reason }}
                    @if (r.report_count > 1) {
                      <span class="text-ink-2">({{ r.report_count }} denuncias)</span>
                    }
                  </p>
                  @if (r.summary) {
                    <p class="mt-1 break-words text-[14px] text-ink-2">{{ r.summary }}</p>
                  }
                  @if (r.details) {
                    <p class="mt-1 text-[12px] text-ink-3">Detalle: {{ r.details }}</p>
                  }
                  <div class="mt-3 flex flex-wrap gap-2">
                    <app-button size="sm" variant="danger" (click)="resolve(r, 'hide')"
                      >Ocultar contenido</app-button
                    >
                    <app-button size="sm" variant="outlined" (click)="resolve(r, 'dismiss')"
                      >Descartar denuncia</app-button
                    >
                  </div>
                </li>
              }
            </ul>
          }
          @case ('places') {
            @if (places().length === 0) {
              <p class="text-[14px] text-ink-2">No hay lugares pendientes.</p>
            }
            <ul class="flex flex-col gap-3">
              @for (p of places(); track p.id) {
                <li class="rounded-2xl bg-surface p-4 shadow-e1">
                  <p class="text-[15px] font-semibold text-ink">{{ p.name }}</p>
                  <p class="text-[13px] text-ink-2">{{ p.address }}</p>
                  <div class="mt-3 flex flex-wrap gap-2">
                    <app-button size="sm" (click)="decide(p, 'verify')">Verificar</app-button>
                    <app-button size="sm" variant="danger" (click)="decide(p, 'reject')"
                      >Rechazar</app-button
                    >
                  </div>
                </li>
              }
            </ul>
          }
          @case ('log') {
            <ul class="flex flex-col gap-2">
              @for (a of log(); track a.id) {
                <li class="rounded-xl bg-surface px-4 py-3 text-[13px] text-ink">
                  <strong>{{ action(a.action) }}</strong> · {{ label(a.target_type) }} #{{
                    a.target_id
                  }}
                  ·
                  {{ a.created_at.slice(0, 16).replace('T', ' ') }}
                  @if (a.note) {
                    <span class="text-ink-2"> — {{ a.note }}</span>
                  }
                </li>
              }
            </ul>
          }
        }
      }
    </div>
  `,
})
export class ModerationPage {
  private readonly http = inject(HttpClient);
  private readonly base = inject(APP_CONFIG).apiBaseUrl;

  protected readonly tabs: readonly { key: Tab; label: string }[] = [
    { key: 'reports', label: 'Denuncias' },
    { key: 'places', label: 'Lugares pendientes' },
    { key: 'log', label: 'Registro' },
  ];
  protected readonly tab = signal<Tab>('reports');
  protected readonly reports = signal<readonly ReportRow[]>([]);
  protected readonly places = signal<readonly PlaceRow[]>([]);
  protected readonly log = signal<readonly ActionRow[]>([]);
  protected readonly denied = signal(false);
  protected readonly error = signal<string | null>(null);

  constructor() {
    void this.reload();
  }

  protected label(t: string): string {
    return TARGETS[t] ?? t;
  }
  protected action(a: string): string {
    return ACTIONS[a] ?? a;
  }

  protected select(t: Tab): void {
    this.tab.set(t);
    void this.reload();
  }

  private async get<T>(path: string): Promise<T[]> {
    const res = await firstValueFrom(
      this.http.get<{ data: T[] }>(`${this.base}/moderation/${path}`),
    );
    return res.data ?? [];
  }

  private async reload(): Promise<void> {
    this.error.set(null);
    try {
      switch (this.tab()) {
        case 'reports':
          this.reports.set(await this.get<ReportRow>('reports'));
          break;
        case 'places':
          this.places.set(await this.get<PlaceRow>('places'));
          break;
        default:
          this.log.set(await this.get<ActionRow>('log'));
      }
    } catch (err) {
      const status = (err as { status?: number }).status;
      if (status === 404 || status === 401) {
        this.denied.set(true);
      } else {
        this.error.set(apiErrorMessage(err, 'No se pudo cargar.'));
      }
    }
  }

  protected async resolve(r: ReportRow, action: 'hide' | 'dismiss'): Promise<void> {
    const note = window.prompt('Nota para el registro (opcional)') ?? '';
    await this.post(`reports/${r.id}/resolve`, { action, note });
  }

  protected async decide(p: PlaceRow, decision: 'verify' | 'reject'): Promise<void> {
    const note = window.prompt('Nota para el registro (opcional)') ?? '';
    await this.post(`places/${p.id}/decision`, { decision, note });
  }

  private async post(path: string, body: object): Promise<void> {
    try {
      await firstValueFrom(this.http.post(`${this.base}/moderation/${path}`, body));
      await this.reload();
    } catch (err) {
      this.error.set(apiErrorMessage(err, 'No se pudo completar la acción.'));
    }
  }
}
