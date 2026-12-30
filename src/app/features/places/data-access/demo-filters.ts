import type { Place } from '../domain/place.model';
import type { ServerFilters } from '../domain/place-filters';

/**
 * Aplica en memoria los filtros que en producción resuelve el servidor. Solo
 * para el modo demo, que no hace peticiones.
 *
 * Mismas reglas que el servidor: varios criterios se combinan con Y; las claves
 * unidas por `|`, con O; solo cumple el verde (o el amarillo con
 * `includePartial`) y sin datos nunca cumple.
 */
export function matchesDemoFilters(place: Place, filters: ServerFilters): boolean {
  if (filters.categories.length > 0 && !filters.categories.includes(place.category)) {
    return false;
  }
  const criteria = place.dimensions.flatMap((dimension) => dimension.criteria);
  return filters.criteria.every((token) => {
    const keys = token.split('|');
    return criteria.some(
      (criterion) =>
        keys.includes(criterion.key) &&
        (criterion.state === 'green' || (filters.includePartial && criterion.state === 'yellow')) &&
        (!filters.confirmedOnly || criterion.confidence.nDefined >= 2),
    );
  });
}
