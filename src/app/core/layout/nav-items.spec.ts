import { NAV_ITEMS, isNavItemActive } from './nav-items';

const active = (url: string) =>
  NAV_ITEMS.filter((item) => isNavItemActive(item, url)).map((item) => item.label);

describe('menú de navegación', () => {
  it('expone cuatro secciones', () => {
    expect(NAV_ITEMS.map((item) => item.label)).toEqual([
      'Explorar',
      'Sitios guardados',
      'Mis valoraciones',
      'Configuración',
    ]);
  });

  it('marca una sola sección, también con filtros en la URL', () => {
    expect(active('/mapa')).toEqual(['Explorar']);
    expect(active('/lista?criterios=acceso.entrada')).toEqual(['Explorar']);
    expect(active('/ajustes/seguridad')).toEqual(['Configuración']);
  });

  it('la ficha de un sitio cuelga de Explorar', () => {
    expect(active('/lugares/12-museo/experiencia')).toEqual(['Explorar']);
  });

  it('el perfil no marca ninguna: tiene su enlace al pie del menú', () => {
    expect(active('/perfil/prioridades')).toEqual([]);
  });
});
