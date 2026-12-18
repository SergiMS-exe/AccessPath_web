import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { firstValueFrom } from 'rxjs';

import { APP_CONFIG } from '../../../core/config/app-config';
import { apiErrorFrom } from '../../../core/http/api-error';
import type { Place, MapBounds } from '../domain/place.model';
import type { PlaceDetail } from '../domain/accessibility.models';
import type {
  ApiResponse,
  AutocompleteItemDto,
  PlaceDetailDto,
  PlaceDto,
  PlaceMapItemDto,
} from './api.types';
import { mapCreatedPlace, mapPlaceDetail, mapPlacePins } from './mappers';

export interface CatalogSuggestion {
  readonly placeId: string;
  readonly mainText: string;
  readonly secondaryText: string;
  readonly source: string;
  readonly externalId: string;
  readonly localPlaceId: number | null;
}

@Injectable({ providedIn: 'root' })
export class PlacesHttp {
  private readonly config = inject(APP_CONFIG);
  private readonly http = inject(HttpClient);

  async mapPins(bounds: MapBounds): Promise<Place[]> {
    try {
      const params = new HttpParams()
        .set('min_lat', bounds.minLat)
        .set('max_lat', bounds.maxLat)
        .set('min_lng', bounds.minLng)
        .set('max_lng', bounds.maxLng);
      const response = await firstValueFrom(
        this.http.get<ApiResponse<PlaceMapItemDto[]>>(`${this.config.apiBaseUrl}/places/map`, {
          params,
        }),
      );
      return mapPlacePins(response.data);
    } catch (error) {
      throw apiErrorFrom(error, 'No se pudo cargar la zona.');
    }
  }

  async detail(placeId: string | number): Promise<PlaceDetail> {
    try {
      const response = await firstValueFrom(
        this.http.get<ApiResponse<PlaceDetailDto>>(`${this.config.apiBaseUrl}/places/${placeId}`),
      );
      if (!response.data) {
        throw new Error('El lugar no existe.');
      }
      return mapPlaceDetail(response.data);
    } catch (error) {
      throw apiErrorFrom(error, 'No se pudo cargar el detalle.');
    }
  }

  async search(query: string, session: string): Promise<CatalogSuggestion[]> {
    try {
      const params = new HttpParams().set('q', query).set('session', session);
      const response = await firstValueFrom(
        this.http.get<ApiResponse<AutocompleteItemDto[]>>(
          `${this.config.apiBaseUrl}/places/search`,
          {
            params,
          },
        ),
      );
      return (response.data ?? []).map((item) => ({
        placeId: item.place_id,
        mainText: item.main_text,
        secondaryText: item.secondary_text,
        source: item.source ?? '',
        externalId: item.external_id ?? '',
        localPlaceId: item.local_place_id ?? null,
      }));
    } catch (error) {
      throw apiErrorFrom(error, 'Error al buscar. Intenta de nuevo.');
    }
  }

  async importFromCatalog(
    source: string,
    externalId: string,
    placeId: number | null = null,
  ): Promise<Place> {
    try {
      const response = await firstValueFrom(
        this.http.post<ApiResponse<PlaceDto>>(`${this.config.apiBaseUrl}/places/from-catalog`, {
          source,
          external_id: externalId,
          place_id: placeId,
        }),
      );
      if (!response.data) {
        throw new Error(response.error ?? 'No se pudo añadir el lugar.');
      }
      return mapCreatedPlace(response.data);
    } catch (error) {
      throw apiErrorFrom(error, 'No se pudo añadir el lugar.');
    }
  }

  async createCommunity(input: {
    name: string;
    address: string;
    latitude: number;
    longitude: number;
    category?: string | null;
    description?: string | null;
  }): Promise<Place> {
    try {
      const response = await firstValueFrom(
        this.http.post<ApiResponse<PlaceDto>>(`${this.config.apiBaseUrl}/places/community`, {
          ...input,
        }),
      );
      if (!response.data) {
        throw new Error(response.error ?? 'No se pudo crear el lugar.');
      }
      return mapCreatedPlace(response.data);
    } catch (error) {
      throw apiErrorFrom(error, 'No se pudo crear el lugar.');
    }
  }
}
