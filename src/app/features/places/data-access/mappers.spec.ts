import { mapDimension, mapPlaceDetail, mapPlacePins } from './mappers';
import type { DimensionScoreDto, PlaceDetailDto } from './api.types';

describe('mappers de API a dominio', () => {
  it('mapea los pines del mapa y conserva el semáforo global', () => {
    const places = mapPlacePins([
      {
        id: 7,
        name: 'Biblioteca',
        address: 'Calle Mayor 1',
        latitude: 40.4,
        longitude: -3.7,
        overall_state: 'green',
        dimensions: [],
      },
    ]);

    expect(places).toHaveLength(1);
    expect(places[0].id).toBe('7');
    expect(places[0].overallState).toBe('green');
    expect(places[0].category).toBe('other');
  });

  it('deriva nContributions de la confianza si el backend no lo envía', () => {
    const dto: DimensionScoreDto = {
      dimension_id: 1,
      key: 'fisica',
      name: 'Movilidad física',
      state: 'yellow',
      criteria: [
        {
          criterion_id: 10,
          key: 'entrada',
          prompt: '¿Entrada sin escalones?',
          state: 'green',
          confidence: { n_defined: 3, n_unsure: 1 },
        },
        {
          criterion_id: 11,
          key: 'ascensor',
          prompt: '¿Ascensor?',
          state: 'red',
          confidence: { n_defined: 2, n_unsure: 0 },
        },
      ],
    };

    const dimension = mapDimension(dto);
    expect(dimension.nContributions).toBe(6);
    expect(dimension.criteria[0].state).toBe('green');
    expect(dimension.state).toBe('yellow');
  });

  it('mapea el detalle con submissions anónimas y fotos', () => {
    const dto: PlaceDetailDto = {
      id: 9,
      name: 'Café',
      latitude: 40.4,
      longitude: -3.7,
      has_my_submission: true,
      accessibility: { overall_state: 'red', dimensions: [] },
      submissions: [
        {
          id: 1,
          comment: 'Sin rampa',
          username: null,
          created_at: '2026-01-02T10:00:00Z',
          photos: [{ id: 2, url: 'foto-1' }],
        },
      ],
    };

    const detail = mapPlaceDetail(dto);
    expect(detail.address).toBe('');
    expect(detail.hasMySubmission).toBe(true);
    expect(detail.accessibility.overallState).toBe('red');
    expect(detail.submissions[0].authorName).toBe('Anónimo');
    expect(detail.submissions[0].photos[0].url).toBe('foto-1');
  });
});
