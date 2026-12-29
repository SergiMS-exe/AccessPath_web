/** Formateadores puros compartidos (sin lógica de negocio). */

export function shortDate(value: string | null | undefined): string {
  if (!value) {
    return '';
  }
  return value.slice(0, 10);
}

/** «12 de diciembre» para fechas ISO; cadena vacía si no hay fecha válida. */
export function dayMonth(value: string | null | undefined): string {
  if (!value) {
    return '';
  }
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    return '';
  }
  return new Intl.DateTimeFormat('es-ES', {
    day: 'numeric',
    month: 'long',
    timeZone: 'UTC',
  }).format(date);
}

export function plural(count: number, singular: string, pluralForm: string): string {
  return `${count} ${count === 1 ? singular : pluralForm}`;
}

export function ratingSummary(parts: ReadonlyArray<string | null | undefined>): string {
  return parts.filter((part): part is string => Boolean(part && part.trim())).join(' · ');
}

/** Tamano legible para mostrar junto a una foto adjunta. */
export function formatPhotoSize(sizeBytes: number): string {
  if (sizeBytes < 1024) {
    return `${sizeBytes} B`;
  }
  const kb = Math.round(sizeBytes / 1024);
  if (kb < 1024) {
    return `${kb} KB`;
  }
  const tenths = Math.floor((sizeBytes * 10) / (1024 * 1024));
  const whole = Math.floor(tenths / 10);
  const decimal = tenths % 10;
  return decimal === 0 ? `${whole} MB` : `${whole},${decimal} MB`;
}
