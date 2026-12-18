import type {
  AccessibilityState,
  CriterionScore,
  DimensionScore,
  PlaceDetail,
  PlaceSubmission,
} from '../domain/accessibility.models';
import type { MapBounds, Place, PlaceCategory } from '../domain/place.model';

/**
 * Catálogo de ejemplo de Madrid.
 *
 * Se usa SOLO cuando el backend no responde o cuando el usuario entra en modo
 * demo, para poder revisar la UI sin infraestructura. La app avisa de que son
 * datos de demostración; nunca sustituye al backend en producción.
 */

interface CriterionSeed {
  readonly prompt: string;
  readonly state: AccessibilityState;
  readonly yes: number;
  readonly no?: number;
  readonly unsure?: number;
  readonly conflict?: boolean;
  readonly tags?: readonly string[];
}

function criterion(dimensionId: number, index: number, seed: CriterionSeed): CriterionScore {
  const nNo = seed.no ?? 0;
  const nUnsure = seed.unsure ?? 0;
  return {
    criterionId: dimensionId * 100 + index,
    key: `demo-${dimensionId}-${index}`,
    prompt: seed.prompt,
    isBlocking: seed.state === 'red',
    profileTags: seed.tags ?? [],
    state: seed.state,
    conflict: seed.conflict ?? false,
    nYes: seed.yes,
    nNo,
    nUnsure,
    qualityP50: seed.state === 'green' ? 4 : seed.state === 'yellow' ? 3 : null,
    confidence: {
      level: seed.yes >= 5 ? 'high' : seed.yes >= 2 ? 'medium' : 'low',
      nDefined: seed.yes + nNo,
      nUnsure,
      photoRatio: seed.yes > 2 ? 0.4 : 0,
      lastContributionAt: '2026-10-18T10:15:00Z',
    },
  };
}

function dimension(
  id: number,
  key: string,
  name: string,
  state: AccessibilityState,
  seeds: readonly CriterionSeed[],
  conflict = false,
): DimensionScore {
  const criteria = seeds.map((seed, index) => criterion(id, index + 1, seed));
  return {
    dimensionId: id,
    key,
    name,
    state,
    conflict,
    criteria,
    nContributions: criteria.reduce(
      (total, item) => total + item.confidence.nDefined + item.confidence.nUnsure,
      0,
    ),
  };
}

function place(
  id: number,
  name: string,
  address: string,
  latitude: number,
  longitude: number,
  category: PlaceCategory,
  overallState: AccessibilityState,
  description: string,
  physical: AccessibilityState,
  sensory: AccessibilityState,
  cognitive: AccessibilityState,
): Place {
  const dimensions = [
    dimension(1, 'fisica', 'Movilidad física', physical, [
      {
        prompt: '¿La entrada principal es accesible sin escalones?',
        state: physical,
        yes: physical === 'green' ? 9 : physical === 'yellow' ? 4 : 1,
        no: physical === 'red' ? 8 : 1,
        tags: ['silla', 'movilidad_reducida'],
      },
      {
        prompt: '¿Hay aseo adaptado y señalizado?',
        state: physical === 'green' ? 'green' : 'yellow',
        yes: 6,
        no: 2,
        tags: ['silla'],
      },
      {
        prompt: '¿El ancho de paso permite girar una silla de ruedas?',
        state: physical,
        yes: 5,
        no: 2,
        unsure: 1,
        tags: ['silla'],
      },
    ]),
    dimension(2, 'sensorial', 'Sensorial', sensory, [
      {
        prompt: '¿La información clave está también en braille o audio?',
        state: sensory,
        yes: 3,
        no: 4,
        unsure: 2,
        tags: ['ceguera', 'baja_vision'],
      },
      {
        prompt: '¿Hay bucle magnético o ayudas auditivas?',
        state: sensory === 'green' ? 'yellow' : sensory,
        yes: 2,
        no: 3,
        unsure: 4,
        tags: ['auditiva'],
      },
      {
        prompt: '¿La iluminación evita reflejos y zonas ciegas?',
        state: sensory === 'red' ? 'yellow' : 'green',
        yes: 7,
        no: 1,
        tags: ['baja_vision'],
      },
    ]),
    dimension(3, 'cognitiva', 'Cognitiva', cognitive, [
      {
        prompt: '¿Hay pictogramas o lectura fácil en la señalización?',
        state: cognitive,
        yes: 4,
        no: 2,
        unsure: 1,
        tags: ['cognitiva'],
      },
      {
        prompt: '¿Existe un espacio tranquilo donde bajar el estímulo?',
        state: cognitive === 'green' ? 'yellow' : cognitive,
        yes: 2,
        no: 3,
        unsure: 2,
        tags: ['cognitiva', 'sensorial'],
      },
      {
        prompt: '¿El personal sabe explicar el recorrido sin prisa?',
        state: 'green',
        yes: 8,
        no: 0,
        tags: ['cognitiva'],
      },
    ]),
  ];

  return {
    id: String(id),
    name,
    address,
    latitude,
    longitude,
    category,
    imageUrl: null,
    description,
    overallState,
    dimensions,
  };
}

