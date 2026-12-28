import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { firstValueFrom } from 'rxjs';

import { APP_CONFIG } from '../../../core/config/app-config';
import { apiErrorFrom } from '../../../core/http/api-error';

export type ReportTarget = 'comment' | 'photo' | 'place';
export type ReportReason = 'inapropiado' | 'datos_personales' | 'falso' | 'spam' | 'otro';

export const REPORT_REASONS: readonly { readonly value: ReportReason; readonly label: string }[] = [
  { value: 'inapropiado', label: 'Contenido inapropiado u ofensivo' },
  { value: 'datos_personales', label: 'Muestra datos personales (caras, matrículas…)' },
  { value: 'falso', label: 'Información falsa' },
  { value: 'spam', label: 'Publicidad o spam' },
  { value: 'otro', label: 'Otro motivo' },
];

/** Denuncias y bloqueos (requieren sesión). */
@Injectable({ providedIn: 'root' })
export class ModerationHttp {
  private readonly http = inject(HttpClient);
  private readonly config = inject(APP_CONFIG);

  async report(
    targetType: ReportTarget,
    targetId: number,
    reason: ReportReason,
    details: string,
  ): Promise<void> {
    try {
      await firstValueFrom(
        this.http.post(`${this.config.apiBaseUrl}/reports`, {
          target_type: targetType,
          target_id: targetId,
          reason,
          details: details.trim(),
        }),
      );
    } catch (error) {
      throw apiErrorFrom(error, 'No se pudo enviar la denuncia.');
    }
  }

  /** Bloquea al autor de una valoración (el servidor resuelve quién es). */
  async blockAuthorOf(submissionId: number): Promise<void> {
    try {
      await firstValueFrom(
        this.http.post(`${this.config.apiBaseUrl}/me/blocks`, { submission_id: submissionId }),
      );
    } catch (error) {
      throw apiErrorFrom(error, 'No se pudo bloquear al usuario.');
    }
  }
}
