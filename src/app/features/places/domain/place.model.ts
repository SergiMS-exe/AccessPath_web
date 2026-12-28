import type { AccessibilityState, DimensionScore } from './accessibility.models';

/**
 * Lugar tal y como lo pinta el mapa, las listas y las tarjetas de guardados.
 * Espejo de `data/Place.kt` de AccessPath Mobile.
 */
export interface Place {
  readonly id: string;
  readonly name: string;
  readonly address: string;
  readonly latitude: number;
  readonly longitude: number;
  readonly category: PlaceCategory;
  readonly imageUrl: string | null;
  readonly description: string | null;
  readonly overallState: AccessibilityState;
  readonly dimensions: readonly DimensionScore[];
}

export type PlaceCategory =
  | 'restaurant'
  | 'cafe'
  | 'hotel'
  | 'museum'
  | 'theater'
  | 'library'
  | 'shop'
  | 'mall'
  | 'hospital'
  | 'pharmacy'
  | 'park'
  | 'transport'
  | 'other';

export interface PlaceCategoryMeta {
  readonly label: string;
  /** Nombre lógico del icono (se traduce al set Lucide en `<app-icon>`). */
  readonly icon: string;
}

export const PLACE_CATEGORIES: readonly PlaceCategory[] = [
  'restaurant',
  'cafe',
  'hotel',
  'museum',
  'theater',
  'library',
  'shop',
  'mall',
  'hospital',
  'pharmacy',
  'park',
  'transport',
  'other',
] as const;

export const PLACE_CATEGORY_META: Record<PlaceCategory, PlaceCategoryMeta> = {
  restaurant: { label: 'Restaurante', icon: 'restaurant' },
  cafe: { label: 'Cafetería', icon: 'local_cafe' },
  hotel: { label: 'Hotel', icon: 'hotel' },
  museum: { label: 'Museo', icon: 'museum' },
  theater: { label: 'Teatro', icon: 'theaters' },
  library: { label: 'Biblioteca', icon: 'local_library' },
  shop: { label: 'Tienda', icon: 'store' },
  mall: { label: 'Centro Comercial', icon: 'shopping_bag' },
  hospital: { label: 'Hospital', icon: 'local_hospital' },
  pharmacy: { label: 'Farmacia', icon: 'local_pharmacy' },
  park: { label: 'Parque', icon: 'park' },
  transport: { label: 'Transporte', icon: 'directions_transit' },
  other: { label: 'Otro', icon: 'place' },
};

export function placeCategoryFromApi(value: string | null | undefined): PlaceCategory {
  const normalized = (value ?? '').toLowerCase().trim();
  return (PLACE_CATEGORIES as readonly string[]).includes(normalized)
    ? (normalized as PlaceCategory)
    : 'other';
}

/** Página de la pantalla de lista (GET /places). */
export interface PlaceListPage {
  readonly places: readonly Place[];
  readonly total: number;
  readonly limit: number;
  readonly offset: number;
}

export interface MapBounds {
  readonly minLat: number;
  readonly maxLat: number;
  readonly minLng: number;
  readonly maxLng: number;
}

export interface GeoPoint {
  readonly latitude: number;
  readonly longitude: number;
}

/** Centro por defecto: Oviedo, Asturias (mismo fallback que la app móvil). */
export const DEFAULT_MAP_CENTER: GeoPoint = { latitude: 43.3619, longitude: -5.8494 };
