import { HttpErrorResponse } from '@angular/common/http';

/** Error normalizado de la API. El backend responde `{ data, error }`. */
export class ApiError extends Error {
  constructor(
    readonly status: number,
    message: string,
    readonly requestId: string | null = null,
  ) {
    super(message);
    this.name = 'ApiError';
  }
}

interface ErrorEnvelope {
  readonly error?: string | null;
}

export function apiErrorFrom(
  error: unknown,
  fallback = 'Algo salió mal. Inténtalo de nuevo.',
): ApiError {
  if (error instanceof ApiError) {
    return error;
  }
  if (error instanceof HttpErrorResponse) {
    const body = error.error as ErrorEnvelope | string | null;
    const envelopeMessage =
      typeof body === 'object' && body !== null && typeof body.error === 'string'
        ? body.error
        : null;
    const status = error.status || 0;
    const message =
      envelopeMessage ||
      (status === 0
        ? 'No se pudo conectar con el servidor.'
        : status === 429
          ? 'Demasiadas peticiones. Espera un momento.'
          : error.message) ||
      fallback;
    return new ApiError(status, message, error.headers?.get('X-Request-Id') ?? null);
  }
  if (error instanceof Error) {
    return new ApiError(0, error.message || fallback);
  }
  return new ApiError(0, fallback);
}

export function apiErrorMessage(error: unknown, fallback?: string): string {
  return apiErrorFrom(error, fallback).message;
}
