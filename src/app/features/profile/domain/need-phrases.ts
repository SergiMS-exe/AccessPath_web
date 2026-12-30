import { FUNCTIONAL_NEEDS, joinNames } from '../../places';

const NEED_PHRASES: Readonly<Record<string, string>> = {
  silla: 'silla de ruedas',
  movilidad_reducida: 'movilidad reducida',
  baja_vision: 'baja visión',
  ceguera: 'ceguera',
  auditiva: 'discapacidad auditiva',
  cognitiva: 'necesidades cognitivas',
  sensorial: 'sensibilidad sensorial',
};

/** «silla de ruedas y movilidad reducida»; vacío si no hay ninguna. */
export function needPhrases(selected: ReadonlySet<string>): string {
  return joinNames(
    [...selected].map((key) => {
      const need = FUNCTIONAL_NEEDS.find((item) => item.key === key);
      return NEED_PHRASES[key] ?? need?.label.toLocaleLowerCase('es') ?? key.replaceAll('_', ' ');
    }),
  );
}
