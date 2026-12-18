import { ChangeDetectionStrategy, Component, inject, viewChild } from '@angular/core';
import { Router } from '@angular/router';

import { Icon } from '../../../../shared/ui/icon/icon';
import { Spinner } from '../../../../shared/ui/spinner/spinner';
import {
  AccessibilityLegend,
  ACCESSIBILITY_STATE_META,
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
  imports: [Icon, Spinner, AccessibilityLegend, MapCanvas, MapControls, PlaceSheet, SearchBar],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="relative h-[100dvh] w-full overflow-hidden bg-canvas lg:h-full">
      <app-map-canvas
        class="absolute inset-0"
        [center]="store.mapCenter() ?? { latitude: 40.4168, longitude: -3.7038 }"
        [zoom]="store.zoom()"
        [places]="store.visiblePlaces()"
        [dark]="theme.dark()"
        (placeClick)="selectPlace($event)"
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
        class="absolute bottom-6 left-6 top-28 z-20 hidden w-[360px] flex-col overflow-hidden rounded-3xl bg-surface shadow-e2 lg:flex"
        aria-label="Lugares en la zona"
      >
        <header class="border-b border-line px-5 py-4">
          <div class="flex items-center justify-between gap-3">
            <h2 class="text-[16px] font-bold text-ink">Lugares en esta zona</h2>
            @if (store.loading()) {
              <app-spinner [size]="18" class="text-primary" />
            } @else {
              <span
                class="rounded-full bg-surface-variant px-2.5 py-1 text-[11px] font-semibold text-ink-2"
              >
                {{ store.visiblePlaces().length }}
              </span>
            }
          </div>
          <div class="mt-2 flex items-center justify-between gap-2">
            <p class="text-[12px] text-ink-3">Toca un lugar para ver su ficha.</p>
            @if (store.demoMode()) {
              <span
                class="rounded-full bg-warning/15 px-2 py-0.5 text-[10px] font-bold uppercase text-warning"
              >
                Demo
              </span>
            }
          </div>
        </header>

        <div class="min-h-0 flex-1 overflow-y-auto thin-scroll">
          @if (store.loading() && store.visiblePlaces().length === 0) {
            <div class="flex justify-center py-10">
              <app-spinner [size]="24" class="text-primary" />
            </div>
          } @else {
            @for (place of store.visiblePlaces(); track place.id) {
              <button
                type="button"
                class="flex w-full items-start gap-3 border-b border-line/70 px-5 py-4 text-left transition-colors hover:bg-surface-variant"
                [class.bg-primary/6]="store.selectedPlace()?.id === place.id"
                (click)="onPlaceSelected(place)"
              >
                <span
                  class="mt-1.5 size-2.5 flex-none rounded-full"
                  [class]="stateDot(place)"
                  [attr.aria-label]="stateLabel(place)"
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
                <app-icon name="chevron_right" [size]="18" class="mt-2 text-ink-3" />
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

        <footer class="border-t border-line px-5 py-3">
          <app-accessibility-legend />
        </footer>
      </aside>

      <!-- Ficha del lugar seleccionado -->
      @if (store.selectedPlace(); as place) {
        <div class="absolute inset-x-4 bottom-2 z-30 pb-safe lg:bottom-6">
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
  private readonly drawer = inject(DrawerService);
  private readonly router = inject(Router);
  private readonly searchBar = viewChild(SearchBar);

  constructor() {
    void this.store.bootstrap();
  }

  protected openMenu(): void {
    this.searchBar()?.blur();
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
