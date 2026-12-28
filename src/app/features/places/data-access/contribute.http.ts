import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { firstValueFrom } from 'rxjs';

import { LEGAL_VERSION } from '../../../core/legal/legal-version';
import { APP_CONFIG } from '../../../core/config/app-config';
import { apiErrorFrom } from '../../../core/http/api-error';
import type {
  ApiResponse,
  ContributionResultDto,
  NextQuestionDto,
  ProfileDto,
  SubmissionDto,
} from './api.types';
import { mapCriterionScore, mapDimension, mapNextQuestion, mapProfile } from './mappers';
import type {
  AnswerOption,
  ContributionResult,
  NextQuestion,
  Criterion,
  UserProfile,
} from '../domain/accessibility.models';

@Injectable({ providedIn: 'root' })
export class ContributionsHttp {
  private readonly config = inject(APP_CONFIG);
  private readonly http = inject(HttpClient);

  async nextQuestion(placeId: string | number): Promise<NextQuestion> {
    try {
      const response = await firstValueFrom(
        this.http.get<ApiResponse<NextQuestionDto>>(
          `${this.config.apiBaseUrl}/places/${placeId}/next-question`,
        ),
      );
      return mapNextQuestion(response.data);
    } catch (error) {
      throw apiErrorFrom(error, 'No se pudo cargar la pregunta. Comprueba tu conexión.');
    }
  }

  async save(
    placeId: string | number,
    criterion: Criterion,
    option: AnswerOption,
  ): Promise<ContributionResult> {
    try {
      const response = await firstValueFrom(
        this.http.post<ApiResponse<ContributionResultDto>>(
          `${this.config.apiBaseUrl}/contributions`,
          {
            place_id: Number(placeId),
            criterion_id: criterion.id,
            answer_option_id: option.id,
          },
        ),
      );
      if (!response.data) {
        throw new Error(response.error ?? 'No se pudo guardar la respuesta.');
      }
      return {
        contributionId: response.data.contribution_id ?? null,
        criterion: mapCriterionScore(response.data.criterion),
        dimension: mapDimension(response.data.dimension),
      };
    } catch (error) {
      throw apiErrorFrom(error, 'No se pudo guardar la respuesta.');
    }
  }

  async delete(contributionId: number): Promise<void> {
    try {
      await firstValueFrom(
        this.http.delete(`${this.config.apiBaseUrl}/contributions/${contributionId}`),
      );
    } catch (error) {
      throw apiErrorFrom(error, 'No se pudo deshacer.');
    }
  }

  async saveComment(placeId: string | number, comment: string): Promise<void> {
    try {
      await firstValueFrom(
        this.http.put<ApiResponse<SubmissionDto>>(`${this.config.apiBaseUrl}/submissions`, {
          place_id: Number(placeId),
          comment,
        }),
      );
    } catch (error) {
      throw apiErrorFrom(error, 'No se pudo guardar el comentario.');
    }
  }

  async savePhoto(placeId: string | number, base64: string): Promise<void> {
    try {
      await firstValueFrom(
        this.http.put<ApiResponse<SubmissionDto>>(`${this.config.apiBaseUrl}/submissions`, {
          place_id: Number(placeId),
          photos: [{ data: base64 }],
        }),
      );
    } catch (error) {
      throw apiErrorFrom(error, 'No se pudo guardar la foto.');
    }
  }
}

@Injectable({ providedIn: 'root' })
export class ProfileHttp {
  private readonly config = inject(APP_CONFIG);
  private readonly http = inject(HttpClient);

  async get(): Promise<UserProfile> {
    try {
      const response = await firstValueFrom(
        this.http.get<ApiResponse<ProfileDto>>(`${this.config.apiBaseUrl}/me/profile`),
      );
      return mapProfile(response.data);
    } catch (error) {
      throw apiErrorFrom(error, 'No se pudo cargar el perfil.');
    }
  }

  async set(needs: readonly string[]): Promise<UserProfile> {
    try {
      const response = await firstValueFrom(
        this.http.put<ApiResponse<ProfileDto>>(`${this.config.apiBaseUrl}/me/profile`, {
          needs,
          consent: true,
          consent_version: LEGAL_VERSION,
        }),
      );
      return mapProfile(response.data);
    } catch (error) {
      throw apiErrorFrom(error, 'No se pudo guardar.');
    }
  }

  async delete(): Promise<void> {
    try {
      await firstValueFrom(this.http.delete(`${this.config.apiBaseUrl}/me/profile`));
    } catch (error) {
      throw apiErrorFrom(error, 'No se pudo borrar.');
    }
  }
}
