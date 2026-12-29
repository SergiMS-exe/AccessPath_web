import {
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
  input,
  output,
  signal,
} from '@angular/core';
import { RouterLink } from '@angular/router';

import { Icon } from '../../../shared/ui/icon/icon';
import { FitStore, PlacesHttp, QUICK_FILTERS } from '../../places';

interface CatalogEntry {
  readonly token: string;
  readonly label: string;
  readonly group: string;
}

/**
 * Filtros por criterio de accesibilidad compartidos por el mapa y la lista:
 * filtros rápidos, «Más filtros» con el catálogo, parciales, datos confirmados,
 * «Apto para mí» (con el perfil/consentimiento del servidor), filtros activos
 * borrables, contador de resultados y «Limpiar todo». Los aplica el servidor.
 */
@Component({
  selector: 'app-criteria-filters',
  imports: [Icon, RouterLink],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="px-4 pt-2">
      <button
        type="button"
        class="inline-flex min-h-11 items-center gap-2 rounded-full bg-surface px-4 text-[14px] font-medium text-ink shadow-e1 hover:bg-surface-variant focus-visible:outline-2 focus-visible:outline-primary"
        [attr.aria-expanded]="open()"
        aria-controls="criteria-panel"
        (click)="open.set(!open())"
      >
        <app-icon name="filter_list" [size]="18" aria-hidden="true" />
        Filtros de accesibilidad
        @if (activeCount() > 0) {
          <span class="rounded-full bg-primary px-2 text-[12px] font-semibold text-on-primary">
            {{ activeCount() }}
          </span>
        }
      </button>

      @if (open()) {
        <section
          id="criteria-panel"
          class="mt-2 max-h-[60dvh] overflow-y-auto rounded-2xl bg-surface p-4 shadow-e2"
          aria-label="Filtros por criterio de accesibilidad"
        >
          <fieldset>
            <legend class="text-[13px] font-semibold text-ink-2">Debe cumplirse (en verde)</legend>
            <ul class="mt-2 grid gap-1 sm:grid-cols-2">
              @for (q of quick; track q.token) {
                <li>
                  <label
                    class="flex min-h-11 items-start gap-3 rounded-xl px-2 py-2 hover:bg-surface-variant"
                  >
                    <input
                      type="checkbox"
                      class="mt-0.5 size-5 flex-none accent-[var(--ap-primary)]"
                      [checked]="isOn(q.token)"
                      (change)="criterionToggle.emit(q.token)"
                    />
                    <span>
                      <span class="block text-[14px] font-medium text-ink">{{ q.label }}</span>
                      <span class="block text-[12px] text-ink-3">{{ q.hint }}</span>
                    </span>
                  </label>
                </li>
              }
            </ul>
          </fieldset>

          <details class="mt-3" (toggle)="loadCatalog()">
            <summary class="min-h-11 cursor-pointer py-2 text-[14px] font-medium text-primary">
              Más filtros
            </summary>
            @if (catalogError()) {
              <p class="text-[13px] text-error" role="alert">{{ catalogError() }}</p>
            }
            <ul class="grid gap-1 sm:grid-cols-2">
              @for (c of extraCatalog(); track c.token) {
                <li>
                  <label
                    class="flex min-h-11 items-start gap-3 rounded-xl px-2 py-2 hover:bg-surface-variant"
                  >
                    <input
                      type="checkbox"
                      class="mt-0.5 size-5 flex-none accent-[var(--ap-primary)]"
                      [checked]="isOn(c.token)"
                      (change)="criterionToggle.emit(c.token)"
                    />
                    <span>
                      <span class="block text-[14px] text-ink">{{ c.label }}</span>
                      <span class="block text-[12px] text-ink-3">{{ c.group }}</span>
                    </span>
                  </label>
                </li>
              }
            </ul>
          </details>

          <div class="mt-3 flex flex-col gap-1 border-t border-line pt-3">
            <label class="flex min-h-11 items-center gap-3 text-[14px] text-ink">
              <input
                type="checkbox"
                class="size-5 accent-[var(--ap-primary)]"
                [checked]="includePartial()"
                (change)="includePartialChange.emit($any($event.target).checked)"
              />
              Incluir parciales (amarillo)
            </label>
            <label class="flex min-h-11 items-center gap-3 text-[14px] text-ink">
              <input
                type="checkbox"
                class="size-5 accent-[var(--ap-primary)]"
                [checked]="confirmedOnly()"
                (change)="confirmedOnlyChange.emit($any($event.target).checked)"
              />
              Solo datos confirmados (2 o más respuestas, de los últimos 12 meses)
            </label>
          </div>

          @if (fit.enabled()) {
            <div class="mt-3 border-t border-line pt-3" aria-labelledby="fit-filter-title">
              <h3 id="fit-filter-title" class="text-[13px] font-semibold text-ink-2">
                Apto para mí
              </h3>
              @if (fit.unavailable(); as reason) {
                <p class="mt-1 text-[12px] leading-relaxed text-ink-2">
                  {{
                    reason === 'no_consent'
                      ? 'Activa tu perfil de necesidades y da tu consentimiento para filtrar por «Apto para mí».'
                      : 'Elige tus necesidades en tu perfil para filtrar por «Apto para mí».'
                  }}
                  <a routerLink="/perfil" class="font-medium text-primary underline"
                    >Ir a mi perfil</a
                  >.
                </p>
              } @else {
                <label
                  class="flex min-h-11 items-start gap-3 rounded-xl px-2 py-2 hover:bg-surface-variant"
                >
                  <input
                    type="checkbox"
                    class="mt-0.5 size-5 flex-none accent-[var(--ap-primary)]"
                    [checked]="fit.onlyFit()"
                    (change)="fit.setOnlyFit($any($event.target).checked)"
                  />
                  <span>
                    <span class="block text-[14px] font-medium text-ink">Solo los que encajan</span>
                    <span class="block text-[12px] text-ink-3">
                      Por defecto incluye «Encaja contigo» y «Encaja con salvedades». No oculta
                      sitios sin datos de perfil.
                    </span>
                  </span>
                </label>
                @if (fit.onlyFit()) {
                  <label class="flex min-h-11 items-center gap-3 pl-10 text-[13px] text-ink">
                    <input
                      type="checkbox"
                      class="size-5 accent-[var(--ap-primary)]"
                      [checked]="fit.includeReservations()"
                      (change)="fit.setIncludeReservations($any($event.target).checked)"
                    />
                    Incluir sitios con salvedades
                  </label>
                }
                @if (fit.loading()) {
                  <p class="px-2 text-[12px] text-ink-3" role="status">
                    Calculando «Apto para mí»…
                  </p>
                }
                @if (fit.error()) {
                  <div class="mt-1 flex flex-wrap items-center gap-2 px-2">
                    <p class="text-[12px] text-error" role="alert">{{ fit.error() }}</p>
                    <button
                      type="button"
                      class="min-h-11 rounded-lg px-2 text-[12px] font-semibold text-primary underline"
                      (click)="fitRetry.emit()"
                    >
                      Reintentar
                    </button>
                  </div>
                }
              }
            </div>
          }
        </section>
      }

      @if (activeChips().length > 0 || fit.filterActive()) {
        <ul class="mt-2 flex flex-wrap items-center gap-2" aria-label="Filtros activos">
          @for (chip of activeChips(); track chip.token) {
            <li>
              <button
                type="button"
                class="inline-flex min-h-11 items-center gap-1.5 rounded-full bg-primary/15 px-3 text-[13px] font-medium text-primary hover:bg-primary/25"
                [attr.aria-label]="'Quitar filtro ' + chip.label"
                (click)="criterionToggle.emit(chip.token)"
              >
                {{ chip.label }}
                <app-icon name="close" [size]="16" aria-hidden="true" />
              </button>
            </li>
          }
          @if (fit.filterActive()) {
            <li>
              <button
                type="button"
                class="inline-flex min-h-11 items-center gap-1.5 rounded-full bg-primary/15 px-3 text-[13px] font-medium text-primary hover:bg-primary/25"
                aria-label="Quitar filtro Apto para mí"
                (click)="fit.clearFilter()"
              >
                Apto para mí
                <app-icon name="close" [size]="16" aria-hidden="true" />
              </button>
            </li>
          }
          <li>
            <button
              type="button"
              class="min-h-11 rounded-full px-3 text-[13px] font-semibold text-primary underline"
              (click)="clearAllFilters()"
            >
              Limpiar todo
            </button>
          </li>
        </ul>
        <p
          class="mt-1 rounded-xl bg-surface/90 px-3 py-1.5 text-[13px] text-ink-2"
          role="status"
          aria-live="polite"
        >
          {{ resultsText() }}
        </p>
        @if (resultCount() === 0 && !loading()) {
          <div class="mt-2 rounded-2xl bg-surface p-3 text-[13px] text-ink-2 shadow-e1">
            <p class="font-medium text-ink">No hay sitios con todos esos filtros.</p>
            @if (fit.filterActive()) {
              <button
                type="button"
                class="mt-1 min-h-11 text-primary underline"
                (click)="fit.clearFilter()"
              >
                Quitar «Apto para mí»
              </button>
            } @else if (!includePartial() && criteria().size > 0) {
              <button
                type="button"
                class="mt-1 min-h-11 text-primary underline"
                (click)="includePartialChange.emit(true)"
              >
                Incluir también los parciales
              </button>
            } @else if (lastChip(); as last) {
              <button
                type="button"
                class="mt-1 min-h-11 text-primary underline"
                (click)="criterionToggle.emit(last.token)"
              >
                Quitar «{{ last.label }}»
              </button>
            }
            @if (showMapHint()) {
              <p class="mt-1">También puedes ampliar la zona del mapa.</p>
            }
          </div>
        }
      }
    </div>
  `,
})
export class CriteriaFilters {
  private readonly http = inject(PlacesHttp);
  protected readonly fit = inject(FitStore);

  readonly criteria = input<ReadonlySet<string>>(new Set());
  readonly includePartial = input(false);
  readonly confirmedOnly = input(false);
  readonly resultCount = input(0);
  readonly loading = input(false);
  readonly showMapHint = input(true);

  readonly criterionToggle = output<string>();
  readonly includePartialChange = output<boolean>();
  readonly confirmedOnlyChange = output<boolean>();
  readonly clearAll = output<void>();
  readonly fitRetry = output<void>();

  protected readonly quick = QUICK_FILTERS;
  protected readonly open = signal(false);
  private readonly catalog = signal<readonly CatalogEntry[]>([]);
  protected readonly catalogError = signal<string | null>(null);
  private loaded = false;

  protected readonly activeChips = computed(() =>
    [...this.criteria()].map((token) => ({ token, label: this.labelOf(token) })),
  );
  protected readonly lastChip = computed(() => this.activeChips().at(-1) ?? null);
  protected readonly activeCount = computed(() => {
    let count = this.criteria().size;
    if (this.includePartial() && this.criteria().size > 0) {
      count += 1;
    }
    if (this.confirmedOnly() && this.criteria().size > 0) {
      count += 1;
    }
    if (this.fit.filterActive()) {
      count += 1;
    }
    return count;
  });
  protected readonly resultsText = computed(() => {
    const n = this.resultCount();
    return n === 1 ? '1 sitio cumple los filtros' : `${n} sitios cumplen los filtros`;
  });

  protected readonly extraCatalog = computed(() => {
    const quickKeys = new Set(this.quick.flatMap((q) => q.token.split('|')));
    return this.catalog().filter((c) => !quickKeys.has(c.token));
  });

  protected isOn(token: string): boolean {
    return this.criteria().has(token);
  }

  protected clearAllFilters(): void {
    this.fit.clearFilter();
    this.clearAll.emit();
  }

  private labelOf(token: string): string {
    return (
      this.quick.find((q) => q.token === token)?.label ??
      this.catalog().find((c) => c.token === token)?.label ??
      token
    );
  }

  protected async loadCatalog(): Promise<void> {
    if (this.loaded) {
      return;
    }
    this.loaded = true;
    try {
      this.catalog.set(await this.http.criteriaCatalog());
    } catch (error) {
      this.loaded = false;
      this.catalogError.set(
        error instanceof Error ? error.message : 'No se pudieron cargar más filtros.',
      );
    }
  }
}
