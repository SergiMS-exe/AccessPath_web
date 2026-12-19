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
  imports: [Icon, Spinner],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    '(document:keydown.escape)': 'onEscape()',
  },
  template: `
    <div class="px-4 py-2">
      <div
        class="w-full bg-surface shadow-e2 transition-[border-radius,box-shadow] duration-200 focus-within:ring-2 focus-within:ring-primary/35"
        [class.rounded-2xl]="showDropdown()"
        [class.rounded-[28px]]="!showDropdown()"
      >
        <!-- Fila de búsqueda -->
        <div class="flex items-center gap-2 py-2 pl-5 pr-2">
          @if (catalogMode()) {
            <button
              type="button"
              class="grid size-10 flex-none place-items-center rounded-full text-icon hover:bg-surface-variant"
              aria-label="Volver a la búsqueda local"
              (click)="exitCatalog()"
            >
              <app-icon name="arrow_back" [size]="24" />
            </button>
          } @else {
            <button
              type="button"
              class="grid size-10 flex-none place-items-center rounded-full text-icon hover:bg-surface-variant"
              aria-label="Abrir menú"
              (click)="menuClick.emit()"
            >
              <app-icon name="menu" [size]="24" />
            </button>
          }

          <div class="relative min-w-0 flex-1">
            <input
              type="text"
              role="searchbox"
              [value]="query()"
              [placeholder]="' '"
              autocomplete="off"
              enterkeyhint="search"
              class="peer w-full border-0 bg-transparent py-2 text-[16px] font-medium text-ink outline-none placeholder:text-transparent"
              aria-label="Buscar lugares accesibles"
              (input)="onInput($event)"
              (focus)="onFocus()"
              (blur)="onBlur()"
            />
            <label
              class="pointer-events-none absolute left-0 top-1/2 -translate-y-1/2 text-[15px] text-ink-2 transition-all duration-150 peer-focus:top-1 peer-focus:-translate-y-0 peer-focus:text-[11px] peer-focus:text-primary peer-[:not(:placeholder-shown)]:top-1 peer-[:not(:placeholder-shown)]:-translate-y-0 peer-[:not(:placeholder-shown)]:text-[11px]"
              >Buscar lugares accesibles</label
            >
          </div>

          @if (query()) {
            <button
              type="button"
              class="grid size-10 flex-none place-items-center rounded-full text-icon hover:bg-surface-variant"
              aria-label="Limpiar búsqueda"
              (click)="clearQuery($event)"
            >
              <app-icon name="close" [size]="22" />
            </button>
          }

          @if (!catalogMode()) {
            <button
              type="button"
              class="relative grid size-10 flex-none place-items-center rounded-full hover:bg-surface-variant"
              [class.text-primary]="filtersOpen() || activeCount() > 0"
              [class.text-icon]="!filtersOpen() && activeCount() === 0"
              [attr.aria-label]="
                'Filtros' + (activeCount() > 0 ? ' (' + activeCount() + ' activos)' : '')
              "
              [attr.aria-expanded]="filtersOpen()"
              (click)="filtersOpen.set(!filtersOpen())"
            >
              <app-icon name="filter_alt" [size]="24" />
              @if (activeCount() > 0) {
                <span
                  class="absolute right-1 top-1 size-2 rounded-full bg-primary ring-2 ring-surface"
                ></span>
              }
            </button>
          }
        </div>

        <!-- Resultados / catálogo -->
        @if (showDropdown()) {
          <div class="animate-fade-in">
            <div class="mx-5 h-px bg-line"></div>

            @if (catalogMode()) {
              @if (importing()) {
                <div class="flex items-center gap-3 px-5 py-3.5">
                  <app-spinner [size]="18" />
                  <span class="text-[13px] text-ink-2">Añadiendo lugar...</span>
                </div>
              } @else if (searchingCatalog()) {
                <div class="flex justify-center px-5 py-3.5"><app-spinner [size]="18" /></div>
              } @else if (catalogError()) {
                <p class="px-5 py-3 text-[13px] text-error" role="alert">{{ catalogError() }}</p>
              } @else if (suggestions().length > 0) {
                <ul class="max-h-[280px] overflow-y-auto thin-scroll">
                  @for (item of suggestions(); track item.placeId + item.externalId) {
                    <li>
                      <button
                        type="button"
                        class="flex min-h-14 w-full items-center gap-3 px-5 py-3 text-left transition-colors hover:bg-surface-variant disabled:opacity-60"
                        [disabled]="importing()"
                        (click)="importSuggestion(item)"
                      >
                        <app-icon name="place" [size]="20" class="text-ink-3" />
                        <span class="min-w-0 flex-1">
                          <span class="block truncate text-[15px] font-medium text-ink">{{
                            item.mainText
                          }}</span>
                          <span class="block truncate text-[12px] text-ink-2">{{
                            item.secondaryText
                          }}</span>
                        </span>
                      </button>
                      <div class="mx-5 h-px bg-line"></div>
                    </li>
                  }
                </ul>
              } @else if (query().length >= 3) {
                <p class="px-5 py-3 text-[13px] text-ink-3">No se encontraron resultados</p>
              }
            } @else {
              @if (filteredPlaces().length > 0) {
                <ul class="max-h-[240px] overflow-y-auto thin-scroll">
                  @for (place of filteredPlaces(); track place.id) {
                    <li>
                      <button
                        type="button"
                        class="flex min-h-14 w-full items-center gap-3 px-5 py-3 text-left transition-colors hover:bg-surface-variant"
                        (click)="selectPlace(place)"
                      >
                        <app-icon [name]="categoryIcon(place)" [size]="20" class="text-primary" />
                        <span class="min-w-0 flex-1">
                          <span class="block truncate text-[15px] font-medium text-ink">{{
                            place.name
                          }}</span>
                          @if (place.address) {
                            <span class="block truncate text-[12px] text-ink-2">{{
                              place.address
                            }}</span>
                          }
                        </span>
                      </button>
                      <div class="mx-5 h-px bg-line"></div>
                    </li>
                  }
                </ul>
              }

              <button
                type="button"
                class="flex min-h-12 w-full items-center gap-3 px-5 py-3 text-left text-primary"
                (click)="enterCatalog()"
              >
                <app-icon name="search" [size]="18" />
                <span class="flex-1 text-[13px] font-medium"
                  >Buscar "{{ query() }}" en el catálogo</span
                >
                <app-icon name="arrow_forward" [size]="16" />
              </button>
            }
          </div>
        }

        <!-- Filtros -->
        @if (filtersOpen() && !showDropdown()) {
          <div class="animate-fade-in">
            <div class="mx-4 h-px bg-line"></div>
            <div class="py-2">
              <div class="flex items-center justify-between px-5">
                <p class="text-[14px] font-semibold text-ink">Categoría</p>
                @if (activeCount() > 0) {
                  <button
                    type="button"
                    class="rounded-lg px-3 py-1.5 text-[13px] font-medium text-primary hover:bg-primary/6"
                    (click)="clearFilters.emit()"
                  >
                    Limpiar
                  </button>
                }
              </div>

              <div
                class="flex gap-2 overflow-x-auto px-5 py-2 thin-scroll"
                role="group"
                aria-label="Filtrar por categoría"
              >
                @for (category of categories; track category) {
                  <button
                    type="button"
                    class="min-h-8 flex-none rounded-lg border px-3 text-[12px] font-medium transition-colors"
                    [class]="
                      selectedCategories().has(category)
                        ? 'border-primary bg-primary text-on-primary'
                        : 'border-line bg-surface text-ink-2 hover:bg-surface-variant'
                    "
                    [attr.aria-pressed]="selectedCategories().has(category)"
                    (click)="toggleCategory(category)"
                  >
                    {{ categoryLabel(category) }}
                  </button>
                }
              </div>

              <div class="flex items-center justify-between px-5 pt-1">
                <p class="text-[14px] font-semibold text-ink">Estado de accesibilidad</p>
                <p class="text-[13px] font-semibold text-primary">{{ statesSummary() }}</p>
              </div>

              <div
                class="flex gap-2 overflow-x-auto px-5 py-2 thin-scroll"
                role="group"
                aria-label="Filtrar por estado de accesibilidad"
              >
                @for (state of states; track state) {
                  <button
                    type="button"
                    class="min-h-8 flex-none rounded-lg border px-3 text-[12px] font-medium transition-colors"
                    [class]="
                      selectedStates().has(state)
                        ? stateClass(state)
                        : 'border-line bg-surface text-ink-2 hover:bg-surface-variant'
                    "
                    [attr.aria-pressed]="selectedStates().has(state)"
                    (click)="toggleState(state)"
                  >
                    {{ stateLabel(state) }}
                  </button>
                }
              </div>
            </div>
          </div>
        }
      </div>
    </div>
  `,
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