export const DEMO_PLACES: readonly Place[] = [
  place(
    101,
    'Museo Reina Sofía',
    'Calle de Santa Isabel, 52, Madrid',
    40.4081,
    -3.6945,
    'museum',
    'green',
    'Museo de arte contemporáneo con accesos sin escalones, ascensores amplios y préstamo de sillas de ruedas en recepción.',
    'green',
    'green',
    'green',
  ),
  place(
    102,
    'Café Central',
    'Plaza del Ángel, 10, Madrid',
    40.4148,
    -3.7036,
    'cafe',
    'yellow',
    'Cafetería con música en directo. La entrada es accesible, pero el baño adaptado está en la planta inferior y requiere avisar al personal.',
    'yellow',
    'green',
    'yellow',
  ),
  place(
    103,
    'Parque del Retiro',
    'Plaza de la Independencia, 7, Madrid',
    40.4153,
    -3.6844,
    'park',
    'green',
    'Gran parque urbano con caminos asfaltados, aseos adaptados y bancos accesibles repartidos por todo el recinto.',
    'green',
    'green',
    'green',
  ),
  place(
    104,
    'Teatro Real',
    'Plaza de Oriente, s/n, Madrid',
    40.4183,
    -3.7103,
    'theater',
    'yellow',
    'Ópera con palcos adaptados y ayudas auditivas, aunque el acceso al paraíso tiene un tramo con pendiente pronunciada.',
    'yellow',
    'green',
    'yellow',
  ),
  place(
    105,
    'Restaurante Botín',
    'Calle Cuchilleros, 17, Madrid',
    40.4139,
    -3.7081,
    'restaurant',
    'red',
    'Restaurante histórico en un edificio del siglo XVIII. El comedor principal está en planta baja pero el acceso tiene escalones estrechos.',
    'red',
    'yellow',
    'yellow',
  ),
  place(
    106,
    'Biblioteca Nacional de España',
    'Paseo de Recoletos, 20, Madrid',
    40.4236,
    -3.6905,
    'library',
    'green',
    'Salas de lectura accesibles, puestos con altura regulable, lectores de pantalla y personal de apoyo a la investigación.',
    'green',
    'green',
    'green',
  ),
  place(
    107,
    'Hospital General Universitario Gregorio Marañón',
    'Calle del Dr. Esquerdo, 46, Madrid',
    40.4193,
    -3.6698,
    'hospital',
    'green',
    'Hospital con accesos rodados, señalización de alto contraste y puntos de información en todas las plantas.',
    'green',
    'green',
    'green',
  ),
  place(
    108,
    'Estación de Atocha',
    'Plaza del Emperador Carlos V, 8, Madrid',
    40.4066,
    -3.6917,
    'transport',
    'yellow',
    'Intercambiador con ascensores y rampas, aunque en hora punta los andenes pueden resultar abrumadores y las guías táctiles están desgastadas.',
    'yellow',
    'yellow',
    'yellow',
  ),
  place(
    109,
    'Farmacia del Prado',
    'Calle del Prado, 22, Madrid',
    40.4133,
    -3.6992,
    'pharmacy',
    'no_data',
    'Farmacia de barrio con servicio nocturno. Aún no hay valoraciones de accesibilidad publicadas.',
    'no_data',
    'no_data',
    'no_data',
  ),
  place(
    110,
    'El Corte Inglés Callao',
    'Plaza del Callao, 2, Madrid',
    40.4198,
    -3.7061,
    'mall',
    'no_data',
    'Centro comercial en el corazón de Madrid. Todavía nadie ha valorado sus itinerarios accesibles.',
    'no_data',
    'no_data',
    'no_data',
  ),
  place(
    111,
    'Hotel Ritz Madrid',
    'Plaza de la Lealtad, 5, Madrid',
    40.4163,
    -3.6926,
    'hotel',
    'green',
    'Hotel con habitaciones adaptadas, ascensor hasta todas las plantas y entrada a cota cero desde la plaza.',
    'green',
    'green',
    'green',
  ),
  place(
    112,
    'Mercado de San Miguel',
    'Plaza de San Miguel, s/n, Madrid',
    40.4154,
    -3.7089,
    'restaurant',
    'red',
    'Mercado gastronómico muy concurrido. La entrada principal tiene escalones y el pasillo central no deja espacio para dos sillas de ruedas.',
    'red',
    'yellow',
    'red',
  ),
];

