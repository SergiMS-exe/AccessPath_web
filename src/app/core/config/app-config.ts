import { InjectionToken } from '@angular/core';

export interface AppConfig {
  readonly appName: string;
  /** Base de la API, sin slash final. El proxy de desarrollo apunta al backend Go. */
  readonly apiBaseUrl: string;
  /** Si el backend no responde, muestra el catálogo de ejemplo de Asturias (Oviedo). */
  readonly demoFallback: boolean;
  /** URL pública del sitio (SITE_URL en el servidor SSR); vacío = origen del navegador. */
  readonly siteUrl: string;
  /** URL de apoyo al proyecto (BUY_ME_A_COFFEE_URL); vacío = no se muestra el botón. */
  readonly buyMeACoffeeUrl: string;
}

interface RuntimeConfig {
  readonly buyMeACoffeeUrl?: string;
}

declare global {
  interface Window {
    __AP_CONFIG__?: RuntimeConfig;
  }
}

export const APP_CONFIG = new InjectionToken<AppConfig>('APP_CONFIG', {
  providedIn: 'root',
  factory: () => ({
    appName: 'AccessPath',
    apiBaseUrl: '/api/v1',
    // Los datos de ejemplo solo aparecen en el modo demo elegido por la persona; si el
    // servidor real falla se muestra un error con la opción de reintentar.
    demoFallback: false,
    siteUrl: '',
    buyMeACoffeeUrl:
      typeof window !== 'undefined' ? (window.__AP_CONFIG__?.buyMeACoffeeUrl ?? '') : '',
  }),
});
