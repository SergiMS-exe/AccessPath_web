import type { GalleryPhoto, MyAnswer } from './accessibility.models';
import {
  normalizePhotoLabel,
  photoAltText,
  photoCriterionKey,
  photoLabelText,
  photosForCriterion,
} from './photo-labels';

function photo(overrides: Partial<GalleryPhoto> = {}): GalleryPhoto {
  return {
    id: '1-1',
    url: 'foto-1',
    thumbUrl: null,
    description: null,
    label: null,
    authorName: 'Marta',
    createdAt: null,
    contributionId: null,
    ...overrides,
  };
}

describe('etiquetas y fotos', () => {
  it('normaliza etiquetas vigentes y antiguas', () => {
    expect(normalizePhotoLabel('entrada')).toBe('entrada');
    expect(normalizePhotoLabel('ENTRANCE')).toBe('entrada');
    expect(normalizePhotoLabel('elevator')).toBe('ascensor');
    expect(normalizePhotoLabel('otra-cosa')).toBeNull();
    expect(photoLabelText('ascensor')).toBe('Ascensor');
    expect(photoLabelText(null)).toBeNull();
  });

  it('relaciona cada etiqueta con su criterio como hace el servidor', () => {
    expect(photoCriterionKey('entrada')).toBe('acceso.entrada');
    expect(photoCriterionKey('rampa')).toBe('acceso.entrada');
    expect(photoCriterionKey('aseo')).toBe('aseos.existe');
    expect(photoCriterionKey('ascensor')).toBe('movilidad_interior.ascensor');
    expect(photoCriterionKey('interior')).toBe('movilidad_interior.circulacion');
    expect(photoCriterionKey('otra')).toBeNull();
  });

  it('genera texto alternativo con descripción o etiqueta y autor', () => {
    expect(photoAltText(photo({ description: 'Puerta ancha' }))).toBe('Puerta ancha');
    expect(photoAltText(photo({ label: 'entrada' }))).toBe('Foto de la entrada, de Marta');
    expect(photoAltText(photo({ label: 'rara' }))).toBe('Foto del lugar, de Marta');
  });

  it('muestra junto al criterio las fotos por etiqueta o por contribución propia', () => {
    const photos = [
      photo({ id: '1', label: 'entrada' }),
      photo({ id: '2', label: 'aseo' }),
      photo({ id: '3', label: null, contributionId: 77 }),
      photo({ id: '4', label: 'rampa', contributionId: 99 }),
    ];
    const answers: MyAnswer[] = [
      {
        contributionId: 77,
        criterionId: 10,
        criterionKey: 'acceso.entrada',
        answerOptionId: 1,
        label: 'Sí',
        outcome: 'favorable',
      },
    ];
    const matched = photosForCriterion({ criterionId: 10, key: 'acceso.entrada' }, photos, answers);
    expect(matched.map((p) => p.id)).toEqual(['1', '3', '4']);
    expect(
      photosForCriterion({ criterionId: 11, key: 'aseos.existe' }, photos, answers).map(
        (p) => p.id,
      ),
    ).toEqual(['2']);
  });
});
