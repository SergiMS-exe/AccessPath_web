import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { firstValueFrom } from 'rxjs';

import { APP_CONFIG } from '../../../core/config/app-config';
import { apiErrorFrom } from '../../../core/http/api-error';
import type { ApiResponse } from './api.types';

import type { Fit, FitItem, FitResultKey, Priority } from '../domain/fit.models';

export type { Fit, FitItem, FitResultKey, Priority } from '../domain/fit.models';

/**
 * «Apto para mí». Todas las rutas son autenticadas y el servidor lee las
 * necesidades del perfil: aquí nunca se envían necesidades ni van en URLs.
 */
@Injectable({ providedIn: 'root' })
export class FitHttp {
  private readonly config = inject(APP_CONFIG);
  private readonly http = inject(HttpClient);

  async forPlace(placeId: string | number): Promise<Fit> {
    try {
      const r = await firstValueFrom(
        this.http.get<ApiResponse<Fit>>(`${this.config.apiBaseUrl}/me/places/${placeId}/fit`),
      );
      return normalize(r.data as Fit);
    } catch (error) {
      throw apiErrorFrom(error, 'No se pudo calcular «Apto para mí».');
    }
  }

  async forPlaces(placeIds: readonly (string | number)[]): Promise<readonly Fit[]> {
    try {
      const r = await firstValueFrom(
        this.http.get<ApiResponse<Fit[]>>(`${this.config.apiBaseUrl}/me/fit`, {
          params: { place_ids: placeIds.join(',') },
        }),
      );
      return (r.data ?? []).map(normalize);
    } catch (error) {
      throw apiErrorFrom(error, 'No se pudo calcular «Apto para mí».');
    }
  }

  async priorities(): Promise<readonly Priority[]> {
    try {
      const r = await firstValueFrom(
        this.http.get<ApiResponse<{ items: Priority[] }>>(
          `${this.config.apiBaseUrl}/me/profile/priorities`,
        ),
      );
      return r.data?.items ?? [];
    } catch (error) {
      throw apiErrorFrom(error, 'No se pudieron cargar tus prioridades.');
    }
  }

  async setPriority(criterionKey: string, level: Priority['level']): Promise<void> {
    try {
      await firstValueFrom(
        this.http.put(`${this.config.apiBaseUrl}/me/profile/priorities`, {
          criterion_key: criterionKey,
          level,
        }),
      );
    } catch (error) {
      throw apiErrorFrom(error, 'No se pudo guardar.');
    }
  }

  async reset(): Promise<void> {
    try {
      await firstValueFrom(this.http.delete(`${this.config.apiBaseUrl}/me/profile/priorities`));
    } catch (error) {
      throw apiErrorFrom(error, 'No se pudo restablecer.');
    }
  }
}

function normalize(f: Fit): Fit {
  return {
    ...f,
    met: f.met ?? [],
    failed: f.failed ?? [],
    reservations: f.reservations ?? [],
    unconfirmed: f.unconfirmed ?? [],
    not_applicable: f.not_applicable ?? [],
    confirmations: f.confirmations ?? 0,
  };
}
