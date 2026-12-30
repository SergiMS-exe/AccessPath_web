/**
 * Modelo de accesibilidad — espejo de
 * `data/accessibility/Accessibility.kt` de AccessPath Mobile.
 *
 * La accesibilidad NUNCA se colapsa a una media ni a un número global: cada
 * dimensión mantiene su semáforo de 4 estados y el estado global es el peor
 * resultado con datos.
 */

export type AccessibilityState = 'green' | 'yellow' | 'red' | 'no_data';

export interface AccessibilityStateMeta {
  readonly label: string;
  /** Clases estáticas (Tailwind las descubre en el código fuente). */
  readonly textClass: string;
  readonly bgClass: string;
  readonly dotClass: string;
  /** Fondo suave de la tarjeta de la ficha y de las cabeceras de grupo. */
  readonly softBgClass: string;
  /** Color de marcador: misma paleta de marcadores en claro y oscuro. */
  readonly markerHex: string;
}

export const ACCESSIBILITY_STATES: readonly AccessibilityState[] = [
  'green',
  'yellow',
  'red',
  'no_data',
] as const;

export const ACCESSIBILITY_STATE_META: Record<AccessibilityState, AccessibilityStateMeta> = {
  green: {
    label: 'Accesible',
    textClass: 'text-access-green',
    bgClass: 'bg-access-green-bg',
    dotClass: 'bg-marker-green',
    softBgClass: 'bg-state-green-bg',
    markerHex: '#34a853',
  },
  yellow: {
    label: 'Con salvedades',
    textClass: 'text-access-yellow',
    bgClass: 'bg-access-yellow-bg',
    dotClass: 'bg-marker-yellow',
    softBgClass: 'bg-state-yellow-bg',
    markerHex: '#fbbc04',
  },
  red: {
    label: 'No accesible',
    textClass: 'text-access-red',
    bgClass: 'bg-access-red-bg',
    dotClass: 'bg-marker-red',
    softBgClass: 'bg-state-red-bg',
    markerHex: '#ea4335',
  },
  no_data: {
    label: 'Sin datos',
    textClass: 'text-access-grey',
    bgClass: 'bg-access-grey-bg',
    dotClass: 'bg-marker-grey',
    softBgClass: 'bg-state-grey-bg',
    markerHex: '#757575',
  },
};

export function accessibilityStateFromApi(value: string | null | undefined): AccessibilityState {
  switch ((value ?? '').toLowerCase()) {
    case 'green':
      return 'green';
    case 'yellow':
      return 'yellow';
    case 'red':
      return 'red';
    default:
      return 'no_data';
  }
}

/** Eje de confianza, separado del estado. Informativo, nunca altera el color. */
export interface Confidence {
  readonly level: string;
  readonly nDefined: number;
  readonly nUnsure: number;
  readonly photoRatio: number;
  readonly lastContributionAt: string | null;
}

export interface CriterionAnswer {
  readonly label: string;
  readonly shortLabel: string;
}

export interface CriterionScore {
  readonly criterionId: number;
  readonly key: string;
  readonly prompt: string;
  /** Texto corto del criterio; vacío en servidores antiguos. */
  readonly shortLabel: string;
  /** Respuesta más votada; null si no hay datos. */
  readonly answer: CriterionAnswer | null;
  /** Criterio del que depende (p. ej. barras de apoyo → aseo adaptado). */
  readonly dependsOnCriterionId: number | null;
  readonly isBlocking: boolean;
  readonly profileTags: readonly string[];
  readonly state: AccessibilityState;
  readonly conflict: boolean;
  readonly nYes: number;
  readonly nNo: number;
  readonly nUnsure: number;
  readonly qualityP50: number | null;
  /** Recuentos por resultado (respuestas definidas). */
  readonly nFavorable: number;
  readonly nParcial: number;
  readonly nDesfavorable: number;
  readonly confidence: Confidence;
}

export interface DimensionScore {
  readonly dimensionId: number;
  readonly key: string;
  readonly name: string;
  readonly state: AccessibilityState;
  readonly conflict: boolean;
  readonly criteria: readonly CriterionScore[];
  /** Contribuciones que sustentan el estado (da veracidad al semáforo). */
  readonly nContributions: number;
}

export interface PlaceAccessibility {
  readonly dimensions: readonly DimensionScore[];
  readonly overallState: AccessibilityState;
}

export type PhotoLabel = 'entrada' | 'aseo' | 'rampa' | 'ascensor' | 'interior' | 'otra';

export const PHOTO_LABELS: readonly { readonly value: PhotoLabel; readonly text: string }[] = [
  { value: 'entrada', text: 'Entrada' },
  { value: 'aseo', text: 'Aseo' },
  { value: 'rampa', text: 'Rampa' },
  { value: 'ascensor', text: 'Ascensor' },
  { value: 'interior', text: 'Interior' },
  { value: 'otra', text: 'Otra' },
];

