import { DEMO_PLACES, demoPlacesInBounds, demoDetailById } from './demo-places';

describe('catálogo de ejemplo', () => {
  it('incluye los cuatro estados del semáforo', () => {
    const states = new Set(DEMO_PLACES.map((place) => place.overallState));
    expect(states.has('green')).toBe(true);
    expect(states.has('yellow')).toBe(true);
    expect(states.has('red')).toBe(true);
    expect(states.has('no_data')).toBe(true);
  });

  it('cada lugar tiene tres dimensiones y coordenadas de Oviedo (Asturias)', () => {
    for (const place of DEMO_PLACES) {
      expect(place.dimensions).toHaveLength(3);
      expect(place.latitude).toBeGreaterThan(43.3);
      expect(place.latitude).toBeLessThan(43.4);
      expect(place.longitude).toBeGreaterThan(-5.9);
      expect(place.longitude).toBeLessThan(-5.8);
    }
  });

  it('filtra por la región visible', () => {
    const all = demoPlacesInBounds({
      minLat: 43.3,
      maxLat: 43.4,
      minLng: -5.9,
      maxLng: -5.8,
    });
    expect(all.length).toBe(DEMO_PLACES.length);

    const none = demoPlacesInBounds({
      minLat: 40.3,
      maxLat: 40.5,
      minLng: -3.8,
      maxLng: -3.6,
    });
    expect(none).toHaveLength(0);
  });

  it('genera detalle consistente con el semáforo global', () => {
    const detail = demoDetailById(101);
    expect(detail).not.toBeNull();
    expect(detail?.accessibility.overallState).toBe('green');
    expect(detail?.accessibility.dimensions).toHaveLength(3);
  });
});
