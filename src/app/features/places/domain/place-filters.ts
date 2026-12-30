/**
 * Filtros por criterio de accesibilidad. Un criterio «cumple» solo si está en
 * verde (con «incluir parciales», verde o amarillo); sin datos nunca cumple.
 * Varios filtros se combinan con Y. El servidor los aplica en SQL antes de
 * paginar, así que mapa y lista muestran siempre los mismos resultados.
 *
 * Un «token» es una clave de criterio (`acceso.entrada`) o varias unidas por
 * `|` para «O» (`movilidad_interior.ascensor|movilidad_interior.desnivel`).
 */
export interface QuickFilter {
  readonly token: string;
  readonly label: string;
}

export const QUICK_FILTERS: readonly QuickFilter[] = [
  { token: 'acceso.entrada', label: 'Entrada accesible' },
  { token: 'aseos.existe', label: 'Aseo adaptado' },
  { token: 'movilidad_interior.circulacion', label: 'Interior transitable en silla' },
  {
    token: 'movilidad_interior.ascensor|movilidad_interior.desnivel',
    label: 'Ascensor o sin desniveles',
  },
  { token: 'sensorial_env.espacio_tranquilo', label: 'Espacio tranquilo' },
  { token: 'auditiva.bucle', label: 'Bucle magnético' },
  { token: 'auditiva.avisos_visuales', label: 'Avisos visuales' },
  { token: 'ceguera.perro_guia', label: 'Perro guía permitido' },
];

/** Parámetros que entiende el servidor (/places/map, /places/nearby, /places). */
export interface ServerFilters {
  readonly criteria: readonly string[];
  readonly includePartial: boolean;
  readonly confirmedOnly: boolean;
  readonly categories: readonly string[];
}

export const NO_SERVER_FILTERS: ServerFilters = {
  criteria: [],
  includePartial: false,
  confirmedOnly: false,
  categories: [],
};

const TOKEN_RE = /^[a-z0-9_]+\.[a-z0-9_]+(\|[a-z0-9_]+\.[a-z0-9_]+)*$/;

/** Parámetros de URL («filtros normales», compartibles; nunca necesidades). */
export function filtersToQueryParams(f: ServerFilters): Record<string, string | null> {
  return {
    criterios: f.criteria.length > 0 ? [...f.criteria].sort().join(',') : null,
    parciales: f.includePartial ? '1' : null,
    confirmados: f.confirmedOnly ? '1' : null,
    categorias: f.categories.length > 0 ? [...f.categories].sort().join(',') : null,
  };
}

/** Lee los filtros de la URL, descartando valores con formato no válido. */
export function filtersFromQueryParams(get: (name: string) => string | null): ServerFilters {
  const list = (v: string | null): string[] =>
    v
      ? v
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean)
      : [];
  return {
    criteria: list(get('criterios'))
      .filter((t) => TOKEN_RE.test(t))
      .slice(0, 12),
    includePartial: get('parciales') === '1',
    confirmedOnly: get('confirmados') === '1',
    categories: list(get('categorias'))
      .filter((c) => /^[a-z_]+$/.test(c))
      .slice(0, 13),
  };
}

export function hasServerFilters(f: ServerFilters): boolean {
  return f.criteria.length > 0 || f.categories.length > 0;
}

/**
 * Número que enseña el botón «Filtros»: cada opción elegida cuenta una. Aceptar
 * salvedades no cuenta (solo afina los criterios) y «solo datos confirmados»
 * únicamente si hay algún criterio, que es cuando actúa.
 */
export function countActiveFilters(f: {
  readonly categories: ReadonlySet<string>;
  readonly criteria: ReadonlySet<string>;
  readonly states?: ReadonlySet<string>;
  readonly confirmedOnly: boolean;
  readonly onlyFit: boolean;
}): number {
  return (
    f.categories.size +
    f.criteria.size +
    (f.states?.size ?? 0) +
    (f.confirmedOnly && f.criteria.size > 0 ? 1 : 0) +
    (f.onlyFit ? 1 : 0)
  );
}
