import { ChangeDetectionStrategy, Component, computed, inject, viewChild } from '@angular/core';
import { Router } from '@angular/router';

import { Icon } from '../../../../shared/ui/icon/icon';
import { delayedLoading } from '../../../../shared/ui/skeleton/loading-state';
import { Skeleton } from '../../../../shared/ui/skeleton/skeleton';
import {
  AccessibilityLegend,
  ACCESSIBILITY_STATE_META,
  DEFAULT_MAP_CENTER,
  PLACE_CATEGORY_META,
  type Place,
} from '../../../places';
import { DrawerService } from '../../../../core/layout/drawer.service';
import { ThemeService } from '../../../../core/config/theme.service';
import { ExploreStore } from '../../data-access/explore.store';
import { MapCanvas } from '../../components/map-canvas';
import { MapControls } from '../../components/map-controls';
import { PlaceSheet } from '../../components/place-sheet';
import { SearchBar } from '../../components/search-bar';

/**
 * Pantalla principal. En móvil es la réplica 1:1 de `LandingScreen.kt`: mapa
 * a pantalla completa, buscador, filtros, controles y bottom sheet. En
 * escritorio añade una lista lateral (no altera la experiencia móvil).
 */
@Component({
  selector: 'app-explore-page',
  imports: [Icon, AccessibilityLegend, MapCanvas, MapControls, PlaceSheet, SearchBar, Skeleton],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="relative h-[100dvh] w-full overflow-hidden bg-canvas lg:h-full">
      <p class="sr-only" role="status" aria-live="polite" aria-atomic="true">
        {{ loadingStatus() }}
      </p>
      <app-map-canvas
        class="absolute inset-0"
        [center]="store.mapCenter() ?? defaultCenter"
        [zoom]="store.zoom()"
        [places]="store.visiblePlaces()"
        [dark]="theme.dark()"
        (placeClick)="selectPlace($event)"
        (mapClick)="onMapClick()"
        (boundsChange)="store.onCameraIdle($event)"
      />

      @if (store.searchActive()) {
        <button
          type="button"
          class="absolute inset-0 z-10 h-full w-full cursor-default"
          aria-label="Cerrar búsqueda"
          (click)="closeSearch()"
        ></button>
      }

      <!-- Columna superior: buscador, aviso de ubicación y "buscar en esta zona" -->
      <div class="absolute inset-x-0 top-0 z-20 pt-safe">
        <div class="lg:mx-auto lg:max-w-3xl">
          <app-search-bar
            [query]="store.filter().query"
            [places]="store.places()"
            [selectedCategories]="store.filter().categories"
            [selectedStates]="store.filter().states"
            [activeCount]="store.activeFilterCount()"
            (queryChange)="store.setQuery($event)"
            (menuClick)="openMenu()"
            (categoriesChange)="onCategories($event)"
            (statesChange)="onStates($event)"
            (clearFilters)="store.clearFilters()"
            (activeChange)="store.setSearchActive($event)"
            (placeSelected)="onPlaceSelected($event)"
            (placeAdded)="store.addPlace($event)"
          />
        </div>

        @if (store.locationDisabled()) {
          <div class="px-4">
            <div
              class="flex items-center gap-3 rounded-xl bg-error-container px-3 py-1.5 text-on-error-container shadow-e1"
              role="status"
            >
              <app-icon name="location_off" [size]="22" />
              <p class="min-w-0 flex-1 text-[13px] leading-snug">
                La ubicación está desactivada. Actívala en los ajustes y pulsa recargar.
              </p>
              <button
                type="button"
                class="grid size-10 flex-none place-items-center rounded-full hover:bg-black/8"
                aria-label="Recargar ubicación"
                (click)="store.refreshLocation()"
              >
                <app-icon name="refresh" [size]="22" />
              </button>
            </div>
          </div>
        }

        @if (store.showSearchArea()) {
          <div class="flex justify-center pt-2">
            <button
              type="button"
              class="inline-flex items-center gap-2 rounded-full bg-primary px-5 py-2.5 text-[14px] font-medium text-on-primary shadow-e2 transition hover:brightness-110"
              (click)="searchThisArea()"
            >
              <app-icon name="refresh" [size]="18" />
              Buscar en esta zona
            </button>
          </div>
        }
      </div>

      <!-- Controles del mapa -->
      <div class="absolute right-4 top-1/2 z-20 -translate-y-1/2">
        <app-map-controls
          (myLocation)="store.onMyLocation()"
          (zoomIn)="store.zoomIn()"
          (zoomOut)="store.zoomOut()"
        />
      </div>

      <!-- Lista lateral de escritorio -->
      <aside
        class="absolute bottom-6 left-6 top-28 z-20 hidden w-[380px] flex-col overflow-hidden rounded-[28px] border border-line/70 bg-surface/95 shadow-e2 backdrop-blur lg:flex"
        aria-label="Lugares en la zona"
      >
        <header class="border-b border-line px-5 py-4">
          <div class="flex items-center justify-between gap-3">
            <h2 class="text-[17px] font-bold tracking-tight text-ink">Lugares en esta zona</h2>
            @if (loadingSkeleton() || (store.loading() && store.visiblePlaces().length === 0)) {
              <app-skeleton class="h-6 w-10 rounded-full"></app-skeleton>
            } @else {
              <span
                class="min-w-8 rounded-full bg-surface-variant px-2.5 py-1 text-center text-[11px] font-semibold tabular-nums text-ink-2"
              >
                {{ store.visiblePlaces().length }}
              </span>
            }
          </div>
          <div class="mt-2 flex items-center justify-between gap-2">
            <p class="text-[12px] text-ink-2">Selecciona un lugar para ver su ficha.</p>
            @if (store.demoMode()) {
              <span
                class="inline-flex flex-none items-center gap-1.5 rounded-full bg-warning/15 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wide text-warning"
              >
                <span class="size-1.5 rounded-full bg-warning"></span>
                Demo · Oviedo
              </span>
            }
          </div>
        </header>

        <div
          class="min-h-0 flex-1 overflow-y-auto thin-scroll"
          [attr.aria-busy]="store.loading() || loadingSkeleton() ? 'true' : 'false'"
        >
          @if (loadingSkeleton() || (store.loading() && store.visiblePlaces().length === 0)) {
            <div
              class="transition-opacity duration-150"
              [class.opacity-0]="!loadingSkeleton()"
              [class.ap-skeleton-group]="loadingSkeleton()"
              aria-hidden="true"
            >
              @for (row of [1, 2, 3, 4, 5, 6]; track row) {
                <div class="border-b border-line/70 px-5 py-4">
                  <div class="flex items-start gap-3">
                    <app-skeleton class="mt-1.5 size-2.5 flex-none rounded-full"></app-skeleton>
                    <div class="min-w-0 flex-1 space-y-2">
                      <app-skeleton class="h-4 w-2/3 rounded-md"></app-skeleton>
                      <app-skeleton class="h-3 w-11/12 rounded-md"></app-skeleton>
                      <div class="flex items-center gap-2 pt-0.5">
                        <app-skeleton class="h-3 w-16 rounded-md"></app-skeleton>
                        <app-skeleton class="size-1 rounded-full"></app-skeleton>
                        <app-skeleton class="h-3 w-20 rounded-md"></app-skeleton>
                      </div>
                    </div>
                    <app-skeleton class="mt-2 size-[18px] rounded-md"></app-skeleton>
                  </div>
                </div>
              }
            </div>
          } @else {
            @for (place of store.visiblePlaces(); track place.id) {
              <button
                type="button"
                class="group flex w-full items-start gap-3 border-b border-line/70 px-5 py-4 text-left transition-colors hover:bg-surface-variant focus-visible:-outline-offset-2"
                [class.bg-primary/6]="store.selectedPlace()?.id === place.id"
                [attr.aria-pressed]="store.selectedPlace()?.id === place.id"
                (click)="onPlaceSelected(place)"
              >
                <span
                  class="mt-1.5 size-2.5 flex-none rounded-full"
                  [class]="stateDot(place)"
                  aria-hidden="true"
                ></span>
                <span class="min-w-0 flex-1">
                  <span class="block truncate text-[14px] font-semibold text-ink">{{
                    place.name
                  }}</span>
                  <span class="mt-0.5 block truncate text-[12px] text-ink-2">{{
                    place.address
                  }}</span>
                  <span class="mt-1.5 flex items-center gap-2">
                    <span class="text-[11px] font-medium text-ink-3">{{
                      categoryLabel(place)
                    }}</span>
                    <span class="size-1 rounded-full bg-line-strong"></span>
                    <span class="text-[11px] font-semibold" [class]="stateText(place)">{{
                      stateLabel(place)
                    }}</span>
                  </span>
                </span>
                <app-icon
                  name="chevron_right"
                  [size]="18"
                  class="mt-2 text-ink-3 transition-transform group-hover:translate-x-0.5"
                />
              </button>
            } @empty {
              <div class="px-5 py-8 text-center">
                <app-icon name="location_searching" [size]="32" class="text-ink-3" />
                <p class="mt-2 text-[13px] font-medium text-ink-2">
                  No hay lugares con estos filtros
                </p>
                <p class="mt-1 text-[12px] text-ink-3">Mueve el mapa o limpia los filtros.</p>
              </div>
            }
          }
        </div>

        <footer class="space-y-2.5 border-t border-line px-5 py-3">
          <app-accessibility-legend />
          @if (store.demoMode()) {
            <p class="text-[10px] leading-relaxed text-ink-3">
              Datos de lugares: © Overture Maps Foundation (CDLA-Permissive 2.0).
            </p>
          }
        </footer>
      </aside>

      <!-- Ficha del lugar seleccionado: entra y sale con animación -->
      @if (store.selectedPlace(); as place) {
        <div
          class="absolute inset-x-4 bottom-2 z-30 pb-safe lg:bottom-6"
          animate.enter="sheet-enter"
          animate.leave="sheet-leave"
        >
          <app-place-sheet
            [place]="place"
            (dismiss)="store.clearSelection()"
            (details)="openDetails(place)"
          />
        </div>
      }
    </div>
  `,
})
export class ExplorePage {
  protected readonly store = inject(ExploreStore);
  protected readonly theme = inject(ThemeService);
  protected readonly defaultCenter = DEFAULT_MAP_CENTER;
  private readonly drawer = inject(DrawerService);
  private readonly router = inject(Router);
  private readonly searchBar = viewChild(SearchBar);

  protected readonly loadingSkeleton = delayedLoading(
    () => this.store.loading() && this.store.visiblePlaces().length === 0,
  );
  protected readonly loadingStatus = computed(() => {
    if (this.store.loading() || this.loadingSkeleton()) {
      return 'Cargando lugares…';
    }
    const count = this.store.visiblePlaces().length;
    return count === 1 ? '1 lugar disponible' : `${count} lugares disponibles`;
  });

  constructor() {
    void this.store.bootstrap();
  }

  protected openMenu(): void {
    this.searchBar()?.deactivate();
    this.drawer.show();
  }

  protected closeSearch(): void {
    this.searchBar()?.blur();
  }

  protected onPlaceSelected(place: Place): void {
    this.store.select(place);
    this.store.selectFromSearch(place);
  }

  protected selectPlace(place: Place): void {
    this.store.select(place);
    this.store.centerOn(place);
  }

  /** Un clic en el mapa (sin arrastrar ni hacer zoom) cierra la ficha. */
  protected onMapClick(): void {
    this.store.clearSelection();
  }

  protected openDetails(place: Place): void {
    void this.router.navigate(['/lugares', place.id]);
  }

  protected searchThisArea(): void {
    const bounds = this.store.mapBounds();
    if (bounds) {
      void this.store.loadArea(bounds);
    }
  }

  protected onCategories(categories: ReadonlySet<Place['category']>): void {
    this.store.setCategories(categories);
  }

  protected onStates(states: ReadonlySet<Place['overallState']>): void {
    this.store.setStates(states);
  }

  protected stateDot(place: Place): string {
    return ACCESSIBILITY_STATE_META[place.overallState].dotClass;
  }

  protected stateText(place: Place): string {
    return ACCESSIBILITY_STATE_META[place.overallState].textClass;
  }

  protected stateLabel(place: Place): string {
    return ACCESSIBILITY_STATE_META[place.overallState].label;
  }

  protected categoryLabel(place: Place): string {
    return PLACE_CATEGORY_META[place.category].label;
  }
}
