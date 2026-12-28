import {
  PHOTO_LABELS,
  type CriterionScore,
  type GalleryPhoto,
  type MyAnswer,
  type PhotoLabel,
} from './accessibility.models';

/**
 * Etiquetas antiguas o de ejemplo que aún pueden llegar en `suggested_slot`.
 * Los valores vigentes son los de `PHOTO_LABELS` (entrada, aseo, rampa,
 * ascensor, interior, otra).
 */
const LEGACY_LABELS: Record<string, PhotoLabel> = {
  entrance: 'entrada',
  toilet: 'aseo',
  bathroom: 'aseo',
  ramp: 'rampa',
  elevator: 'ascensor',
  lift: 'ascensor',
  indoor: 'interior',
  inside: 'interior',
  other: 'otra',
  bar: 'otra',
};

const LABEL_TEXT: Record<PhotoLabel, string> = {
  entrada: 'Entrada',
  aseo: 'Aseo',
  rampa: 'Rampa',
  ascensor: 'Ascensor',
  interior: 'Interior',
  otra: 'Otra',
};

const LABEL_FROM_TEXT: Record<PhotoLabel, string> = {
  entrada: 'de la entrada',
  aseo: 'del aseo',
  rampa: 'de la rampa',
  ascensor: 'del ascensor',
  interior: 'del interior',
  otra: 'del lugar',
};

/**
 * Mismo vínculo que aplica el backend (migración 000021): una foto con
 * etiqueta ilustra un criterio concreto de la ficha.
 */
export const PHOTO_LABEL_CRITERION: Partial<Record<PhotoLabel, string>> = {
  entrada: 'acceso.entrada',
  rampa: 'acceso.entrada',
  aseo: 'aseos.existe',
  ascensor: 'movilidad_interior.ascensor',
  interior: 'movilidad_interior.circulacion',
};

export function normalizePhotoLabel(label: string | null | undefined): PhotoLabel | null {
  if (!label) {
    return null;
  }
  const normalized = label.trim().toLowerCase();
  if ((PHOTO_LABELS as readonly { value: string }[]).some((l) => l.value === normalized)) {
    return normalized as PhotoLabel;
  }
  return LEGACY_LABELS[normalized] ?? null;
}

/** Texto visible de la etiqueta; `null` si no hay etiqueta reconocible. */
export function photoLabelText(label: string | null | undefined): string | null {
  const normalized = normalizePhotoLabel(label);
  if (normalized) {
    return LABEL_TEXT[normalized];
  }
  const raw = label?.trim();
  return raw ? raw : null;
}

/** Clave de criterio que ilustra una foto según su etiqueta. */
export function photoCriterionKey(label: string | null | undefined): string | null {
  const normalized = normalizePhotoLabel(label);
  return normalized ? (PHOTO_LABEL_CRITERION[normalized] ?? null) : null;
}

/** Texto alternativo: descripción del autor o uno genérico con etiqueta y autor. */
export function photoAltText(
  photo: Pick<GalleryPhoto, 'description' | 'label' | 'authorName'>,
  fallbackAuthor?: string | null,
): string {
  const description = photo.description?.trim();
  if (description) {
    return description;
  }
  const normalized = normalizePhotoLabel(photo.label);
  const what = normalized ? LABEL_FROM_TEXT[normalized] : 'del lugar';
  const author = photo.authorName?.trim() || fallbackAuthor?.trim();
  return author ? `Foto ${what}, de ${author}` : `Foto ${what}`;
}

/**
 * Fotos que ilustran un criterio. Se apoya en dos fuentes disponibles:
 * - el vínculo explícito `contribution_id` de la foto con una respuesta propia;
 * - la etiqueta de la foto (mismo mapeo que usa el servidor).
 */
export function photosForCriterion(
  criterion: Pick<CriterionScore, 'criterionId' | 'key'>,
  photos: readonly GalleryPhoto[],
  myAnswers: readonly MyAnswer[] = [],
): readonly GalleryPhoto[] {
  const ownContributions = new Set(
    myAnswers
      .filter((answer) => answer.criterionId === criterion.criterionId)
      .map((answer) => answer.contributionId),
  );
  return photos.filter((photo) => {
    if (photo.contributionId !== null && ownContributions.has(photo.contributionId)) {
      return true;
    }
    return photoCriterionKey(photo.label) === criterion.key;
  });
}
