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
  type Fit,
  type FitResultKey,
  type GeoPoint,
  type MapBounds,
  type Place,
} from '../../places';

/**
 * Mapa Leaflet/OSM con marcadores con la misma semántica de color que Google
 * Maps en la app móvil (verde, naranja, rojo; azul = sin datos). Emite la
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
  readonly dark = input(false);

  readonly placeClick = output<Place>();
  readonly mapClick = output<void>();
  readonly boundsChange = output<MapBounds>();
  readonly zoomChange = output<number>();

  private readonly initialized = signal(false);
  private map: L.Map | null = null;
  private layer: L.LayerGroup | null = null;
  private tileLayer: L.TileLayer | null = null;
  private markersSignature = '';

  constructor() {
    inject(DestroyRef).onDestroy(() => {
      this.map?.remove();
      this.map = null;
    });

    afterNextRender(() => this.init());

    effect(() => {
      const places = this.places();
      const fits = this.fits();
      if (this.initialized()) {
        this.renderMarkers(places, fits);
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

    this.setTiles();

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
      this.emitBounds();
    });
  }

  /** Teselas de OpenStreetMap. En modo oscuro se invierten por CSS. */
  private setTiles(): void {
    if (!this.map) {
      return;
    }
    this.tileLayer?.remove();
    this.tileLayer = L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 19,
      attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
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
    for (const place of places) {
      const meta = ACCESSIBILITY_STATE_META[place.overallState];
      const fitKey = fitResultFor(fits, place.id);
      const fitMeta = fitKey ? FIT_RESULT_META[fitKey] : null;
      const fitSuffix = fitMeta ? ` · Apto para mí: ${fitMeta.label}` : '';
      const icon = L.divIcon({
        className: 'ap-map-marker',
        html: markerSvg(meta.markerHex, fitKey ? fitMeta : null),
        iconSize: [27, 43],
        iconAnchor: [13.5, 43],
        popupAnchor: [0, -38],
      });
      const marker = L.marker([place.latitude, place.longitude], {
        icon,
        title: `${place.name} · ${meta.label}${fitSuffix}`,
        alt: `${place.name}, ${meta.label}${fitSuffix}`,
        keyboard: true,
        riseOnHover: true,
        bubblingMouseEvents: false,
      });
      marker.on('click', () => this.placeClick.emit(place));
      marker.addTo(this.layer);
      const element = marker.getElement();
      if (element) {
        element.setAttribute('aria-label', `${place.name} · ${meta.label}${fitSuffix}`);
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

function markerSvg(
  color: string,
  fit: { readonly markerHex: string; readonly glyph: string } | null,
): string {
  const fitBadge = fit
    ? `<g>
        <circle cx="21.5" cy="8" r="6" fill="#ffffff" stroke="${fit.markerHex}" stroke-width="1.8"/>
        <text x="21.5" y="11.4" text-anchor="middle" font-family="Arial, sans-serif" font-size="9" font-weight="700" fill="${fit.markerHex}">${fit.glyph}</text>
      </g>`
    : '';
  return `<svg xmlns="http://www.w3.org/2000/svg" width="27" height="43" viewBox="0 0 27 43" aria-hidden="true">
    <path fill="${color}" stroke="#ffffff" stroke-width="1.5" d="M13.5 1C6.6 1 1 6.6 1 13.5c0 9.4 12.5 27.7 12.5 27.7S26 22.9 26 13.5C26 6.6 20.4 1 13.5 1z"/>
    <circle cx="13.5" cy="13.5" r="5" fill="#ffffff"/>
    ${fitBadge}
  </svg>`;
}
