import { ApplicationConfig, mergeApplicationConfig } from '@angular/core';
import { provideServerRendering, withRoutes } from '@angular/ssr';

import { appConfig } from './app.config';
import { serverRoutes } from './app.routes.server';
import { APP_CONFIG } from './core/config/app-config';

/**
 * Configuración del servidor SSR.
 * - `API_ORIGIN`: origen del backend (el servidor SSR llama directamente, sin proxy).
 * - `SITE_URL`: dominio público para canonical, Open Graph y sitemap.
 * - Nunca se usa el catálogo de demostración: si la API falla, la página responde 5xx.
 */
const serverConfig: ApplicationConfig = {
  providers: [
    provideServerRendering(withRoutes(serverRoutes)),
    {
      provide: APP_CONFIG,
      useFactory: () => ({
        appName: 'AccessPath',
        apiBaseUrl: `${(process.env['API_ORIGIN'] ?? 'http://localhost:8080').replace(/\/$/, '')}/api/v1`,
        demoFallback: false,
        siteUrl: (process.env['SITE_URL'] ?? '').replace(/\/$/, ''),
        buyMeACoffeeUrl: (process.env['BUY_ME_A_COFFEE_URL'] ?? '').trim(),
      }),
    },
  ],
};

export const config = mergeApplicationConfig(appConfig, serverConfig);
