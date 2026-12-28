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
  readonly hint: string;
}

export const QUICK_FILTERS: readonly QuickFilter[] = [
  { token: 'acceso.entrada', label: 'Entrada accesible', hint: 'Sin escalón o con rampa cómoda' },
  { token: 'aseos.existe', label: 'Aseo adaptado', hint: 'Hay aseo adaptado' },
  {
    token: 'movilidad_interior.circulacion',
    label: 'Interior transitable en silla',
    hint: 'Se circula con holgura',
  },
  {
    token: 'movilidad_interior.ascensor|movilidad_interior.desnivel',
    label: 'Ascensor o sin desniveles',
    hint: 'Ascensor que funciona o todo a un mismo nivel',
  },
  {
    token: 'sensorial_env.espacio_tranquilo',
    label: 'Espacio tranquilo',
    hint: 'Hay un rincón tranquilo',
  },
  { token: 'auditiva.bucle', label: 'Bucle magnético', hint: 'Hay bucle magnético señalizado' },
  {
    token: 'auditiva.avisos_visuales',
    label: 'Avisos visuales',
    hint: 'Los avisos también son visuales',
  },
  { token: 'ceguera.perro_guia', label: 'Perro guía permitido', hint: 'Se permite el perro guía' },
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
