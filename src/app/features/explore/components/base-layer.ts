import * as L from 'leaflet';

/** Mapa base sin iconos de comercios ni monumentos: calles, barrios y agua. */
export const BASE_STYLE_URL = 'https://tiles.openfreemap.org/styles/positron';

const ATTRIBUTION =
  '&copy; <a href="https://openfreemap.org">OpenFreeMap</a> ' +
  '&copy; <a href="https://www.openmaptiles.org">OpenMapTiles</a> ' +
  '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>';

/**
 * Capa vectorial de OpenFreeMap. El dibujante se descarga aparte, solo en el
 * navegador; sin WebGL se usan las teselas de imagen de OpenStreetMap.
 */
export async function createBaseLayer(): Promise<L.Layer> {
  try {
    if (!document.createElement('canvas').getContext('webgl2')) {
      throw new Error('Sin WebGL');
    }
    const { maplibreGL } = await import('@maplibre/maplibre-gl-leaflet');
    return maplibreGL({
      style: BASE_STYLE_URL,
      attributionControl: { customAttribution: ATTRIBUTION },
    });
  } catch {
    return L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 19,
      attribution:
        '&copy; <a href="https://www.openstreetmap.org/copyright">colaboradores de OpenStreetMap</a>',
    });
  }
}
