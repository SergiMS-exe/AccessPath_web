import {
  mapAnswerOption,
  mapDimension,
  mapPlaceDetail,
  mapPlaceList,
  mapPlacePins,
} from './mappers';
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

  it('conserva la categoría del lugar en pines, listas y sitios guardados', () => {
    const [pin] = mapPlacePins([
      {
        id: 8,
        name: 'Café',
        latitude: 40.4,
        longitude: -3.7,
        category: 'cafe',
        overall_state: 'green',
      },
    ]);
    expect(pin.category).toBe('cafe');

    const list = mapPlaceList({
      places: [
        {
          id: 9,
          code: 'p9',
          name: 'Museo',
          latitude: 40.4,
          longitude: -3.7,
          category: 'museum',
        },
      ],
      total: 23,
      limit: 20,
      offset: 0,
    });
    expect(list.places[0].category).toBe('museum');
    expect(list.total).toBe(23);
  });

  it('mapea el resumen de respuestas públicas si el servidor lo envía', () => {
    const dto: PlaceDetailDto = {
      id: 9,
      name: 'Café',
      latitude: 40.4,
      longitude: -3.7,
      submissions: [
        {
          id: 1,
          username: 'Marta',
          answers: [
            {
              contribution_id: 3,
              criterion_id: 4,
              criterion_key: 'acceso.entrada',
              answer_option_id: 5,
              label: 'Sí',
              outcome: 'favorable',
            },
          ],
        },
      ],
    };
    const detail = mapPlaceDetail(dto);
    expect(detail.submissions[0].answers?.[0].outcome).toBe('favorable');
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

  it('mapea shortLabel, answer y dependsOnCriterionId y deja valores por defecto con servidores antiguos', () => {
    const old = mapDimension({
      dimension_id: 1,
      key: 'fisica',
      name: 'Movilidad física',
      state: 'green',
      criteria: [
        {
          criterion_id: 10,
          key: 'acceso.entrada',
          prompt: '¿Entrada sin escalones?',
          state: 'green',
        },
      ],
    });
    expect(old.criteria[0].shortLabel).toBe('');
    expect(old.criteria[0].answer).toBeNull();
    expect(old.criteria[0].dependsOnCriterionId).toBeNull();

    const modern = mapDimension({
      dimension_id: 1,
      key: 'fisica',
      name: 'Movilidad física',
      state: 'green',
      criteria: [
        {
          criterion_id: 10,
          key: 'acceso.entrada',
          prompt: '¿Entrada sin escalones?',
          short_label: 'Entrada',
          state: 'green',
          answer: { label: 'Entrada sin escalón', short_label: 'Sin escalón' },
          depends_on_criterion_id: 9,
        },
      ],
    });
    expect(modern.criteria[0].shortLabel).toBe('Entrada');
    expect(modern.criteria[0].answer).toEqual({
      label: 'Entrada sin escalón',
      shortLabel: 'Sin escalón',
    });
    expect(modern.criteria[0].dependsOnCriterionId).toBe(9);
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

describe('outcome de las respuestas', () => {
  it('usa el outcome del servidor, aunque exists sea false', () => {
    const o = mapAnswerOption({
      id: 63,
      criterion_id: 9,
      label: 'Todo a un mismo nivel',
      exists_value: false,
      quality_value: null,
      is_unsure: false,
      outcome: 'favorable',
    });
    expect(o.outcome).toBe('favorable');
  });

  it('deduce el outcome con la regla general si el servidor es antiguo', () => {
    const f = (e: boolean | null, q: number | null, u = false) =>
      mapAnswerOption({ id: 1, label: 'x', exists_value: e, quality_value: q, is_unsure: u })
        .outcome;
    expect(f(true, null)).toBe('favorable');
    expect(f(true, 5)).toBe('favorable');
    expect(f(true, 3)).toBe('parcial');
    expect(f(true, 1)).toBe('desfavorable');
    expect(f(false, null)).toBe('desfavorable');
    expect(f(null, null, true)).toBe('sin_dato');
  });
});
