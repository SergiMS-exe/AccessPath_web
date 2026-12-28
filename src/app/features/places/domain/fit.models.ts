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
  /** Glifo corto para el marcador del mapa y espacios muy compactos. */
  readonly glyph: string;
  /** Color estable para el marcador del mapa (no depende del tema). */
  readonly markerHex: string;
}

export const FIT_RESULT_META: Record<FitResultKey, FitResultMeta> = {
  encaja: {
    label: 'Encaja contigo',
    icon: 'check_circle',
    boxClass: 'bg-success/12',
    textClass: 'text-success',
    glyph: '✓',
    markerHex: '#157347',
  },
  con_reservas: {
    label: 'Con reservas',
    icon: 'warning',
    boxClass: 'bg-warning/15',
    textClass: 'text-warning',
    glyph: '!',
    markerHex: '#a34600',
  },
  no_encaja: {
    label: 'No encaja',
    icon: 'cancel',
    boxClass: 'bg-error/10',
    textClass: 'text-error',
    glyph: '×',
    markerHex: '#b00020',
  },
  faltan_datos: {
    label: 'Faltan datos',
    icon: 'help',
    boxClass: 'bg-surface-variant',
    textClass: 'text-ink-2',
    glyph: '?',
    markerHex: '#526071',
  },
};

/**
 * Filtro por defecto de «Apto para mí»: deja ver los sitios que encajan y los
 * que encajan con reservas. Nunca incluye «no encaja» ni «faltan datos».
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
