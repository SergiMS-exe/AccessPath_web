/** A partir de este zoom ya no se agrupa: cada sitio tiene su marcador. */
export const CLUSTER_MAX_ZOOM = 17;

/** Distancia en píxeles de pantalla por debajo de la cual dos sitios se juntan. */
export const CLUSTER_RADIUS_PX = 56;

export interface Point {
  readonly latitude: number;
  readonly longitude: number;
}

export interface MarkerCluster<T extends Point> {
  readonly items: readonly T[];
  readonly latitude: number;
  readonly longitude: number;
}

/** Posición en píxeles (Web Mercator, teselas de 256) con el mundo entero al zoom dado. */
function project(point: Point, zoom: number): readonly [number, number] {
  const size = 256 * 2 ** zoom;
  const sin = Math.sin((Math.max(-85, Math.min(85, point.latitude)) * Math.PI) / 180);
  return [
    ((point.longitude + 180) / 360) * size,
    (0.5 - Math.log((1 + sin) / (1 - sin)) / (4 * Math.PI)) * size,
  ];
}

/**
 * Junta los sitios que se pisarían en pantalla. Cada grupo se forma alrededor
 * del primer sitio libre, así que el resultado no cambia al desplazar el mapa,
 * solo al cambiar el zoom. Un sitio solo es un grupo de uno.
 */
export function clusterMarkers<T extends Point>(
  items: readonly T[],
  zoom: number,
): readonly MarkerCluster<T>[] {
  if (zoom >= CLUSTER_MAX_ZOOM) {
    return items.map((item) => toCluster([item]));
  }
  const groups: { x: number; y: number; items: T[] }[] = [];
  for (const item of items) {
    const [x, y] = project(item, zoom);
    const group = groups.find((g) => Math.hypot(g.x - x, g.y - y) < CLUSTER_RADIUS_PX);
    if (group) {
      group.items.push(item);
    } else {
      groups.push({ x, y, items: [item] });
    }
  }
  return groups.map((group) => toCluster(group.items));
}

function toCluster<T extends Point>(items: readonly T[]): MarkerCluster<T> {
  const sum = (pick: (item: T) => number) => items.reduce((total, item) => total + pick(item), 0);
  return {
    items,
    latitude: sum((item) => item.latitude) / items.length,
    longitude: sum((item) => item.longitude) / items.length,
  };
}
