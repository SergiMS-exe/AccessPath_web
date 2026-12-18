/**
 * API pública de la feature `places`: dominio de lugares/accesibilidad,
 * componentes compartidos entre features y acceso a datos del lugar.
 * Desde fuera de la feature se importa SOLO desde aquí.
 */

export * from './domain/place.model';
export * from './domain/accessibility.models';

export { AccessibilityChip } from './components/accessibility-chip';
export { CategoryChip, AccessibilityLegend } from './components/category-chip';
export { PhotoPlaceholder } from './components/photo-placeholder';
export { PhotoGallery } from './components/photo-gallery';
export { PhotoLightbox } from './components/photo-lightbox';
export { SubmissionCard } from './components/submission-card';
export { AccessibilityDetailModal } from './components/accessibility-detail-modal';
export { CommentStep } from './components/comment-step';
export { CommentDetail } from './components/comment-detail';
export { PhotoDetail } from './components/photo-detail';

export { PlacesHttp, type CatalogSuggestion } from './data-access/places.http';
export { SavedHttp, type Collection } from './data-access/saved.http';
export { ProfileHttp, ContributionsHttp } from './data-access/contribute.http';
export { PlaceDetailStore } from './data-access/place-detail.store';
export { ContributeStore } from './data-access/contribute.store';
export {
  DEMO_PLACES,
  demoPlacesInBounds,
  demoPlaceDetail,
  demoDetailById,
  findDemoPlace,
} from './data-access/demo-places';
