import { cityFromAddress, parsePlaceId, placeSlugSegment, slugify } from './slug';

describe('slug', () => {
  it('quita tildes y signos', () => {
    expect(slugify('Museo de Bellas Artes de Asturias')).toBe('museo-de-bellas-artes-de-asturias');
    expect(slugify('Sidrería «El Ñandú» & Co.')).toBe('sidreria-el-nandu-co');
  });

  it('acota la longitud sin cortar palabras', () => {
    const s = slugify('a'.repeat(10) + ' ' + 'b'.repeat(10) + ' ' + 'c'.repeat(80), 25);
    expect(s.length).toBeLessThanOrEqual(25);
    expect(s.endsWith('-')).toBe(false);
  });

  it('extrae la ciudad de la dirección', () => {
    expect(cityFromAddress('Calle Mayor 5, 33001 Oviedo')).toBe('Oviedo');
    expect(cityFromAddress(null)).toBe('');
  });

  it('compone el segmento canónico', () => {
    expect(placeSlugSegment(123, 'Museo Bellas Artes', 'C/ Santa Ana 1, 33003 Oviedo')).toBe(
      '123-museo-bellas-artes-oviedo',
    );
    expect(placeSlugSegment(7, '???', null)).toBe('7');
  });

  it('parsea el id con o sin slug y rechaza basura', () => {
    expect(parsePlaceId('123')).toBe('123');
    expect(parsePlaceId('123-museo-oviedo')).toBe('123');
    expect(parsePlaceId('abc')).toBeNull();
    expect(parsePlaceId('12abc')).toBeNull();
    expect(parsePlaceId('-5')).toBeNull();
    expect(parsePlaceId(null)).toBeNull();
  });
});
