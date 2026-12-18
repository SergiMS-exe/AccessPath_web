import {
  accessibilityStateFromApi,
  type Criterion,
  type CriterionScore,
  type DimensionScore,
  type NextQuestion,
  type PlaceDetail,
  type PlaceSubmission,
  type UserProfile,
  type AnswerOption,
} from '../domain/accessibility.models';
import { placeCategoryFromApi, type Place } from '../domain/place.model';
import type {
  AnswerOptionDto,
  AutocompleteItemDto,
  CriterionDto,
  CriterionScoreDto,
  DimensionScoreDto,
  NextQuestionDto,
  PlaceDetailDto,
  PlaceDto,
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
    category: placeCategoryFromApi(null),
    imageUrl: null,
    description: dto.description ?? null,
    overallState: accessibilityStateFromApi(dto.overall_state),
    dimensions,
  };
}

export function mapCreatedPlace(dto: PlaceDto): Place {
  return {
    id: String(dto.id),
    name: dto.name,
    address: dto.address ?? '',
    latitude: dto.latitude,
    longitude: dto.longitude,
    category: placeCategoryFromApi(null),
    imageUrl: null,
    description: dto.description ?? null,
    overallState: 'no_data',
    dimensions: [],
  };
}

export function mapSavedPlace(dto: SavedPlaceDto): Place {
  return {
    id: String(dto.id),
    name: dto.name,
    address: dto.address ?? '',
    latitude: dto.latitude,
    longitude: dto.longitude,
    category: placeCategoryFromApi(null),
    imageUrl: null,
    description: dto.description ?? null,
    overallState: 'no_data',
    dimensions: [],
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
    isBlocking: dto.is_blocking ?? false,
    profileTags: dto.profile_tags ?? [],
    state: accessibilityStateFromApi(dto.state),
    conflict: dto.conflict ?? false,
    nYes: dto.n_yes ?? 0,
    nNo: dto.n_no ?? 0,
    nUnsure: dto.n_unsure ?? 0,
    qualityP50: dto.quality_p50 ?? null,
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
    hasMySubmission: dto.has_my_submission ?? false,
  };
}

export function mapSubmission(dto: SubmissionDto): PlaceSubmission {
  return {
    id: dto.id,
    authorName: dto.username || 'Anónimo',
    comment: dto.comment ?? null,
    createdAt: dto.created_at ?? null,
    photos: (dto.photos ?? []).map((photo) => ({
      id: photo.id,
      url: photo.url,
      contributionId: photo.contribution_id ?? null,
      suggestedSlot: photo.suggested_slot ?? null,
    })),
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
