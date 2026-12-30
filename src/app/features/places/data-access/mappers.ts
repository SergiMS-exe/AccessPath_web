import {
  accessibilityStateFromApi,
  type Criterion,
  type CriterionScore,
  type DimensionScore,
  type NextQuestion,
  type PlaceDetail,
  type MyAnswer,
  type MySubmission,
  type PlaceSubmission,
  type SubmissionPhoto,
  type UserProfile,
  type AnswerOption,
  type AnswerOutcome,
} from '../domain/accessibility.models';
import { placeCategoryFromApi, type Place, type PlaceListPage } from '../domain/place.model';
import type {
  AnswerOptionDto,
  AutocompleteItemDto,
  CriterionDto,
  CriterionScoreDto,
  MyAnswerDto,
  MySubmissionDto,
  PhotoDto,
  DimensionScoreDto,
  NextQuestionDto,
  PlaceDetailDto,
  PlaceDto,
  PlaceListResultDto,
  PlaceMapItemDto,
  ProfileDto,
  SavedPlaceDto,
  SubmissionDto,
} from './api.types';

/** Anti-corruption layer: DTO de API → modelo de dominio. */

export function mapPlacePins(dto: readonly PlaceMapItemDto[] | null | undefined): Place[] {
  return (dto ?? []).map(mapPlacePin);
}

export function mapPlacePin(dto: PlaceMapItemDto): Place {
  const dimensions = (dto.dimensions ?? []).map(mapDimension);
  return {
    id: String(dto.id),
    name: dto.name,
    address: dto.address ?? '',
    latitude: dto.latitude,
    longitude: dto.longitude,
    category: placeCategoryFromApi(dto.category),
    imageUrl: null,
    description: dto.description ?? null,
    overallState: accessibilityStateFromApi(dto.overall_state),
    dimensions,
  };
}

export function mapPlaceFromDto(dto: PlaceDto): Place {
  return {
    id: String(dto.id),
    name: dto.name,
    address: dto.address ?? '',
    latitude: dto.latitude,
    longitude: dto.longitude,
    category: placeCategoryFromApi(dto.category),
    imageUrl: null,
    description: dto.description ?? null,
    overallState: accessibilityStateFromApi(dto.overall_state),
    dimensions: (dto.dimensions ?? []).map(mapDimension),
  };
}

export function mapCreatedPlace(dto: PlaceDto): Place {
  return mapPlaceFromDto(dto);
}

export function mapSavedPlace(dto: SavedPlaceDto): Place {
  return {
    id: String(dto.id),
    name: dto.name,
    address: dto.address ?? '',
    latitude: dto.latitude,
    longitude: dto.longitude,
    category: placeCategoryFromApi(dto.category),
    imageUrl: null,
    description: dto.description ?? null,
    overallState: accessibilityStateFromApi(dto.overall_state),
    dimensions: (dto.dimensions ?? []).map(mapDimension),
  };
}

/** Lista paginada del buscador (GET /places). */
export function mapPlaceList(dto: PlaceListResultDto | null | undefined): PlaceListPage {
  const places = (dto?.places ?? []).map(mapPlaceFromDto);
  return {
    places,
    total: dto?.total ?? places.length,
    limit: dto?.limit ?? places.length,
    offset: dto?.offset ?? 0,
  };
}

export function mapDimension(dto: DimensionScoreDto): DimensionScore {
  const criteria = (dto.criteria ?? []).map(mapCriterionScore);
  return {
    dimensionId: dto.dimension_id,
    key: dto.key,
    name: dto.name,
    state: accessibilityStateFromApi(dto.state),
    conflict: dto.conflict ?? false,
    criteria,
    nContributions:
      dto.n_contributions && dto.n_contributions > 0
        ? dto.n_contributions
        : criteria.reduce((total, c) => total + c.confidence.nDefined + c.confidence.nUnsure, 0),
  };
}

export function mapCriterionScore(dto: CriterionScoreDto): CriterionScore {
  return {
    criterionId: dto.criterion_id,
    key: dto.key,
    prompt: dto.prompt,
    shortLabel: dto.short_label ?? '',
    answer: dto.answer
      ? {
          label: dto.answer.label ?? '',
          shortLabel: dto.answer.short_label ?? '',
        }
      : null,
    dependsOnCriterionId: dto.depends_on_criterion_id ?? null,
    isBlocking: dto.is_blocking ?? false,
    profileTags: dto.profile_tags ?? [],
    state: accessibilityStateFromApi(dto.state),
    conflict: dto.conflict ?? false,
    nYes: dto.n_yes ?? 0,
    nNo: dto.n_no ?? 0,
    nUnsure: dto.n_unsure ?? 0,
    qualityP50: dto.quality_p50 ?? null,
    nFavorable: dto.n_favorable ?? 0,
    nParcial: dto.n_parcial ?? 0,
    nDesfavorable: dto.n_desfavorable ?? 0,
    confidence: {
      level: dto.confidence?.level ?? 'none',
      nDefined: dto.confidence?.n_defined ?? 0,
      nUnsure: dto.confidence?.n_unsure ?? 0,
      photoRatio: dto.confidence?.photo_ratio ?? 0,
      lastContributionAt: dto.confidence?.last_contribution_at ?? null,
    },
  };
}