const SUBMISSIONS: Record<number, readonly PlaceSubmission[]> = {
  101: [
    {
      id: 9001,
      authorName: 'Lucía M.',
      comment:
        'El préstamo de sillas es gratuito y el ascensor llega a todas las salas. El único punto complicado es el acceso al jardín.',
      createdAt: '2026-10-12T09:20:00Z',
      photos: [
        { id: 1, url: 'reina-sofia-entrada', contributionId: null, suggestedSlot: 'entrance' },
        { id: 2, url: 'reina-sofia-ascensor', contributionId: null, suggestedSlot: 'elevator' },
      ],
    },
    {
      id: 9002,
      authorName: 'Andrés',
      comment:
        'Había pictogramas claros en toda la planta baja. El personal acompañó a mi padre hasta la sala.',
      createdAt: '2026-09-28T16:05:00Z',
      photos: [],
    },
  ],
  102: [
    {
      id: 9003,
      authorName: 'Marta',
      comment:
        'Para el baño adaptado hay que pedir la llave en la barra. La música en directo está muy bien pero el local se llena.',
      createdAt: '2026-10-03T20:40:00Z',
      photos: [{ id: 3, url: 'cafe-central-barra', contributionId: null, suggestedSlot: 'bar' }],
    },
  ],
  104: [
    {
      id: 9004,
      authorName: 'Pablo',
      comment:
        'Los palcos adaptados tienen muy buena visibilidad. Avisad con antelación si necesitáis el bucle magnético.',
      createdAt: '2026-08-19T11:30:00Z',
      photos: [],
    },
  ],
  112: [
    {
      id: 9005,
      authorName: 'Nerea',
      comment:
        'Con silla de ruedas no pude entrar por la puerta principal; el acceso lateral estaba cerrado.',
      createdAt: '2026-10-20T18:10:00Z',
      photos: [
        { id: 4, url: 'san-miguel-acceso', contributionId: null, suggestedSlot: 'entrance' },
      ],
    },
  ],
};

export function demoPlacesInBounds(bounds: MapBounds): Place[] {
  return DEMO_PLACES.filter(
    (item) =>
      item.latitude >= bounds.minLat - 0.02 &&
      item.latitude <= bounds.maxLat + 0.02 &&
      item.longitude >= bounds.minLng - 0.02 &&
      item.longitude <= bounds.maxLng + 0.02,
  );
}

export function findDemoPlace(id: string | number): Place | undefined {
  return DEMO_PLACES.find((item) => item.id === String(id));
}

export function demoPlaceDetail(place: Place): PlaceDetail {
  return {
    id: Number(place.id),
    name: place.name,
    address: place.address,
    latitude: place.latitude,
    longitude: place.longitude,
    description: place.description,
    accessibility: {
      dimensions: place.dimensions,
      overallState: place.overallState,
    },
    submissions: SUBMISSIONS[Number(place.id)] ?? [],
    hasMySubmission: false,
  };
}

export function demoDetailById(id: string | number): PlaceDetail | null {
  const place = findDemoPlace(id);
  return place ? demoPlaceDetail(place) : null;
}
