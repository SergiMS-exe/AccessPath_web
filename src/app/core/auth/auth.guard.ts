import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';

import { AuthStore } from './auth.store';

/**
 * Rutas privadas: guardados, valoraciones, perfil y ajustes.
 * El mapa y el detalle son públicos en web (también en modo demo).
 */
export const authGuard: CanActivateFn = (_route, state) => {
  const auth = inject(AuthStore);
  const router = inject(Router);

  if (auth.isAuthenticated()) {
    return true;
  }
  return router.createUrlTree(['/auth'], {
    queryParams: { redirect: state.url },
  });
};

/** Evita volver al formulario de acceso cuando ya hay sesión. */
export const guestGuard: CanActivateFn = () => {
  const auth = inject(AuthStore);
  const router = inject(Router);

  return auth.isAuthenticated() ? router.createUrlTree(['/mapa']) : true;
};
