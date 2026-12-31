import { NO_SERVER_FILTERS, type ServerFilters } from '../domain/place-filters';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { firstValueFrom } from 'rxjs';

import { APP_CONFIG } from '../../../core/config/app-config';
import { apiErrorFrom } from '../../../core/http/api-error';
import type { MapBounds, Place, PlaceListPage } from '../domain/place.model';
import type { PlaceDetail, PlaceSubmission } from '../domain/accessibility.models';
import type {
  ApiResponse,
  AutocompleteItemDto,
  PlaceDetailDto,
  PlaceDto,
  PlaceListResultDto,
  PlaceMapItemDto,
  SubmissionDto,
} from './api.types';
import {
  mapCreatedPlace,
  mapPlaceDetail,
  mapPlaceList,
  mapPlacePins,
  mapSubmission,
} from './mappers';

/** Comentarios por página; el resto se pide con «Ver más». */
const SUBMISSIONS_PAGE_SIZE = 20;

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

  async mapPins(bounds: MapBounds, filters: ServerFilters = NO_SERVER_FILTERS): Promise<Place[]> {
    try {
      let params = new HttpParams()
        .set('min_lat', bounds.minLat)
        .set('max_lat', bounds.maxLat)
        .set('min_lng', bounds.minLng)
        .set('max_lng', bounds.maxLng)
        // El máximo del servidor: con los 100 por defecto los grupos contarían de menos.
        .set('limit', 500);
      params = this.applyFilterParams(params, filters);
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

  /**
   * Lista paginada de lugares con filtros aplicados en el servidor
   * (GET /places). Mismos parámetros de criterio/categoría que el mapa.
   */
  async list(options: {
    readonly search?: string;
    readonly limit?: number;
    readonly offset?: number;
    readonly filters?: ServerFilters;
  }): Promise<PlaceListPage> {
    try {
      const filters = options.filters ?? NO_SERVER_FILTERS;
      let params = new HttpParams();
      const search = options.search?.trim() ?? '';
      if (search) {
        params = params.set('search', search);
      }
      if (options.limit !== undefined) {
        params = params.set('limit', options.limit);
      }
      if (options.offset !== undefined) {
        params = params.set('offset', options.offset);
      }
      params = this.applyFilterParams(params, filters);
      const response = await firstValueFrom(
        this.http.get<ApiResponse<PlaceListResultDto>>(`${this.config.apiBaseUrl}/places`, {
          params,
        }),
      );
      return mapPlaceList(response.data);
    } catch (error) {
      throw apiErrorFrom(error, 'No se pudieron cargar los lugares.');
    }
  }

  /** Catálogo de criterios para «Más filtros» (GET /dimensions). */
  async criteriaCatalog(): Promise<readonly { token: string; label: string }[]> {
    try {
      const response = await firstValueFrom(
        this.http.get<
          ApiResponse<
            readonly {
              criteria?: readonly { key: string; prompt: string; short_label?: string }[];
            }[]
          >
        >(`${this.config.apiBaseUrl}/dimensions`),
      );
      return (response.data ?? []).flatMap((d) =>
        (d.criteria ?? []).map((c) => ({ token: c.key, label: c.short_label?.trim() || c.prompt })),
      );
    } catch (error) {
      throw apiErrorFrom(error, 'No se pudieron cargar más filtros.');
    }
  }

  async detail(placeId: string | number): Promise<PlaceDetail> {
    try {
      const response = await firstValueFrom(
        this.http.get<ApiResponse<PlaceDetailDto>>(`${this.config.apiBaseUrl}/places/${placeId}`, {
          params: { submissions_limit: SUBMISSIONS_PAGE_SIZE },
        }),
      );
      if (!response.data) {
        throw new Error('El lugar no existe.');
      }
      return mapPlaceDetail(response.data);
    } catch (error) {
      throw apiErrorFrom(error, 'No se pudo cargar el detalle.');
    }
  }

  /** Valoraciones anteriores a `beforeId` (la última ya cargada). */
  async submissions(placeId: number, beforeId: number): Promise<readonly PlaceSubmission[]> {
    try {
      const response = await firstValueFrom(
        this.http.get<ApiResponse<SubmissionDto[]>>(
          `${this.config.apiBaseUrl}/places/${placeId}/submissions`,
          { params: { limit: SUBMISSIONS_PAGE_SIZE, before_id: beforeId } },
        ),
      );
      return (response.data ?? []).map(mapSubmission);
    } catch (error) {
      throw apiErrorFrom(error, 'No se pudieron cargar más comentarios.');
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
  private applyFilterParams(params: HttpParams, filters: ServerFilters): HttpParams {
    let next = params;
    if (filters.criteria.length > 0) {
      next = next.set('criteria', [...filters.criteria].sort().join(','));
    }
    if (filters.categories.length > 0) {
      next = next.set('category', [...filters.categories].sort().join(','));
    }
    if (filters.includePartial) {
      next = next.set('include_partial', 'true');
    }
    if (filters.confirmedOnly) {
      next = next.set('confirmed_only', 'true');
    }
    return next;
  }
}