export function mapPlaceDetail(dto: PlaceDetailDto): PlaceDetail {
  return {
    id: dto.id,
    name: dto.name,
    address: dto.address ?? '',
    latitude: dto.latitude,
    longitude: dto.longitude,
    description: dto.description ?? null,
    accessibility: {
      dimensions: (dto.accessibility?.dimensions ?? []).map(mapDimension),
      overallState: accessibilityStateFromApi(dto.accessibility?.overall_state),
    },
    submissions: (dto.submissions ?? []).map(mapSubmission),
    submissionsTotal: dto.submissions_total ?? dto.submissions?.length ?? 0,
    hasMySubmission: dto.has_my_submission ?? false,
    mySubmission: dto.my_submission ? mapMySubmission(dto.my_submission) : null,
  };
}

function mapPhoto(photo: PhotoDto): SubmissionPhoto {
  return {
    id: photo.id,
    url: photo.url,
    thumbUrl: photo.thumb_url ?? null,
    contributionId: photo.contribution_id ?? null,
    suggestedSlot: photo.suggested_slot ?? null,
    description: photo.description ?? null,
    createdAt: photo.created_at ?? null,
  };
}

function mapAnswer(answer: MyAnswerDto): MyAnswer {
  return {
    contributionId: answer.contribution_id,
    criterionId: answer.criterion_id,
    criterionKey: answer.criterion_key,
    answerOptionId: answer.answer_option_id,
    label: answer.label,
    outcome:
      answer.outcome === 'favorable' ||
      answer.outcome === 'parcial' ||
      answer.outcome === 'desfavorable'
        ? answer.outcome
        : ('sin_dato' as const),
  };
}

export function mapMySubmission(dto: MySubmissionDto): MySubmission {
  return {
    id: dto.id,
    comment: dto.comment ?? null,
    createdAt: dto.created_at ?? null,
    answers: (dto.answers ?? []).map(mapAnswer),
    photos: (dto.photos ?? []).map(mapPhoto),
  };
}

export function mapSubmission(dto: SubmissionDto): PlaceSubmission {
  return {
    id: dto.id,
    userId: dto.user_id ?? null,
    authorName: dto.username || 'Anónimo',
    comment: dto.comment ?? null,
    isMine: dto.is_mine ?? false,
    createdAt: dto.created_at ?? null,
    photos: (dto.photos ?? []).map(mapPhoto),
    answers: (dto.answers ?? []).map(mapAnswer),
  };
}

export function mapCriterion(dto: CriterionDto): Criterion {
  return {
    id: dto.id,
    dimensionId: dto.dimension_id ?? 0,
    key: dto.key,
    prompt: dto.prompt,
    isBlocking: dto.is_blocking ?? false,
    isStarter: dto.is_starter ?? false,
  };
}

export function mapAnswerOption(dto: AnswerOptionDto): AnswerOption {
  return {
    id: dto.id,
    criterionId: dto.criterion_id ?? 0,
    label: dto.label,
    existsValue: dto.exists_value ?? null,
    qualityValue: dto.quality_value ?? null,
    isUnsure: dto.is_unsure ?? false,
    outcome: outcomeFromApi(dto.outcome, dto),
  };
}

export function mapNextQuestion(dto: NextQuestionDto | null | undefined): NextQuestion {
  return {
    criterion: dto?.criterion ? mapCriterion(dto.criterion) : null,
    options: (dto?.options ?? []).map(mapAnswerOption),
  };
}

export function mapProfile(dto: ProfileDto | null | undefined): UserProfile {
  return {
    needs: dto?.needs ?? [],
    hasConsent: dto?.has_consent ?? false,
    consentAt: dto?.consent_at ?? null,
  };
}

export function mapAutocompleteItem(dto: AutocompleteItemDto): AutocompleteItemDto {
  return dto;
}

/**
 * Resultado de una opción. Los servidores antiguos no lo envían: se deduce con la
 * regla general (la excepción de «desnivel» solo la conoce el servidor nuevo).
 */
export function outcomeFromApi(raw: string | undefined, dto: AnswerOptionDto): AnswerOutcome {
  if (raw === 'favorable' || raw === 'parcial' || raw === 'desfavorable' || raw === 'sin_dato') {
    return raw;
  }
  if (dto.is_unsure || dto.exists_value == null) {
    return 'sin_dato';
  }
  if (dto.exists_value === false) {
    return 'desfavorable';
  }
  const q = dto.quality_value;
  if (q == null || q >= 4) {
    return 'favorable';
  }
  return q >= 2 ? 'parcial' : 'desfavorable';
}
