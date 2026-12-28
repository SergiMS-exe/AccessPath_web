import {
  filtersFromQueryParams,
  filtersToQueryParams,
  hasServerFilters,
  NO_SERVER_FILTERS,
  QUICK_FILTERS,
} from './place-filters';

describe('filtros por criterio en la URL', () => {
  it('ida y vuelta, con orden normalizado', () => {
    const params = filtersToQueryParams({
      criteria: ['b.x', 'a.y|c.z'],
      includePartial: true,
      confirmedOnly: false,
      categories: ['hotel', 'cafe'],
    });
    expect(params).toEqual({
      criterios: 'a.y|c.z,b.x',
      parciales: '1',
      confirmados: null,
      categorias: 'cafe,hotel',
    });
    const back = filtersFromQueryParams(
      (n) => (params as Record<string, string | null>)[n] ?? null,
    );
    expect(back.criteria).toEqual(['a.y|c.z', 'b.x']);
    expect(back.includePartial).toBe(true);
    expect(back.categories).toEqual(['cafe', 'hotel']);
  });

  it('descarta valores con formato no válido', () => {
    const f = filtersFromQueryParams((n) =>
      n === 'criterios'
        ? "acceso.entrada,x';DROP,sinpunto"
        : n === 'categorias'
          ? 'cafe,<script>'
          : null,
    );
    expect(f.criteria).toEqual(['acceso.entrada']);
    expect(f.categories).toEqual(['cafe']);
  });

  it('sin filtros no hay parámetros', () => {
    expect(hasServerFilters(NO_SERVER_FILTERS)).toBe(false);
    expect(Object.values(filtersToQueryParams(NO_SERVER_FILTERS)).every((v) => v === null)).toBe(
      true,
    );
  });

  it('los filtros rápidos usan los criterios acordados', () => {
    expect(QUICK_FILTERS.map((q) => q.token)).toEqual([
      'acceso.entrada',
      'aseos.existe',
      'movilidad_interior.circulacion',
      'movilidad_interior.ascensor|movilidad_interior.desnivel',
      'sensorial_env.espacio_tranquilo',
      'auditiva.bucle',
      'auditiva.avisos_visuales',
      'ceguera.perro_guia',
    ]);
  });
});
