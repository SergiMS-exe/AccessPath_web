import { inject, Injectable, signal } from '@angular/core';

import { AuthStore } from '../../../core/auth/auth.store';
import { APP_CONFIG } from '../../../core/config/app-config';
import { apiErrorMessage } from '../../../core/http/api-error';
import type {
  AnswerOption,
  ContributionResult,
  Criterion,
  NextQuestion,
} from '../domain/accessibility.models';
import { ContributionsHttp } from './contribute.http';
import { findDemoPlace } from './demo-places';

interface DemoStep {
  readonly criterion: Criterion;
  readonly options: readonly AnswerOption[];
}

const DEMO_OPTIONS: readonly AnswerOption[] = [
  {
    id: 1,
    criterionId: 0,
    label: 'Sí, sin problemas',
    existsValue: true,
    qualityValue: 4,
    isUnsure: false,
    outcome: 'favorable',
  },
  {
    id: 2,
    criterionId: 0,
    label: 'Sí, pero con dificultades',
    existsValue: true,
    qualityValue: 2,
    isUnsure: false,
    outcome: 'parcial',
  },
  {
    id: 3,
    criterionId: 0,
    label: 'No',
    existsValue: false,
    qualityValue: null,
    isUnsure: false,
    outcome: 'desfavorable',
  },
  {
    id: 4,
    criterionId: 0,
    label: 'No lo sé',
    existsValue: null,
    qualityValue: null,
    isUnsure: true,
    outcome: 'sin_dato',
  },
];

/** Bucle de contribución: una pregunta a la vez, deshacer y semáforo en vivo. */
@Injectable({ providedIn: 'root' })
export class ContributeStore {
  private readonly config = inject(APP_CONFIG);
  private readonly auth = inject(AuthStore);
  private readonly http = inject(ContributionsHttp);

  private readonly _loading = signal(true);
  private readonly _saving = signal(false);
  private readonly _question = signal<NextQuestion | null>(null);
  private readonly _lastResult = signal<ContributionResult | null>(null);
  private readonly _answeredCount = signal(0);
  private readonly _definedCount = signal(0);
  private readonly _lastUnsure = signal(false);
  private readonly _error = signal<string | null>(null);
  private readonly _commentSaved = signal(false);
  private readonly _photoSaved = signal(false);
  private readonly _demoMode = signal(false);
  private demoSteps: readonly DemoStep[] = [];
  private demoIndex = 0;

  readonly loading = this._loading.asReadonly();
  readonly saving = this._saving.asReadonly();
  readonly question = this._question.asReadonly();
  readonly lastResult = this._lastResult.asReadonly();
  readonly answeredCount = this._answeredCount.asReadonly();
  /** Respuestas con datos (no cuentan los «No lo sé»). */
  readonly definedCount = this._definedCount.asReadonly();
  readonly error = this._error.asReadonly();
  readonly commentSaved = this._commentSaved.asReadonly();
  readonly photoSaved = this._photoSaved.asReadonly();
  readonly demoMode = this._demoMode.asReadonly();

  reset(): void {
    this._loading.set(true);
    this._saving.set(false);
    this._question.set(null);
    this._lastResult.set(null);
    this._answeredCount.set(0);
    this._definedCount.set(0);
    this._lastUnsure.set(false);
    this._error.set(null);
    this._commentSaved.set(false);
    this._photoSaved.set(false);
    this._demoMode.set(false);
    this.demoIndex = 0;
  }

  clearError(): void {
    if (this._error() !== null) {
      this._error.set(null);
    }
  }

  onCommentEdited(): void {
    if (this._commentSaved()) {
      this._commentSaved.set(false);
    }
  }

  onPhotoEdited(): void {
    if (this._photoSaved()) {
      this._photoSaved.set(false);
    }
    this._error.set(null);
  }

  async load(placeId: string): Promise<void> {
    this._loading.set(true);
    this._error.set(null);

    if (this.auth.isDemo()) {
      const demo = this.buildDemoSteps(placeId); // demo elegida por la persona
      if (demo.length > 0) {
        this.demoSteps = demo;
        this.demoIndex = 0;
        this._demoMode.set(true);
        this._question.set(this.demoQuestion());
        this._loading.set(false);
        return;
      }
    }

    try {
      const question = await this.http.nextQuestion(placeId);
      this._question.set(question);
      this._demoMode.set(false);
    } catch (error) {
      const demo = this.config.demoFallback ? this.buildDemoSteps(placeId) : [];
      if (demo.length > 0) {
        this.demoSteps = demo;
        this.demoIndex = 0;
        this._demoMode.set(true);
        this._question.set(this.demoQuestion());
        this._error.set(null);
      } else {
        this._error.set(
          apiErrorMessage(error, 'No se pudo cargar la pregunta. Comprueba tu conexión.'),
        );
      }
    } finally {
      this._loading.set(false);
    }
  }

  async answer(option: AnswerOption): Promise<void> {
    const criterion = this._question()?.criterion;
    if (!criterion) {
      return;
    }
    this._saving.set(true);
    this._error.set(null);

    if (this._demoMode()) {
      this._lastResult.set(demoResult(criterion, option));
      this.recordAnswer(option);
      this.demoIndex += 1;
      this._question.set(this.demoQuestion());
      this._saving.set(false);
      return;
    }

    try {
      const result = await this.http.save(this.placeId, criterion, option);
      this._lastResult.set(result);
      this.recordAnswer(option);
      const next = await this.http.nextQuestion(this.placeId);
      this._question.set(next);
    } catch (error) {
      this._error.set(apiErrorMessage(error, 'No se pudo guardar la respuesta.'));
    } finally {
      this._saving.set(false);
    }
  }

