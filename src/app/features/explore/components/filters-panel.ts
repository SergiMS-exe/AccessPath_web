import {
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
  input,
  linkedSignal,
  output,
  signal,
} from '@angular/core';
import { RouterLink } from '@angular/router';

import { AuthStore } from '../../../core/auth/auth.store';
import { Button } from '../../../shared/ui/button/button';
import { ChipRow } from '../../../shared/ui/chip-row/chip-row';
import { Icon } from '../../../shared/ui/icon/icon';
import { Modal } from '../../../shared/ui/modal/modal';
import {
  ACCESSIBILITY_STATE_META,
  ACCESSIBILITY_STATES,
  FitStore,
  PLACE_CATEGORIES,
  PLACE_CATEGORY_META,
  PlacesHttp,
  QUICK_FILTERS,
  demoCriteriaCatalog,
  type AccessibilityState,
  type PlaceCategory,
} from '../../places';

interface CatalogEntry {
  readonly token: string;
  readonly label: string;
}

/**
 * Panel único de filtros del mapa y de la lista. Los filtros se aplican al
 * momento; el botón del pie solo cierra y dice cuántos sitios quedan.
 */
@Component({
  selector: 'app-filters-panel',
  imports: [Button, ChipRow, Icon, Modal, RouterLink],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './filters-panel.html',
})
export class FiltersPanel {
  private readonly http = inject(PlacesHttp);
  private readonly auth = inject(AuthStore);
  protected readonly fit = inject(FitStore);

  readonly open = input(false);
  readonly categories = input<ReadonlySet<PlaceCategory>>(new Set());
  readonly criteria = input<ReadonlySet<string>>(new Set());
  readonly states = input<ReadonlySet<AccessibilityState>>(new Set());
  readonly includePartial = input(false);
  readonly confirmedOnly = input(false);
  readonly activeCount = input(0);
  /** Sitios que quedan; `null` si no se sabe sin cargarlos todos. */
  readonly resultCount = input<number | null>(null);
  readonly loading = input(false);
  /** El filtro por estado general solo existe en el mapa. */
  readonly showStates = input(false);

  readonly categoryToggle = output<PlaceCategory>();
  readonly criterionToggle = output<string>();
  readonly stateToggle = output<AccessibilityState>();
  readonly includePartialChange = output<boolean>();
  readonly confirmedOnlyChange = output<boolean>();
  readonly clearFilters = output<void>();
  readonly fitRetry = output<void>();
  readonly dismiss = output<void>();

  protected readonly quick = QUICK_FILTERS;
  protected readonly allCategories = PLACE_CATEGORIES;
  protected readonly allStates = ACCESSIBILITY_STATES;
  protected readonly moreOpen = signal(false);
  protected readonly catalogError = signal<string | null>(null);
  protected readonly catalogLoading = signal(false);
  private readonly catalog = signal<readonly CatalogEntry[]>([]);

  protected readonly extraCatalog = computed(() => {
    const quickKeys = new Set(this.quick.flatMap((q) => q.token.split('|')));
    return this.catalog().filter((c) => !quickKeys.has(c.token));
  });

  /** Mientras se recalcula se mantiene el número anterior, nunca un 0 de paso. */
  protected readonly shownCount = linkedSignal<
    { readonly count: number | null; readonly loading: boolean },
    number | null
  >({
    source: () => ({ count: this.resultCount(), loading: this.loading() }),
    computation: (source, previous) => (source.loading ? (previous?.value ?? null) : source.count),
  });

  protected readonly resultsLabel = computed(() => {
    const count = this.shownCount();
    if (count === null) {
      return 'Ver resultados';
    }
    return count === 1 ? 'Ver 1 sitio' : `Ver ${count} sitios`;
  });

  protected readonly empty = computed(() => this.shownCount() === 0 && this.activeCount() > 0);

  /** Qué quitar (o aflojar) primero cuando ningún sitio cumple todo. */
  protected readonly suggestion = computed<{ text: string; run: () => void } | null>(() => {
    if (this.fit.filterActive()) {
      return {
        text: 'Quitar «Solo los que encajan conmigo»',
        run: () => this.fit.clearFilter(),
      };
    }
    const criterion = [...this.criteria()].at(-1);
    if (criterion && !this.includePartial()) {
      return {
        text: 'Incluir también los que tienen salvedades',
        run: () => this.includePartialChange.emit(true),
      };
    }
    if (criterion) {
      return {
        text: `Quitar «${this.criterionLabel(criterion)}»`,
        run: () => this.criterionToggle.emit(criterion),
      };
    }
    const state = [...this.states()].at(-1);
    if (state) {
      return {
        text: `Quitar «${this.stateLabel(state)}»`,
        run: () => this.stateToggle.emit(state),
      };
    }
    const category = [...this.categories()].at(-1);
    return category
      ? {
          text: `Quitar «${this.categoryLabel(category)}»`,
          run: () => this.categoryToggle.emit(category),
        }
      : null;
  });

  protected toggleMore(): void {
    this.moreOpen.update((open) => !open);
    if (this.moreOpen()) {
      void this.loadCatalog();
    }
  }

  protected categoryLabel(category: PlaceCategory): string {
    return PLACE_CATEGORY_META[category].label;
  }

  protected stateLabel(state: AccessibilityState): string {
    return ACCESSIBILITY_STATE_META[state].label;
  }

  private criterionLabel(token: string): string {
    return (
      this.quick.find((q) => q.token === token)?.label ??
      this.catalog().find((c) => c.token === token)?.label ??
      'el último filtro'
    );
  }

  protected async loadCatalog(): Promise<void> {
    if (this.catalog().length > 0 || this.catalogLoading()) {
      return;
    }
    if (this.auth.isDemo()) {
      this.catalog.set(demoCriteriaCatalog());
      return;
    }
    this.catalogLoading.set(true);
    this.catalogError.set(null);
    try {
      this.catalog.set(await this.http.criteriaCatalog());
    } catch (error) {
      this.catalogError.set(
        error instanceof Error ? error.message : 'No se pudieron cargar más filtros.',
      );
    } finally {
      this.catalogLoading.set(false);
    }
  }
}
