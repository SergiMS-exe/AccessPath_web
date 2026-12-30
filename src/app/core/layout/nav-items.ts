export interface NavItem {
  readonly label: string;
  readonly icon: string;
  readonly route: string;
}

/** Secciones del menú: las mismas en la barra lateral y en el menú móvil. */
export const NAV_ITEMS: readonly NavItem[] = [
  { label: 'Mapa', icon: 'map', route: '/mapa' },
  { label: 'Lugares', icon: 'list', route: '/lista' },
  { label: 'Inicio', icon: 'home', route: '/inicio' },
  { label: 'Sitios guardados', icon: 'bookmark_border', route: '/guardados' },
  { label: 'Mis valoraciones', icon: 'rate_review', route: '/mis-valoraciones' },
  { label: 'Configuración', icon: 'settings', route: '/ajustes' },
];

/** La ficha de un sitio y «Contar mi experiencia» cuelgan del mapa. */
export function isNavItemActive(item: NavItem, url: string): boolean {
  const path = url.split(/[?#]/)[0];
  if (item.route === '/mapa' && path.startsWith('/lugares/')) {
    return true;
  }
  return path === item.route || path.startsWith(`${item.route}/`);
}