export interface SubmissionPhoto {
  readonly id: number;
  readonly url: string;
  /** Miniatura; las fotos antiguas no la tienen (usar `url`). */
  readonly thumbUrl: string | null;
  readonly contributionId: number | null;
  /** Etiqueta (entrada, aseo, rampa, ascensor, interior, otra). */
  readonly suggestedSlot: string | null;
  readonly description: string | null;
  readonly createdAt: string | null;
}

/** Foto enriquecida para la galería y el visor (autor, fecha y etiqueta). */
export interface GalleryPhoto {
  /** Clave estable para listas y animaciones. */
  readonly id: string;
  readonly url: string;
  readonly thumbUrl: string | null;
  readonly description: string | null;
  readonly label: string | null;
  readonly authorName: string | null;
  readonly createdAt: string | null;
  readonly contributionId: number | null;
}

export interface MyAnswer {
  readonly contributionId: number;
  readonly criterionId: number;
  readonly criterionKey: string;
  readonly answerOptionId: number;
  readonly label: string;
  readonly outcome: AnswerOutcome;
}

/** Valoración del usuario autenticado, identificada por user_id en el servidor. */
export interface MySubmission {
  readonly id: number;
  readonly comment: string | null;
  readonly createdAt: string | null;
  readonly answers: readonly MyAnswer[];
  readonly photos: readonly SubmissionPhoto[];
}

export interface PlaceSubmission {
  readonly id: number;
  readonly userId: number | null;
  readonly authorName: string;
  readonly comment: string | null;
  readonly createdAt: string | null;
  readonly photos: readonly SubmissionPhoto[];
  /** Resumen de respuestas públicas si el servidor las incluye. */
  readonly answers?: readonly MyAnswer[];
  /** La valoración es del usuario autenticado (el servidor no publica su id). */
  readonly isMine?: boolean;
}

export interface PlaceDetail {
  readonly id: number;
  readonly name: string;
  readonly address: string;
  readonly latitude: number;
  readonly longitude: number;
  readonly description: string | null;
  readonly accessibility: PlaceAccessibility;
  /** Valoraciones cargadas, de la más reciente a la más antigua. */
  readonly submissions: readonly PlaceSubmission[];
  /** Valoraciones que tiene el lugar, cargadas o no. */
  readonly submissionsTotal: number;
  readonly hasMySubmission: boolean;
  readonly mySubmission: MySubmission | null;
}

export interface Criterion {
  readonly id: number;
  readonly dimensionId: number;
  readonly key: string;
  readonly prompt: string;
  readonly isBlocking: boolean;
  readonly isStarter: boolean;
}

export type AnswerOutcome = 'favorable' | 'parcial' | 'desfavorable' | 'sin_dato';

export interface AnswerOption {
  readonly id: number;
  readonly criterionId: number;
  readonly label: string;
  readonly existsValue: boolean | null;
  readonly qualityValue: number | null;
  readonly isUnsure: boolean;
  /** Resultado de la respuesta; no depende de si `existsValue` es true o false. */
  readonly outcome: AnswerOutcome;
}

export interface NextQuestion {
  readonly criterion: Criterion | null;
  readonly options: readonly AnswerOption[];
}

export interface ContributionResult {
  readonly contributionId: number | null;
  readonly criterion: CriterionScore;
  readonly dimension: DimensionScore;
}

/** Necesidades funcionales opt-in. Casan con `criterion.profile_tags`. */
export interface FunctionalNeed {
  readonly key: string;
  readonly label: string;
  readonly description: string;
}

export const FUNCTIONAL_NEEDS: readonly FunctionalNeed[] = [
  {
    key: 'silla',
    label: 'Uso silla de ruedas',
    description: 'Rampas, ascensores, puertas anchas y baños adaptados.',
  },
  {
    key: 'movilidad_reducida',
    label: 'Movilidad reducida',
    description: 'Distancias cortas, descansos y accesos sin escalones.',
  },
  {
    key: 'baja_vision',
    label: 'Baja visión',
    description: 'Contraste, señalización grande y buena iluminación.',
  },
  {
    key: 'ceguera',
    label: 'Ceguera',
    description: 'Braille, guías táctiles y audio-descripción.',
  },
  {
    key: 'auditiva',
    label: 'Discapacidad auditiva',
    description: 'Bucles de inducción, subtítulos y lenguaje de signos.',
  },
  {
    key: 'cognitiva',
    label: 'Necesidades cognitivas',
    description: 'Lectura fácil, pictogramas y espacios tranquilos.',
  },
  {
    key: 'sensorial',
    label: 'Sensibilidad sensorial',
    description: 'Ruido, luces intensas y aglomeraciones.',
  },
];

export interface UserProfile {
  readonly needs: readonly string[];
  readonly hasConsent: boolean;
  readonly consentAt: string | null;
}

export const EMPTY_PROFILE: UserProfile = { needs: [], hasConsent: false, consentAt: null };
