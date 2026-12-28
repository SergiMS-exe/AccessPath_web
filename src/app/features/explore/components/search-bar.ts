import { RouterLink } from '@angular/router';
import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  computed,
  inject,
  input,
  output,
  signal,
} from '@angular/core';

import { AuthStore } from '../../../core/auth/auth.store';
import { apiErrorMessage } from '../../../core/http/api-error';
import { Icon } from '../../../shared/ui/icon/icon';
import { Spinner } from '../../../shared/ui/spinner/spinner';
import {
  ACCESSIBILITY_STATE_META,
  ACCESSIBILITY_STATES,
  type AccessibilityState,
} from '../../places/domain/accessibility.models';
import {
  PLACE_CATEGORIES,
  PLACE_CATEGORY_META,
  type Place,
  type PlaceCategory,
} from '../../places/domain/place.model';
import { PlacesHttp, type CatalogSuggestion } from '../../places/data-access/places.http';

/** Chips de estado seleccionados: color fuerte + texto con contraste. */
const SELECTED_STATE_CLASS: Record<AccessibilityState, string> = {
  green: 'bg-access-green text-white dark:text-black border-transparent',
  yellow: 'bg-access-yellow text-white dark:text-black border-transparent',
  red: 'bg-access-red text-white dark:text-black border-transparent',
  no_data: 'bg-access-grey text-white dark:text-black border-transparent',
};

/**
 * Barra de búsqueda 1:1 con `SearchBar` de la app móvil: menú, campo con label
 * flotante, borrar, filtros, autocompletado local, búsqueda en catálogo
 * externo y panel de filtros por categoría y semáforo.
 */
@Component({
  selector: 'app-search-bar',
  imports: [Icon, Spinner, RouterLink],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    '(document:keydown.escape)': 'onEscape()',
  },
  templateUrl: './search-bar.html',
})
export class SearchBar {
  private readonly placesHttp = inject(PlacesHttp);
  private readonly auth = inject(AuthStore);
  private readonly destroyRef = inject(DestroyRef);

  readonly query = input('');
  readonly places = input<readonly Place[]>([]);
  readonly selectedCategories = input<ReadonlySet<PlaceCategory>>(new Set());
  readonly selectedStates = input<ReadonlySet<AccessibilityState>>(new Set());
  readonly activeCount = input(0);

  readonly queryChange = output<string>();
  readonly menuClick = output<void>();
  readonly categoriesChange = output<ReadonlySet<PlaceCategory>>();
  readonly statesChange = output<ReadonlySet<AccessibilityState>>();
  readonly clearFilters = output<void>();
  readonly activeChange = output<boolean>();
  readonly placeSelected = output<Place>();
  readonly placeAdded = output<Place>();

  protected readonly categories = PLACE_CATEGORIES;
  protected readonly states = ACCESSIBILITY_STATES;
  protected readonly filtersOpen = signal(false);
  protected readonly active = signal(false);
  protected readonly catalogMode = signal(false);
  protected readonly suggestions = signal<readonly CatalogSuggestion[]>([]);
  protected readonly searchingCatalog = signal(false);
  protected readonly importing = signal(false);
  protected readonly catalogError = signal<string | null>(null);

  private readonly sessionToken =
    typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
      ? crypto.randomUUID()
      : Math.random().toString(36).slice(2) + Date.now().toString(36);
  private searchTimer: ReturnType<typeof setTimeout> | null = null;
  private blurTimer: ReturnType<typeof setTimeout> | null = null;

  protected readonly showDropdown = computed(() => this.active() && this.query().length > 0);

  protected readonly filteredPlaces = computed(() => {
    const query = this.query().trim().toLowerCase();
    if (!query) {
      return [];
    }
    return this.places()
      .filter(
        (place) =>
          place.name.toLowerCase().includes(query) || place.address.toLowerCase().includes(query),
      )
      .slice(0, 5);
  });

  protected readonly statesSummary = computed(() => {
    const count = this.selectedStates().size;
    return count === 0 ? 'Cualquiera' : `${count} elegido${count === 1 ? '' : 's'}`;
  });

  constructor() {
    this.destroyRef.onDestroy(() => {
      if (this.searchTimer) {
        clearTimeout(this.searchTimer);
      }
      if (this.blurTimer) {
        clearTimeout(this.blurTimer);
      }
    });
  }

  /** Cierra el desplegable sin mover el foco del control que abrió el menú. */
  deactivate(): void {
    this.active.set(false);
    this.activeChange.emit(false);
    this.catalogMode.set(false);
    this.suggestions.set([]);
    this.catalogError.set(null);
  }

