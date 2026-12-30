import { NO_SERVER_FILTERS, type ServerFilters } from '../domain/place-filters';
import { matchesDemoFilters } from './demo-filters';
import { DEMO_PLACES } from './demo-places';

const names = (filters: Partial<ServerFilters>) =>
  DEMO_PLACES.filter((p) => matchesDemoFilters(p, { ...NO_SERVER_FILTERS, ...filters })).map(
    (p) => p.name,
  );

describe('filtros en modo demo', () => {
  it('sin filtros salen todos', () => {
    expect(names({})).toHaveLength(DEMO_PLACES.length);
  });

  it('un criterio deja solo los que están en verde', () => {
    const result = names({ criteria: ['acceso.entrada'] });
    expect(result).toContain('Museo de Bellas Artes de Asturias');
    expect(result).not.toContain('Teatro Campoamor');
  });

  it('con salvedades entran también los amarillos, nunca los rojos', () => {
    const result = names({ criteria: ['acceso.entrada'], includePartial: true });
    expect(result).toContain('Teatro Campoamor');
    expect(result).not.toContain('Restaurante Sidrería El Ferroviario');
  });

  it('un criterio que nadie ha contestado no lo cumple ningún sitio', () => {
    expect(names({ criteria: ['ceguera.perro_guia'] })).toEqual([]);
  });

  it('las claves unidas por | se combinan con O', () => {
    expect(names({ criteria: ['ceguera.perro_guia|acceso.entrada'] })).toEqual(
      names({ criteria: ['acceso.entrada'] }),
    );
  });

  it('se combina con el tipo de sitio', () => {
    expect(names({ criteria: ['acceso.entrada'], categories: ['museum'] })).toEqual([
      'Museo de Bellas Artes de Asturias',
    ]);
  });
});
