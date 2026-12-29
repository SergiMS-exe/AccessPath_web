import type { AccessibilityState } from './accessibility.models';

/**
 * «Apto para mí»: resultado calculado por el servidor a partir del perfil
 * funcional (necesidades + consentimiento + prioridades). El cliente nunca
 * envía necesidades ni las pone en URLs.
 */

export type FitResultKey = 'encaja' | 'con_reservas' | 'no_encaja' | 'faltan_datos';
export type FitUnavailableReason = 'no_consent' | 'no_profile';

export interface FitItem {
  readonly criterion_key: string;
  readonly prompt: string;
  /** Texto corto del criterio; los servidores antiguos no lo envían. */
  readonly short_label?: string;
  readonly level: string;
  readonly state: string;
  readonly n_defined: number;
}

export interface Fit {
  readonly place_id?: number;
  readonly available: boolean;
  readonly reason?: FitUnavailableReason;
  readonly result?: FitResultKey;
  readonly label?: string;
  readonly met: readonly FitItem[];
  readonly failed: readonly FitItem[];
  readonly reservations: readonly FitItem[];
  readonly unconfirmed: readonly FitItem[];
  readonly not_applicable: readonly FitItem[];
  readonly confirmations: number;
  readonly last_data_at?: string | null;
  readonly disclaimer?: string;
}

export interface Priority {
  readonly criterion_key: string;
  readonly prompt: string;
  readonly level: 'imprescindible' | 'preferible' | 'no_afecta';
  readonly default: string;
  readonly custom: boolean;
}

export interface FitResultMeta {
  readonly label: string;
  readonly icon: string;
  readonly boxClass: string;
  readonly textClass: string;
  /** Estado del semáforo que pinta el marcador del mapa. */
  readonly state: AccessibilityState;
}

export const FIT_RESULT_META: Record<FitResultKey, FitResultMeta> = {
  encaja: {
    label: 'Encaja contigo',
    icon: 'check_circle',
    boxClass: 'bg-success/12',
    textClass: 'text-success',
    state: 'green',
  },
  con_reservas: {
    label: 'Encaja con salvedades',
    icon: 'warning',
    boxClass: 'bg-warning/15',
    textClass: 'text-warning',
    state: 'yellow',
  },
  no_encaja: {
    label: 'No encaja',
    icon: 'cancel',
    boxClass: 'bg-error/10',
    textClass: 'text-error',
    state: 'red',
  },
  faltan_datos: {
    label: 'Faltan datos',
    icon: 'help',
    boxClass: 'bg-surface-variant',
    textClass: 'text-ink-2',
    state: 'no_data',
  },
};

/**
 * Filtro por defecto de «Apto para mí»: deja ver los sitios que encajan y los
 * que encajan con salvedades. Nunca incluye «no encaja» ni «faltan datos».
 */
export const DEFAULT_FIT_RESULTS: readonly FitResultKey[] = ['encaja', 'con_reservas'];

export const FIT_RESULTS: readonly FitResultKey[] = [
  'encaja',
  'con_reservas',
  'faltan_datos',
  'no_encaja',
] as const;

export function fitResultKey(value: string | null | undefined): FitResultKey | null {
  return value === 'encaja' ||
    value === 'con_reservas' ||
    value === 'no_encaja' ||
    value === 'faltan_datos'
    ? value
    : null;
}

/** Nombre corto del criterio; con un servidor antiguo, la pregunta completa. */
export function fitItemLabel(item: FitItem): string {
  return item.short_label?.trim() || item.prompt;
}

/** Motivos en minúscula («aseo e interior»), útil detrás de dos puntos. */
export function fitReasonLabels(items: readonly FitItem[], max = 2): string {
  const labels = items
    .map(fitItemLabel)
    .filter(Boolean)
    .map((label) => label.charAt(0).toLocaleLowerCase('es') + label.slice(1));
  if (labels.length === 0) {
    return '';
  }
  if (labels.length > max) {
    const head = labels.slice(0, max);
    const rest = labels.length - max;
    return `${head.join(', ')} y ${rest} más`;
  }
  if (labels.length === 1) {
    return labels[0];
  }
  const last = labels[labels.length - 1];
  const and = /^h?i(?![aeo])/i.test(last) ? 'e' : 'y';
  return `${labels.slice(0, -1).join(', ')} ${and} ${last}`;
}

/** Motivo con mayúscula inicial («Giro con silla y desniveles»). */
export function fitReasonText(items: readonly FitItem[], max = 2): string {
  const text = fitReasonLabels(items, max);
  return text ? text.charAt(0).toLocaleUpperCase('es') + text.slice(1) : '';
}

/** Motivo de las pegas para las filas de los grupos con salvedades o fallos. */
export function fitResultReason(fit: Fit | null | undefined): string {
  if (!fit?.available || !fit.result) {
    return '';
  }
  if (fit.result === 'con_reservas') {
    return fitReasonText(fit.reservations);
  }
  if (fit.result === 'no_encaja') {
    return fitReasonText(fit.failed);
  }
  return '';
}

/** Texto completo del resultado: «Encaja con salvedades: aseo e interior». */
export function fitLabelText(fit: Fit | null | undefined): string | null {
  if (!fit?.available || !fit.result) {
    return null;
  }
  const base = fit.label?.trim() || FIT_RESULT_META[fit.result].label;
  if (fit.result === 'con_reservas') {
    const reasons = fitReasonLabels(fit.reservations);
    return reasons ? `${base}: ${reasons}` : base;
  }
  if (fit.result === 'no_encaja') {
    const reasons = fitReasonLabels(fit.failed);
    return reasons ? `${base}: ${reasons}` : base;
  }
  return base;
}
