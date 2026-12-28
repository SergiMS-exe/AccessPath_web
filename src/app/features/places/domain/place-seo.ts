import { cityFromAddress, placeSlugSegment } from '../../../shared/domain/slug';
import { ACCESSIBILITY_STATE_META, type PlaceDetail } from './accessibility.models';

export interface PlaceSeo {
  /** Hay al menos una dimensión con datos reales: si no, la ficha no se indexa. */
  readonly hasData: boolean;
  readonly title: string;
  readonly description: string;
  readonly path: string;
  readonly jsonLd: object | null;
}

/**
 * Metadatos de una ficha derivados SOLO de datos reales de la API: nombre,
 * dirección y semáforo por dimensión. No se inventan valoraciones ni se
 * convierte el semáforo en estrellas.
 */
export function buildPlaceSeo(detail: PlaceDetail, siteUrl: string): PlaceSeo {
  const city = cityFromAddress(detail.address);
  const path = `/lugares/${placeSlugSegment(detail.id, detail.name, detail.address)}`;
  const withData = detail.accessibility.dimensions.filter((d) => d.state !== 'no_data');
  const hasData = withData.length > 0;

  const title = `${detail.name}${city ? ` (${city})` : ''} · Accesibilidad | AccessPath`;

  const where = detail.address ? `${detail.name}, ${detail.address}.` : `${detail.name}.`;
  const summary = hasData
    ? 'Según lo que cuenta la comunidad: ' +
      withData
        .slice(0, 5)
        .map(
          (d) =>
            `${d.name.toLowerCase()}: ${ACCESSIBILITY_STATE_META[d.state].label.toLowerCase()}`,
        )
        .join('; ') +
      '.'
    : 'Todavía no hay datos de accesibilidad de este lugar.';
  const description = `${where} ${summary}`;

  // JSON-LD solo si hay datos que lo justifiquen: se publican como características
  // únicamente las dimensiones en verde (true) o en rojo (false).
  const features = withData
    .filter((d) => d.state === 'green' || d.state === 'red')
    .map((d) => ({
      '@type': 'LocationFeatureSpecification',
      name: d.name,
      value: d.state === 'green',
    }));
  const jsonLd =
    features.length > 0
      ? {
          '@context': 'https://schema.org',
          '@type': 'Place',
          name: detail.name,
          url: siteUrl.replace(/\/$/, '') + path,
          ...(detail.address
            ? { address: { '@type': 'PostalAddress', streetAddress: detail.address } }
            : {}),
          geo: {
            '@type': 'GeoCoordinates',
            latitude: detail.latitude,
            longitude: detail.longitude,
          },
          amenityFeature: features,
        }
      : null;

  return { hasData, title, description, path, jsonLd };
}
