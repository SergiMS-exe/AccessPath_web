import { NAV_ITEMS, isNavItemActive } from './nav-items';

const active = (url: string) =>
  NAV_ITEMS.filter((item) => isNavItemActive(item, url)).map((item) => item.label);

describe('menú de navegación', () => {
  it('marca una sola sección, también con filtros en la URL', () => {
    expect(active('/lista?criterios=acceso.entrada')).toEqual(['Lugares']);
    expect(active('/ajustes/seguridad')).toEqual(['Configuración']);
  });

  it('la ficha de un sitio cuelga del mapa', () => {
    expect(active('/lugares/12-museo/experiencia')).toEqual(['Mapa']);
  });

  it('el perfil no marca ninguna: tiene su enlace al pie del menú', () => {
    expect(active('/perfil/prioridades')).toEqual([]);
  });
});
