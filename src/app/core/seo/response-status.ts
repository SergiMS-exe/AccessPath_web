import { RESPONSE_INIT, inject } from '@angular/core';

/**
 * Permite a una página fijar el estado HTTP (y cabeceras) de la respuesta SSR.
 * En el navegador no hace nada. Úsalo desde un constructor o un contexto de inyección.
 */
export function useResponseStatus(): {
  set: (status: number, headers?: Record<string, string>) => void;
} {
  const init = inject(RESPONSE_INIT, { optional: true });
  return {
    set(status, headers) {
      if (!init) {
        return;
      }
      init.status = status;
      if (headers) {
        const merged = new Headers(init.headers as HeadersInit | undefined);
        for (const [k, v] of Object.entries(headers)) {
          merged.set(k, v);
        }
        init.headers = merged;
      }
    },
  };
}