  /** Permite a la página cerrar el foco al tocar el mapa. */
  blur(): void {
    this.deactivate();
    (document.activeElement as HTMLElement | null)?.blur();
  }

  protected onInput(event: Event): void {
    const value = (event.target as HTMLInputElement).value;
    this.queryChange.emit(value);
    if (this.catalogMode()) {
      this.scheduleCatalogSearch(value);
    }
  }

  protected onFocus(): void {
    this.active.set(true);
    this.activeChange.emit(true);
    if (this.blurTimer) {
      clearTimeout(this.blurTimer);
      this.blurTimer = null;
    }
  }

  protected onBlur(): void {
    this.blurTimer = setTimeout(() => {
      this.active.set(false);
      this.activeChange.emit(false);
      this.catalogMode.set(false);
      this.suggestions.set([]);
      this.catalogError.set(null);
    }, 120);
  }

  protected onEscape(): void {
    this.filtersOpen.set(false);
    this.catalogMode.set(false);
    this.suggestions.set([]);
    this.blur();
  }

  protected clearQuery(event: MouseEvent): void {
    event.stopPropagation();
    this.queryChange.emit('');
    this.suggestions.set([]);
    this.catalogMode.set(false);
    this.blur();
  }

  protected toggleCategory(category: PlaceCategory): void {
    const next = new Set(this.selectedCategories());
    if (next.has(category)) {
      next.delete(category);
    } else {
      next.add(category);
    }
    this.categoriesChange.emit(next);
  }

  protected toggleState(state: AccessibilityState): void {
    const next = new Set(this.selectedStates());
    if (next.has(state)) {
      next.delete(state);
    } else {
      next.add(state);
    }
    this.statesChange.emit(next);
  }

  protected selectPlace(place: Place): void {
    this.blur();
    this.filtersOpen.set(false);
    this.placeSelected.emit(place);
  }

  protected enterCatalog(): void {
    if (!this.auth.isAuthenticated()) {
      this.catalogError.set('Inicia sesión para buscar en el catálogo externo.');
      this.catalogMode.set(true);
      return;
    }
    this.catalogMode.set(true);
    this.catalogError.set(null);
    this.scheduleCatalogSearch(this.query());
  }

  protected exitCatalog(): void {
    this.catalogMode.set(false);
    this.suggestions.set([]);
    this.catalogError.set(null);
  }

  protected importSuggestion(item: CatalogSuggestion): void {
    void this.doImport(item);
  }

  private async doImport(item: CatalogSuggestion): Promise<void> {
    this.importing.set(true);
    this.catalogError.set(null);
    try {
      const place = await this.placesHttp.importFromCatalog(
        item.source,
        item.externalId,
        item.localPlaceId,
      );
      this.placeAdded.emit(place);
      this.catalogMode.set(false);
      this.suggestions.set([]);
      this.blur();
    } catch (error) {
      const message = apiErrorMessage(error, 'Error al añadir el lugar');
      this.catalogError.set(
        message.includes('429') ? 'Demasiadas peticiones. Espera un momento.' : message,
      );
    } finally {
      this.importing.set(false);
    }
  }

  private scheduleCatalogSearch(query: string): void {
    if (this.searchTimer) {
      clearTimeout(this.searchTimer);
    }
    if (query.trim().length < 3) {
      this.suggestions.set([]);
      this.searchingCatalog.set(false);
      return;
    }
    this.searchTimer = setTimeout(() => void this.searchCatalog(query), 300);
  }

  private async searchCatalog(query: string): Promise<void> {
    this.searchingCatalog.set(true);
    this.catalogError.set(null);
    try {
      this.suggestions.set(await this.placesHttp.search(query, this.sessionToken));
    } catch (error) {
      this.suggestions.set([]);
      this.catalogError.set(apiErrorMessage(error, 'Error al buscar. Intenta de nuevo.'));
    } finally {
      this.searchingCatalog.set(false);
    }
  }

  protected categoryLabel(category: PlaceCategory): string {
    return PLACE_CATEGORY_META[category].label;
  }

  protected categoryIcon(place: Place): string {
    return PLACE_CATEGORY_META[place.category].icon;
  }

  protected stateLabel(state: AccessibilityState): string {
    return ACCESSIBILITY_STATE_META[state].label;
  }

  protected stateClass(state: AccessibilityState): string {
    return SELECTED_STATE_CLASS[state];
  }
}
