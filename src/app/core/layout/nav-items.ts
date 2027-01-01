export interface NavItem {
  readonly label: string;
  readonly icon: string;
  readonly route: string;
}

/** Secciones del menú: las mismas en la barra lateral y en el menú móvil. */
export const NAV_ITEMS: readonly NavItem[] = [
  { label: 'Explorar', icon: 'explore', route: '/mapa' },
  { label: 'Sitios guardados', icon: 'bookmark_border', route: '/guardados' },
  { label: 'Mis valoraciones', icon: 'rate_review', route: '/mis-valoraciones' },
  { label: 'Configuración', icon: 'settings', route: '/ajustes' },
];

/**
 * «Explorar» agrupa mapa y lista, y la ficha de un sitio y «Contar mi
 * experiencia» cuelgan del mapa.
 */
export function isNavItemActive(item: NavItem, url: string): boolean {
  const path = url.split(/[?#]/)[0];
  if (item.route === '/mapa') {
    return (
      path === '/mapa' ||
      path.startsWith('/mapa/') ||
      path === '/lista' ||
      path.startsWith('/lista/') ||
      path.startsWith('/lugares/')
    );
  }
  return path === item.route || path.startsWith(`${item.route}/`);
}
