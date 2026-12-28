import { RenderMode, ServerRoute } from '@angular/ssr';

import { LEGAL_DOCS } from './core/legal/legal-docs';

/**
 * Qué se renderiza dónde:
 * - Prerenderizado en el build: portada y textos legales (contenido estático).
 * - SSR por petición: fichas de lugares (datos reales de la API) y el 404.
 * - Cliente (sin SSR): todo lo que depende de sesión, mapa (Leaflet) o localStorage.
 *   Esas rutas llevan además `X-Robots-Tag: noindex` en nginx.
 */
export const serverRoutes: ServerRoute[] = [
  { path: '', renderMode: RenderMode.Prerender },
  {
    path: 'legal/:slug',
    renderMode: RenderMode.Prerender,
    getPrerenderParams: async () => LEGAL_DOCS.map((d) => ({ slug: d.slug })),
  },
  { path: 'eliminar-cuenta', renderMode: RenderMode.Prerender },
  { path: 'lugares/:idSlug', renderMode: RenderMode.Server },
  { path: 'mapa', renderMode: RenderMode.Client },
  { path: 'lista', renderMode: RenderMode.Client },
  { path: 'explorar', renderMode: RenderMode.Client },
  { path: 'inicio', renderMode: RenderMode.Client },
  { path: 'auth', renderMode: RenderMode.Client },
  { path: 'guardados', renderMode: RenderMode.Client },
  { path: 'mis-valoraciones', renderMode: RenderMode.Client },
  { path: 'lugares/:id/valorar', renderMode: RenderMode.Client },
  { path: 'lugares/:id/experiencia', renderMode: RenderMode.Client },
  { path: 'perfil', renderMode: RenderMode.Client },
  { path: 'perfil/prioridades', renderMode: RenderMode.Client },
  { path: 'ajustes', renderMode: RenderMode.Client },
  { path: 'ajustes/**', renderMode: RenderMode.Client },
  { path: 'moderacion', renderMode: RenderMode.Client },
  { path: 'recuperar-contrasena', renderMode: RenderMode.Client },
  { path: 'restablecer-contrasena', renderMode: RenderMode.Client },
  { path: 'verificar-email', renderMode: RenderMode.Client },
  { path: 'legal', renderMode: RenderMode.Client },
  // Cualquier otra ruta: 404 real renderizado en servidor.
  { path: '**', renderMode: RenderMode.Server },
];
