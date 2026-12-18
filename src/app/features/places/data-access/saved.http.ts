import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { firstValueFrom } from 'rxjs';

import { APP_CONFIG } from '../../../core/config/app-config';
import { apiErrorFrom } from '../../../core/http/api-error';
import type { ApiResponse, CollectionDto, SavedPlaceDto } from './api.types';
import { mapSavedPlace } from './mappers';
import type { Place } from '../domain/place.model';

export interface Collection {
  readonly id: number;
  readonly code: string;
  readonly userId: number;
  readonly name: string;
  readonly isDefault: boolean;
}

@Injectable({ providedIn: 'root' })
export class SavedHttp {
  private readonly config = inject(APP_CONFIG);
  private readonly http = inject(HttpClient);

  async listCollections(userId: number): Promise<Collection[]> {
    try {
      const response = await firstValueFrom(
        this.http.get<ApiResponse<CollectionDto[]>>(
          `${this.config.apiBaseUrl}/users/${userId}/collections`,
        ),
      );
      return (response.data ?? []).map(mapCollection);
    } catch (error) {
      throw apiErrorFrom(error, 'No se pudieron cargar tus colecciones.');
    }
  }

  async createCollection(userId: number, name: string, isDefault = false): Promise<Collection> {
    try {
      const response = await firstValueFrom(
        this.http.post<ApiResponse<CollectionDto>>(`${this.config.apiBaseUrl}/collections`, {
          user_id: userId,
          name,
          is_default: isDefault,
        }),
      );
      if (!response.data) {
        throw new Error(response.error ?? 'No se pudo crear la colección.');
      }
      return mapCollection(response.data);
    } catch (error) {
      throw apiErrorFrom(error, 'No se pudo crear la colección.');
    }
  }

  async places(collectionId: number): Promise<Place[]> {
    try {
      const response = await firstValueFrom(
        this.http.get<ApiResponse<SavedPlaceDto[]>>(
          `${this.config.apiBaseUrl}/collections/${collectionId}/places`,
        ),
      );
      return (response.data ?? []).map(mapSavedPlace);
    } catch (error) {
      throw apiErrorFrom(error, 'No se pudieron cargar los sitios guardados.');
    }
  }

  async addPlace(collectionId: number, placeId: string | number): Promise<void> {
    try {
      await firstValueFrom(
        this.http.post(
          `${this.config.apiBaseUrl}/collections/${collectionId}/places/${placeId}`,
          {},
        ),
      );
    } catch (error) {
      throw apiErrorFrom(error, 'No se pudo guardar el sitio.');
    }
  }

  async removePlace(collectionId: number, placeId: string | number): Promise<void> {
    try {
      await firstValueFrom(
        this.http.delete(`${this.config.apiBaseUrl}/collections/${collectionId}/places/${placeId}`),
      );
    } catch (error) {
      throw apiErrorFrom(error, 'No se pudo quitar el sitio.');
    }
  }

  async removeCollection(collectionId: number): Promise<void> {
    try {
      await firstValueFrom(
        this.http.delete(`${this.config.apiBaseUrl}/collections/${collectionId}`),
      );
    } catch (error) {
      throw apiErrorFrom(error, 'No se pudo eliminar la colección.');
    }
  }
}

function mapCollection(dto: CollectionDto): Collection {
  return {
    id: dto.id,
    code: dto.code,
    userId: dto.user_id,
    name: dto.name,
    isDefault: dto.is_default,
  };
}
