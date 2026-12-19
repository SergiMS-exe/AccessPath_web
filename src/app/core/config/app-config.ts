import { InjectionToken } from '@angular/core';

export interface AppConfig {
  readonly appName: string;
  /** Base de la API, sin slash final. El proxy de desarrollo apunta al backend Go. */
  readonly apiBaseUrl: string;
  /** Si el backend no responde, muestra el catálogo de ejemplo de Asturias (Oviedo). */
  readonly demoFallback: boolean;
}

export const APP_CONFIG = new InjectionToken<AppConfig>('APP_CONFIG', {
  providedIn: 'root',
  factory: () => ({
    appName: 'AccessPath',
    apiBaseUrl: '/api/v1',
    demoFallback: true,
  }),
});