  async undo(): Promise<void> {
    const contributionId = this._lastResult()?.contributionId;
    if (this._demoMode()) {
      this._lastResult.set(null);
      this.removeAnswer();
      this.demoIndex = Math.max(0, this.demoIndex - 1);
      this._question.set(this.demoQuestion());
      return;
    }
    if (!contributionId) {
      return;
    }
    this._saving.set(true);
    try {
      await this.http.delete(contributionId);
      this._lastResult.set(null);
      this.removeAnswer();
      this._question.set(await this.http.nextQuestion(this.placeId));
    } catch (error) {
      this._error.set(apiErrorMessage(error, 'No se pudo deshacer.'));
    } finally {
      this._saving.set(false);
    }
  }

  async saveComment(comment: string): Promise<void> {
    const trimmed = comment.trim();
    if (!trimmed) {
      return;
    }
    this._saving.set(true);
    this._error.set(null);
    if (this._demoMode()) {
      this._commentSaved.set(true);
      this._saving.set(false);
      return;
    }
    try {
      await this.http.saveComment(this.placeId, trimmed);
      this._commentSaved.set(true);
    } catch (error) {
      this._error.set(apiErrorMessage(error, 'No se pudo guardar el comentario.'));
    } finally {
      this._saving.set(false);
    }
  }

  async savePhoto(base64: string): Promise<void> {
    if (!base64.trim()) {
      return;
    }
    this._saving.set(true);
    this._error.set(null);
    if (this._demoMode()) {
      this._photoSaved.set(true);
      this._saving.set(false);
      return;
    }
    try {
      await this.http.savePhoto(this.placeId, base64);
      this._photoSaved.set(true);
    } catch (error) {
      this._error.set(apiErrorMessage(error, 'No se pudo guardar la foto.'));
    } finally {
      this._saving.set(false);
    }
  }

  private placeId = '';

  setPlace(placeId: string): void {
    this.placeId = placeId;
  }

  private recordAnswer(option: AnswerOption): void {
    this._answeredCount.update((count) => count + 1);
    this._lastUnsure.set(option.isUnsure);
    if (!option.isUnsure) {
      this._definedCount.update((count) => count + 1);
    }
  }

  private removeAnswer(): void {
    this._answeredCount.update((count) => Math.max(0, count - 1));
    if (this._lastUnsure()) {
      this._lastUnsure.set(false);
      return;
    }
    this._definedCount.update((count) => Math.max(0, count - 1));
  }

  private buildDemoSteps(placeId: string): DemoStep[] {
    const place = findDemoPlace(placeId);
    if (!place) {
      return [];
    }
    return place.dimensions.flatMap((dimension) =>
      dimension.criteria.map((criterion) => ({
        criterion: {
          id: criterion.criterionId,
          dimensionId: dimension.dimensionId,
          key: criterion.key,
          prompt: criterion.prompt,
          isBlocking: criterion.isBlocking,
          isStarter: false,
        },
        options: DEMO_OPTIONS.map((option) => ({ ...option, criterionId: criterion.criterionId })),
      })),
    );
  }

  private demoQuestion(): NextQuestion {
    const step = this.demoSteps[this.demoIndex];
    if (!step) {
      return { criterion: null, options: [] };
    }
    return { criterion: step.criterion, options: step.options };
  }
}

function demoResult(criterion: Criterion, option: AnswerOption): ContributionResult {
  // El color sale del resultado de la opción, no de exists (p. ej. «Todo a un
  // mismo nivel» tiene exists=false y es favorable).
  const state =
    option.outcome === 'favorable'
      ? 'green'
      : option.outcome === 'desfavorable'
        ? 'red'
        : option.outcome === 'parcial'
          ? 'yellow'
          : 'no_data';
  const dimensionName =
    criterion.dimensionId === 1
      ? 'Movilidad física'
      : criterion.dimensionId === 2
        ? 'Sensorial'
        : 'Cognitiva';
  const dimension = {
    dimensionId: criterion.dimensionId,
    key: String(criterion.dimensionId),
    name: dimensionName,
    state: state as ContributionResult['dimension']['state'],
    conflict: false,
    criteria: [],
    nContributions: 1,
  };
  return {
    contributionId: null,
    criterion: {
      criterionId: criterion.id,
      key: criterion.key,
      prompt: criterion.prompt,
      shortLabel: criterion.prompt,
      answer:
        option.outcome === 'sin_dato' ? null : { label: option.label, shortLabel: option.label },
      dependsOnCriterionId: null,
      isBlocking: criterion.isBlocking,
      profileTags: [],
      state: state as ContributionResult['criterion']['state'],
      conflict: false,
      nYes: option.existsValue === true ? 1 : 0,
      nNo: option.existsValue === false ? 1 : 0,
      nUnsure: option.isUnsure ? 1 : 0,
      qualityP50: option.qualityValue ?? null,
      nFavorable: option.outcome === 'favorable' ? 1 : 0,
      nParcial: option.outcome === 'parcial' ? 1 : 0,
      nDesfavorable: option.outcome === 'desfavorable' ? 1 : 0,
      confidence: {
        level: 'low',
        nDefined: 1,
        nUnsure: 0,
        photoRatio: 0,
        lastContributionAt: null,
      },
    },
    dimension,
  };
}
