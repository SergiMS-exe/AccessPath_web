import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  ElementRef,
  afterNextRender,
  effect,
  inject,
  input,
  output,
  signal,
  viewChild,
} from '@angular/core';
import * as L from 'leaflet';

import {
  ACCESSIBILITY_STATE_META,
  DEFAULT_MAP_CENTER,
  FIT_RESULT_META,
  placePinSvg,
  type AccessibilityState,
  type Fit,
  type FitResultKey,
  type GeoPoint,
  type MapBounds,
  type Place,
} from '../../places';

/**
 * Mapa Leaflet/OSM con el marcador único de AccessPath: mismo dibujo siempre,
 * solo cambia el color (verde, amarillo, rojo; gris = sin datos). Emite la
 * región visible al terminar cada movimiento (equivalente a onCameraIdle).
 */
@Component({
  selector: 'app-map-canvas',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div
      #host
      class="relative z-0 h-full w-full dark:bg-[#1b1b1b]"
      [class.map-dark]="dark()"
      role="application"
      aria-label="Mapa de lugares accesibles"
    ></div>
  `,
})
export class MapCanvas {
  private readonly host = viewChild.required<ElementRef<HTMLDivElement>>('host');

  readonly center = input<GeoPoint>(DEFAULT_MAP_CENTER);
  readonly zoom = input(15);
  readonly places = input<readonly Place[]>([]);
  readonly fits = input<ReadonlyMap<string, Fit> | null>(null);
  /** Sitio elegido: su marcador se dibuja más grande y por encima. */
  readonly selectedId = input<string | null>(null);
  readonly dark = input(false);

  readonly placeClick = output<Place>();
  readonly mapClick = output<void>();
  readonly boundsChange = output<MapBounds>();
  readonly zoomChange = output<number>();

  private readonly initialized = signal(false);
  private map: L.Map | null = null;
  private layer: L.LayerGroup | null = null;
  private tileLayer: L.TileLayer | null = null;
  private readonly markers = new Map<string, L.Marker>();
  private markersSignature = '';
  private resizeObserver: ResizeObserver | null = null;

  constructor() {
    inject(DestroyRef).onDestroy(() => {
      this.resizeObserver?.disconnect();
      this.map?.remove();
      this.map = null;
    });

    afterNextRender(() => this.init());

    effect(() => {
      const places = this.places();
      const fits = this.fits();
      const selectedId = this.selectedId();
      if (this.initialized()) {
        this.renderMarkers(places, fits);
        this.highlight(selectedId);
      }
    });

    effect(() => {
      const center = this.center();
      const zoom = this.zoom();
      if (!this.initialized() || !this.map) {
        return;
      }
      const current = this.map.getCenter();
      const moved =
        Math.abs(current.lat - center.latitude) > 0.00001 ||
        Math.abs(current.lng - center.longitude) > 0.00001;
      if (moved || this.map.getZoom() !== zoom) {
        this.map.setView([center.latitude, center.longitude], zoom, { animate: true });
      }
    });
  }

  private init(): void {
    if (this.map) {
      return;
    }
    const element = this.host().nativeElement;
    const center = this.center();

    this.map = L.map(element, {
      attributionControl: true,
      zoomControl: false,
      minZoom: 4,
      maxZoom: 19,
      worldCopyJump: true,
    }).setView([center.latitude, center.longitude], this.zoom());

    this.map.attributionControl.setPrefix(false);
    this.setTiles();
    this.watchSize(element);

    this.layer = L.layerGroup().addTo(this.map);
    // Leaflet solo dispara `click` en un toque/clic sin arrastre ni zoom, que es
    // justo cuando queremos cerrar la ficha del lugar seleccionado.
    this.map.on('click', () => this.mapClick.emit());
    this.map.on('moveend', () => this.emitBounds());
    this.map.on('zoomend', () => {
      if (this.map) {
        this.zoomChange.emit(this.map.getZoom());
      }
    });
    this.map.whenReady(() => {
      this.initialized.set(true);
      this.renderMarkers(this.places(), this.fits());
      this.highlight(this.selectedId());
      this.emitBounds();
    });
  }

  /** Leaflet no se entera de que su contenedor cambia: sin esto quedan zonas grises. */
  private watchSize(element: HTMLElement): void {
    if (typeof ResizeObserver === 'undefined') {
      return;
    }
    this.resizeObserver = new ResizeObserver(() => this.map?.invalidateSize());
    this.resizeObserver.observe(element);
  }

  /** Solo cambia una clase: el marcador conserva el foco del teclado. */
  private highlight(selectedId: string | null): void {
    for (const [id, marker] of this.markers) {
      const selected = id === selectedId;
      marker.getElement()?.classList.toggle('is-selected', selected);
      marker.setZIndexOffset(selected ? 1000 : 0);
    }
  }

  /** Teselas de OpenStreetMap. En modo oscuro se invierten por CSS. */
  private setTiles(): void {
    if (!this.map) {
      return;
    }
    this.tileLayer?.remove();
    this.tileLayer = L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 19,
      attribution:
        '&copy; <a href="https://www.openstreetmap.org/copyright">colaboradores de OpenStreetMap</a>',
    }).addTo(this.map);
    this.tileLayer.bringToBack();
  }

  private renderMarkers(places: readonly Place[], fits: ReadonlyMap<string, Fit> | null): void {
    if (!this.layer) {
      return;
    }
    const signature = places
      .map((place) => {
        const fitKey = fitResultFor(fits, place.id);
        return `${place.id}:${place.overallState}:${place.latitude}:${place.longitude}:${place.name}:${fitKey ?? ''}`;
      })
      .join('|');
    if (signature === this.markersSignature) {
      return;
    }
    this.markersSignature = signature;
    this.layer.clearLayers();
    this.markers.clear();
    for (const place of places) {
      const fitKey = fitResultFor(fits, place.id);
      const state: AccessibilityState = fitKey ? FIT_RESULT_META[fitKey].state : place.overallState;
      const label = fitKey
        ? `Apto para mí: ${FIT_RESULT_META[fitKey].label}`
        : ACCESSIBILITY_STATE_META[place.overallState].label;
      const icon = L.divIcon({
        className: 'ap-map-marker',
        html: placePinSvg(state),
        iconSize: [27, 39],
        iconAnchor: [13.5, 39],
        popupAnchor: [0, -38],
      });
      const marker = L.marker([place.latitude, place.longitude], {
        icon,
        title: `${place.name} · ${label}`,
        alt: `${place.name}, ${label}`,
        keyboard: true,
        riseOnHover: true,
        bubblingMouseEvents: false,
      });
      marker.on('click', () => this.placeClick.emit(place));
      marker.addTo(this.layer);
      this.markers.set(place.id, marker);
      const element = marker.getElement();
      if (element) {
        element.setAttribute('aria-label', `${place.name} · ${label}`);
        // Leaflet marca los marcadores como role=button + tabindex=0 pero no
        // los activa con teclado; Enter/Espacio abren la ficha.
        element.addEventListener('keydown', (event: KeyboardEvent) => {
          if (event.key === 'Enter' || event.key === ' ') {
            event.preventDefault();
            event.stopPropagation();
            this.placeClick.emit(place);
          }
        });
      }
    }
  }

  private emitBounds(): void {
    if (!this.map) {
      return;
    }
    const bounds = this.map.getBounds();
    this.boundsChange.emit({
      minLat: bounds.getSouth(),
      maxLat: bounds.getNorth(),
      minLng: bounds.getWest(),
      maxLng: bounds.getEast(),
    });
  }
}

function fitResultFor(fits: ReadonlyMap<string, Fit> | null, placeId: string): FitResultKey | null {
  const fit = fits?.get(placeId);
  return fit?.available && fit.result ? fit.result : null;
}
