/**
 * API pública de la feature `places`: dominio de lugares/accesibilidad,
 * componentes compartidos entre features y acceso a datos del lugar.
 * Desde fuera de la feature se importa SOLO desde aquí.
 */

export * from './domain/place.model';
export * from './domain/accessibility.models';
export * from './domain/place-filters';
export * from './domain/fit.models';
export * from './domain/photo-labels';
export * from './domain/answer-summary';
export * from './domain/accessibility-summary';

export { AccessibilityCard } from './components/accessibility-card';
export { AccessibilityChip } from './components/accessibility-chip';
export { FitBadge } from './components/fit-badge';
export { PlacePin, placePinSvg } from './components/place-pin';
export { PhotoPlaceholder } from './components/photo-placeholder';
export { PhotoGallery } from './components/photo-gallery';
export { PhotoLightbox } from './components/photo-lightbox';
export { SubmissionCard } from './components/submission-card';
export { AccessibilityDetailModal } from './components/accessibility-detail-modal';

export { PlacesHttp, type CatalogSuggestion } from './data-access/places.http';
export { matchesDemoFilters } from './data-access/demo-filters';
export { FitHttp } from './data-access/fit.http';
export { FitStore } from './data-access/fit.store';
export { SavedHttp, type Collection } from './data-access/saved.http';
export { ProfileHttp, ContributionsHttp } from './data-access/contribute.http';
export { PlaceDetailStore } from './data-access/place-detail.store';
export { ContributeStore } from './data-access/contribute.store';
export {
  DEMO_PLACES,
  demoCriteriaCatalog,
  demoPlacesInBounds,
  demoPlaceDetail,
  demoDetailById,
  findDemoPlace,
} from './data-access/demo-places';
