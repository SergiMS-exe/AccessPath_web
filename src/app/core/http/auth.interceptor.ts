import type { HttpInterceptorFn } from '@angular/common/http';
import { HttpErrorResponse } from '@angular/common/http';
import { inject } from '@angular/core';
import { catchError, from, switchMap, throwError } from 'rxjs';

import { AuthSessionService } from '../auth/auth-session.service';

/**
 * Adjunta Bearer + X-Request-Id y renueva el token una vez ante un 401.
 * Mismo contrato que `ApiClient.kt` de la app móvil.
 */
export const authInterceptor: HttpInterceptorFn = (req, next) => {
  const session = inject(AuthSessionService);
  const requestId = newRequestId();
  const token = session.token();

  let request = req.clone({
    setHeaders: {
      'X-Request-Id': requestId,
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
  });

  return next(request).pipe(
    catchError((error: unknown) => {
      const isUnauthorized = error instanceof HttpErrorResponse && error.status === 401;
      const isAuthCall = req.url.includes('/auth/');
      const canRefresh = session.refreshToken() !== null;

      if (!isUnauthorized || isAuthCall || !canRefresh) {
        return throwError(() => error);
      }

      return from(session.refresh()).pipe(
        switchMap((refreshed) => {
          if (!refreshed) {
            return throwError(() => error);
          }
          const newToken = session.token();
          request = request.clone({
            setHeaders: {
              'X-Request-Id': requestId,
              ...(newToken ? { Authorization: `Bearer ${newToken}` } : {}),
            },
          });
          return next(request);
        }),
      );
    }),
  );
};

function newRequestId(): string {
  const bytes = new Uint8Array(8);
  if (typeof crypto !== 'undefined' && typeof crypto.getRandomValues === 'function') {
    crypto.getRandomValues(bytes);
  } else {
    for (let i = 0; i < bytes.length; i += 1) {
      bytes[i] = Math.floor(Math.random() * 256);
    }
  }
  return Array.from(bytes, (byte) => byte.toString(16).padStart(2, '0')).join('');
}
