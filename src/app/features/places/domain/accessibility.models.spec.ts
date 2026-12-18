import {
  accessibilityStateFromApi,
  ACCESSIBILITY_STATE_META,
  ACCESSIBILITY_STATES,
} from './accessibility.models';

describe('modelo de accesibilidad', () => {
  it('mapea los cuatro estados del backend', () => {
    expect(accessibilityStateFromApi('green')).toBe('green');
    expect(accessibilityStateFromApi('yellow')).toBe('yellow');
    expect(accessibilityStateFromApi('red')).toBe('red');
    expect(accessibilityStateFromApi('no_data')).toBe('no_data');
  });

  it('trata valores desconocidos o nulos como sin datos', () => {
    expect(accessibilityStateFromApi(null)).toBe('no_data');
    expect(accessibilityStateFromApi('')).toBe('no_data');
    expect(accessibilityStateFromApi('purple')).toBe('no_data');
  });

  it('nunca comparte color entre estados (el color no es la única señal)', () => {
    const colors = new Set(
      ACCESSIBILITY_STATES.map((state) => ACCESSIBILITY_STATE_META[state].markerHex),
    );
    expect(colors.size).toBe(4);
  });

  it('todas las etiquetas son legibles y no vacías', () => {
    for (const state of ACCESSIBILITY_STATES) {
      expect(ACCESSIBILITY_STATE_META[state].label.length).toBeGreaterThan(2);
    }
  });
});
