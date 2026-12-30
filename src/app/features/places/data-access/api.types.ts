/**
 * DTOs del backend Go de AccessPath. Reflejan `data/api/*.kt` de la app móvil
 * (snake_case en el wire, camelCase en el dominio).
 *
 * La UI nunca consume estos tipos: se mapean en `data-access/mappers.ts`.
 */

export interface ApiResponse<T> {
  readonly data?: T | null;
  readonly error?: string | null;
}

export interface PlaceMapItemDto {
  readonly id: number;
  readonly name: string;
  readonly address?: string | null;
  readonly latitude: number;
  readonly longitude: number;
  readonly description?: string | null;
  readonly category?: string | null;
  readonly dimensions?: readonly DimensionScoreDto[];
  readonly overall_state?: string | null;
}

export interface ConfidenceDto {
  readonly level?: string;
  readonly n_defined?: number;
  readonly n_unsure?: number;
  readonly photo_ratio?: number;
  readonly last_contribution_at?: string | null;
}

export interface CriterionAnswerDto {
  readonly label?: string;
  readonly short_label?: string;
}

export interface CriterionScoreDto {
  readonly criterion_id: number;
  readonly key: string;
  readonly prompt: string;
  readonly short_label?: string | null;
  readonly depends_on_criterion_id?: number | null;
  readonly answer?: CriterionAnswerDto | null;
  readonly is_blocking?: boolean;
  readonly profile_tags?: readonly string[];
  readonly state?: string | null;
  readonly conflict?: boolean;
  readonly n_yes?: number;
  readonly n_no?: number;
  readonly n_unsure?: number;
  readonly quality_p50?: number | null;
  readonly n_favorable?: number;
  readonly n_parcial?: number;
  readonly n_desfavorable?: number;
  readonly confidence?: ConfidenceDto;
}

export interface DimensionScoreDto {
  readonly dimension_id: number;
  readonly key: string;
  readonly name: string;
  readonly state?: string | null;
  readonly conflict?: boolean;
  readonly criteria?: readonly CriterionScoreDto[];
  readonly n_contributions?: number;
}

export interface PlaceAccessibilityDto {
  readonly dimensions?: readonly DimensionScoreDto[];
  readonly overall_state?: string | null;
}

export interface PhotoDto {
  readonly id: number;
  readonly url: string;
  readonly contribution_id?: number | null;
  readonly suggested_slot?: string | null;
  readonly thumb_url?: string | null;
  readonly description?: string | null;
  readonly created_at?: string | null;
}

export interface MyAnswerDto {
  readonly contribution_id: number;
  readonly criterion_id: number;
  readonly criterion_key: string;
  readonly answer_option_id: number;
  readonly label: string;
  readonly outcome?: string;
}

export interface MySubmissionDto extends SubmissionDto {
  readonly answers?: readonly MyAnswerDto[];
}

export interface SubmissionDto {
  readonly id: number;
  readonly user_id?: number;
  readonly comment?: string | null;
  readonly username?: string | null;
  readonly is_mine?: boolean;
  readonly created_at?: string | null;
  readonly photos?: readonly PhotoDto[];
  /** Resumen de respuestas del autor, si el servidor lo expone. */
  readonly answers?: readonly MyAnswerDto[];
}

export interface PlaceDetailDto {
  readonly id: number;
  readonly name: string;
  readonly address?: string | null;
  readonly latitude: number;
  readonly longitude: number;
  readonly description?: string | null;
  readonly accessibility?: PlaceAccessibilityDto;
  readonly submissions?: readonly SubmissionDto[];
  /** Total de valoraciones; `submissions` solo trae la primera página. */
  readonly submissions_total?: number;
  readonly has_my_submission?: boolean;
  readonly my_submission?: MySubmissionDto | null;
}

export interface AnswerOptionDto {
  readonly id: number;
  readonly criterion_id?: number;
  readonly label: string;
  readonly exists_value?: boolean | null;
  readonly quality_value?: number | null;
  readonly is_unsure?: boolean;
  /** favorable | parcial | desfavorable | sin_dato (el servidor lo define por opción). */
  readonly outcome?: string;
}

export interface CriterionDto {
  readonly id: number;
  readonly dimension_id?: number;
  readonly key: string;
  readonly prompt: string;
  readonly is_blocking?: boolean;
  readonly is_starter?: boolean;
  readonly options?: readonly AnswerOptionDto[];
}

export interface DimensionDto {
  readonly id: number;
  readonly key: string;
  readonly name: string;
  readonly description?: string | null;
  readonly sort_order?: number;
  readonly criteria?: readonly CriterionDto[];
}

export interface NextQuestionDto {
  readonly criterion?: CriterionDto | null;
  readonly options?: readonly AnswerOptionDto[];
}

export interface ContributionResultDto {
  readonly contribution_id?: number | null;
  readonly criterion: CriterionScoreDto;
  readonly dimension: DimensionScoreDto;
}

export interface AutocompleteItemDto {
  readonly place_id: string;
  readonly description: string;
  readonly main_text: string;
  readonly secondary_text: string;
  readonly source?: string;
  readonly external_id?: string;
  readonly address?: string | null;
  readonly latitude?: number | null;
  readonly longitude?: number | null;
  readonly category?: string | null;
  readonly distance_meters?: number | null;
  readonly local_place_id?: number | null;
}

export interface PlaceDto {
  readonly id: number;
  readonly code: string;
  readonly name: string;
  readonly address?: string | null;
  readonly latitude: number;
  readonly longitude: number;
  readonly description?: string | null;
  readonly category?: string | null;
  readonly source?: string;
  readonly published?: boolean;
  readonly moderation_status?: string;
  readonly created_by?: number;
  readonly created_at?: string;
  readonly updated_at?: string;
  readonly dimensions?: readonly DimensionScoreDto[];
  readonly overall_state?: string | null;
}

export interface PlaceListResultDto {
  readonly places?: readonly PlaceDto[];
  readonly total?: number;
  readonly limit?: number;
  readonly offset?: number;
}

export interface SavedPlaceDto {
  readonly id: number;
  readonly code?: string;
  readonly name: string;
  readonly address?: string | null;
  readonly latitude: number;
  readonly longitude: number;
  readonly description?: string | null;
  readonly category?: string | null;
  readonly published?: boolean;
  readonly dimensions?: readonly DimensionScoreDto[];
  readonly overall_state?: string | null;
}

export interface CollectionDto {
  readonly id: number;
  readonly code: string;
  readonly user_id: number;
  readonly name: string;
  readonly is_default: boolean;
  readonly created_at?: string;
  readonly updated_at?: string;
}

export interface ProfileDto {
  readonly needs?: readonly string[];
  readonly consent_at?: string | null;
  readonly has_consent?: boolean;
}

export interface AuthUserDto {
  readonly id: number;
  readonly code: string;
  readonly username: string;
  readonly email: string;
  readonly email_verified_at?: string | null;
  readonly alias_needs_review?: boolean;
  readonly created_at: string;
}

export interface LoginResponseDto {
  readonly token: string;
  readonly refresh_token: string;
  readonly user: AuthUserDto;
}

export interface RefreshResponseDto {
  readonly token: string;
  readonly refresh_token: string;
}
