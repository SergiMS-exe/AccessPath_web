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
  templateUrl: './explore.page.html',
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
    this.store.focusOn(place);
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
