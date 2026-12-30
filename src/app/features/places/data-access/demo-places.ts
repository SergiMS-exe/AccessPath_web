import type {
  AccessibilityState,
  CriterionScore,
  DimensionScore,
  PlaceDetail,
  PlaceSubmission,
} from '../domain/accessibility.models';
import type { MapBounds, Place, PlaceCategory } from '../domain/place.model';

/**
 * Catálogo de ejemplo de Asturias (Oviedo).
 *
 * Los sitios (nombre, dirección, coordenadas y categoría) son lugares reales
 * de Oviedo extraídos del catálogo de Overture Maps (`geo.place_catalog`,
 * CDLA-Permissive 2.0). Los datos de accesibilidad son sintéticos y sirven
 * SOLO para revisar la UI sin infraestructura: la app avisa de que está en
 * modo demo y nunca mezcla estos datos con los del backend sin indicarlo.
 * Atribución: © Overture Maps Foundation, CDLA-Permissive 2.0.
 */

interface CriterionSeed {
  readonly key?: string;
  readonly prompt: string;
  readonly state: AccessibilityState;
  readonly yes: number;
  readonly no?: number;
  readonly unsure?: number;
  readonly conflict?: boolean;
  readonly blocking?: boolean;
  readonly tags?: readonly string[];
}

const DEMO_CRITERION_TEXT: Record<
  string,
  { readonly shortLabel: string; readonly answers: Record<AccessibilityState, string> }
> = {
  'acceso.entrada': {
    shortLabel: 'Entrada',
    answers: {
      green: 'Sin escalón',
      yellow: 'Salvable con ayuda',
      red: 'Con escalones',
      no_data: '',
    },
  },
  'aseos.existe': {
    shortLabel: 'Aseo adaptado',
    answers: { green: 'Hay', yellow: 'Con reserva', red: 'No hay', no_data: '' },
  },
  'movilidad_interior.circulacion': {
    shortLabel: 'Paso con silla',
    answers: { green: 'Con holgura', yellow: 'Justo', red: 'Estrecho', no_data: '' },
  },
  'demo-2-1': {
    shortLabel: 'Braille o audio',
    answers: { green: 'Sí', yellow: 'Solo parte', red: 'No', no_data: '' },
  },
  'auditiva.bucle': {
    shortLabel: 'Bucle magnético',
    answers: { green: 'Hay', yellow: 'Solo en recepción', red: 'No hay', no_data: '' },
  },
  'sensorial_env.luz': {
    shortLabel: 'Iluminación',
    answers: { green: 'Sin reflejos', yellow: 'Con reflejos', red: 'Escasa', no_data: '' },
  },
  'demo-3-1': {
    shortLabel: 'Pictogramas',
    answers: { green: 'Hay', yellow: 'Algunos', red: 'No hay', no_data: '' },
  },
  'sensorial_env.espacio_tranquilo': {
    shortLabel: 'Espacio tranquilo',
    answers: { green: 'Hay', yellow: 'Limitado', red: 'No hay', no_data: '' },
  },
  'demo-3-3': {
    shortLabel: 'Personal',
    answers: { green: 'Sí', yellow: 'Con prisa', red: 'No', no_data: '' },
  },
};

function criterion(dimensionId: number, index: number, seed: CriterionSeed): CriterionScore {
  const nNo = seed.no ?? 0;
  const nUnsure = seed.unsure ?? 0;
  const key = seed.key ?? `demo-${dimensionId}-${index}`;
  const text = DEMO_CRITERION_TEXT[key];
  const answer = text && seed.state !== 'no_data' ? text.answers[seed.state] : '';
  return {
    criterionId: dimensionId * 100 + index,
    key,
    prompt: seed.prompt,
    shortLabel: text?.shortLabel ?? seed.prompt,
    answer: answer ? { label: answer, shortLabel: answer } : null,
    dependsOnCriterionId: null,
    isBlocking: seed.blocking ?? seed.state === 'red',
    profileTags: seed.tags ?? [],
    state: seed.state,
    conflict: seed.conflict ?? false,
    nYes: seed.yes,
    nNo,
    nUnsure,
    qualityP50: seed.state === 'green' ? 4 : seed.state === 'yellow' ? 3 : null,
    nFavorable: seed.state === 'green' ? seed.yes : 0,
    nParcial: seed.state === 'yellow' ? seed.yes : 0,
    nDesfavorable: seed.state === 'red' ? seed.yes + nNo : nNo,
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
        key: 'acceso.entrada',
        prompt: '¿La entrada principal es accesible sin escalones?',
        state: physical,
        yes: physical === 'green' ? 9 : physical === 'yellow' ? 4 : 1,
        no: physical === 'red' ? 8 : 1,
        blocking: true,
        tags: ['silla', 'movilidad_reducida'],
      },
      {
        key: 'aseos.existe',
        prompt: '¿Hay aseo adaptado y señalizado?',
        state: physical === 'green' ? 'green' : 'yellow',
        yes: 6,
        no: 2,
        blocking: true,
        tags: ['silla'],
      },
      {
        key: 'movilidad_interior.circulacion',
        prompt: '¿El ancho de paso permite girar una silla de ruedas?',
        state: physical,
        yes: 5,
        no: 2,
        unsure: 1,
        blocking: true,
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
        key: 'auditiva.bucle',
        prompt: '¿Hay bucle magnético o ayudas auditivas?',
        state: sensory === 'green' ? 'yellow' : sensory,
        yes: 2,
        no: 3,
        unsure: 4,
        tags: ['auditiva'],
      },
      {
        key: 'sensorial_env.luz',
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
        key: 'sensorial_env.espacio_tranquilo',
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
    'Museo de Bellas Artes de Asturias',
    'Calle Santa Ana, 1, Oviedo',
    43.36208234,
    -5.8442064,
    'museum',
    'green',
    'Museo de arte en pleno casco histórico. Acceso a cota cero desde la plaza, ascensor a todas las plantas y aseos adaptados señalizados.',
    'green',
    'green',
    'green',
  ),
  place(
    102,
    'Santa Iglesia Catedral de Oviedo',
    "Plaza de Alfonso II 'el Casto', s/n, Oviedo",
    43.36236939,
    -5.84424518,
    'other',
    'yellow',
    'Catedral y claustro con acceso principal sin escalones, aunque el recorrido por el claustro alto y la torre tiene tramos de escalera estrecha.',
    'yellow',
    'green',
    'yellow',
  ),
  place(
    103,
    'Teatro Campoamor',
    'Calle Pelayo, s/n, Oviedo',
    43.36281588,
    -5.84791111,
    'theater',
    'yellow',
    'Teatro histórico con palcos adaptados en platea y ascensor hasta las plantas principales. Las localidades del anfiteatro tienen pendiente pronunciada.',
    'yellow',
    'green',
    'yellow',
  ),
  place(
    104,
    'Biblioteca de Asturias Ramón Pérez de Ayala',
    'Plaza Daoíz y Velarde, 11, Oviedo',
    43.35947498,
    -5.84664496,
    'library',
    'green',
    'Sala de lectura accesible con puestos de altura regulable, ordenadores con lector de pantalla y personal de apoyo para consultar fondos.',
    'green',
    'green',
    'green',
  ),
  place(
    105,
    'Campo San Francisco',
    'Campo de San Francisco, s/n, Oviedo',
    43.36168166,
    -5.84968973,
    'park',
    'green',
    'Gran parque urbano en el centro de Oviedo con caminos asfaltados, bancos accesibles y aseos adaptados junto al paseo principal.',
    'green',
    'green',
    'green',
  ),
  place(
    106,
    'Restaurante Sidrería El Ferroviario',
    'Calle La Gascona, 5, Oviedo',
    43.36399675,
    -5.84414329,
    'restaurant',
    'red',
    'Sidrería tradicional en el Bulevar de la Sidra. El comedor está en planta baja, pero el acceso desde la calle tiene dos escalones sin rampa.',
    'red',
    'yellow',
    'yellow',
  ),
  place(
    107,
    'Sidrería Marcelino',
    'Calle Santa Clara, 6, bajo, Oviedo',
    43.36412917,
    -5.84692908,
    'restaurant',
    'yellow',
    'Sidrería céntrica con entrada a pie de calle y pasillo amplio hacia la zona interior. El aseo adaptado requiere avisar al personal.',
    'yellow',
    'green',
    'yellow',
  ),
  place(
    108,
    'Café La Cúpula',
    'Calle del General Elorza, 56, Oviedo',
    43.3669138,
    -5.8465834,
    'cafe',
    'yellow',
    'Cafetería de barrio con terraza y entrada sin desnivel. La planta superior queda comunicada por una escalera estrecha.',
    'yellow',
    'green',
    'yellow',
  ),
  place(
    109,
    'Eurostars Hotel De La Reconquista',
    'Calle Gil de Jaz, 16, Oviedo',
    43.363767,
    -5.8538761,
    'hotel',
    'green',
    'Hotel histórico con habitaciones adaptadas, rampa en el acceso principal y ascensores amplios que comunican todas las plantas.',
    'green',
    'green',
    'green',
  ),
  place(
    110,
    'Hospital Clínica Asturias',
    'Calle Naranjo de Bulnes, 4, Oviedo',
    43.36775132,
    -5.85613807,
    'hospital',
    'green',
    'Centro hospitalario con accesos rodados, mostrador de atención accesible, señalización de alto contraste y aseos adaptados en cada planta.',
    'green',
    'green',
    'green',
  ),
  place(
    111,
    'Farmacia Tamargo',
    'Avenida Hermanos Menéndez Pidal, 34, Oviedo',
    43.3604688,
    -5.8587195,
    'pharmacy',
    'no_data',
    'Farmacia de barrio con amplio horario. Todavía no hay valoraciones de accesibilidad publicadas.',
    'no_data',
    'no_data',
    'no_data',
  ),
  place(
    112,
    'Estación de Oviedo',
    'Calle Uría, 67, Oviedo',
    43.36651206,
    -5.85481219,
    'transport',
    'yellow',
    'Estación de tren con ascensores y rampas hacia los andenes, aunque en hora punta el vestíbulo principal puede resultar muy concurrido.',
    'yellow',
    'yellow',
    'yellow',
  ),
  place(
    113,
    'Centro Comercial Los Prados',
    'Calle Rosa María Menéndez López, Oviedo',
    43.37068011,
    -5.83118719,
    'mall',
    'no_data',
    'Centro comercial con varias plantas y aparcamiento propio. Aún nadie ha valorado sus itinerarios accesibles.',
    'no_data',
    'no_data',
    'no_data',
  ),
  place(
    114,
    'Librería Campoamor Oviedo I',
    'Calle Doctor Casal, 13, Oviedo',
    43.3654943,
    -5.8502134,
    'shop',
    'green',
    'Librería céntrica con entrada a pie de calle, pasillos despejados entre estanterías y atención en mostrador a altura accesible.',
    'green',
    'green',
    'green',
  ),
];

const SUBMISSIONS: Record<number, readonly PlaceSubmission[]> = {
  101: [
    {
      id: 9001,
      answers: [
        {
          contributionId: 1,
          criterionId: 101,
          criterionKey: 'demo-1-1',
          answerOptionId: 1,
          label: 'Sí, sin problemas',
          outcome: 'favorable',
        },
        {
          contributionId: 2,
          criterionId: 103,
          criterionKey: 'demo-1-3',
          answerOptionId: 1,
          label: 'Sí, sin problemas',
          outcome: 'favorable',
        },
      ],
      userId: null,
      authorName: 'Lucía M.',
      comment:
        'El acceso por Santa Ana es completamente llano y el ascensor llega a todas las salas. Me prestaron una silla de ruedas en recepción.',
      createdAt: '2026-10-12T09:20:00Z',
      photos: [
        {
          id: 1,
          url: 'bellas-artes-entrada',
          contributionId: null,
          suggestedSlot: 'entrada',
          thumbUrl: null,
          description: null,
          createdAt: null,
        },
        {
          id: 2,
          url: 'bellas-artes-ascensor',
          contributionId: null,
          suggestedSlot: 'ascensor',
          thumbUrl: null,
          description: null,
          createdAt: null,
        },
      ],
    },
    {
      id: 9002,
      answers: [
        {
          contributionId: 3,
          criterionId: 301,
          criterionKey: 'demo-3-1',
          answerOptionId: 2,
          label: 'Sí, pero con dificultades',
          outcome: 'parcial',
        },
      ],
      userId: null,
      authorName: 'Andrés',
      comment:
        'Había pictogramas claros en la planta baja y el personal acompañó a mi padre hasta la sala de exposiciones temporales.',
      createdAt: '2026-09-28T16:05:00Z',
      photos: [],
    },
  ],
  103: [
    {
      id: 9003,
      answers: [
        {
          contributionId: 4,
          criterionId: 201,
          criterionKey: 'demo-2-1',
          answerOptionId: 1,
          label: 'Sí, sin problemas',
          outcome: 'favorable',
        },
      ],
      userId: null,
      authorName: 'Pablo',
      comment:
        'Los palcos adaptados tienen buena visibilidad. Avisad con antelación si necesitáis el bucle magnético.',
      createdAt: '2026-08-19T11:30:00Z',
      photos: [],
    },
  ],
  106: [
    {
      id: 9004,
      answers: [
        {
          contributionId: 5,
          criterionId: 101,
          criterionKey: 'demo-1-1',
          answerOptionId: 3,
          label: 'No',
          outcome: 'desfavorable',
        },
      ],
      userId: null,
      authorName: 'Nerea',
      comment:
        'Con silla de ruedas no pude entrar por la puerta principal: los dos escalones no tienen rampa. El personal ofreció ayuda, pero el acceso no es autónomo.',
      createdAt: '2026-10-20T18:10:00Z',
      photos: [
        {
          id: 3,
          url: 'ferroviario-acceso',
          contributionId: null,
          suggestedSlot: 'entrada',
          thumbUrl: null,
          description: null,
          createdAt: null,
        },
      ],
    },
  ],
  108: [
    {
      id: 9005,
      answers: [
        {
          contributionId: 6,
          criterionId: 103,
          criterionKey: 'demo-1-3',
          answerOptionId: 4,
          label: 'No lo sé',
          outcome: 'sin_dato',
        },
      ],
      userId: null,
      authorName: 'Marta',
      comment:
        'La terraza y la planta baja son cómodas. Para el baño adaptado hay que pedir la llave en la barra.',
      createdAt: '2026-10-03T20:40:00Z',
      photos: [
        {
          id: 4,
          url: 'la-cupula-barra',
          contributionId: null,
          suggestedSlot: 'otra',
          thumbUrl: null,
          description: null,
          createdAt: null,
        },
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
    submissionsTotal: SUBMISSIONS[Number(place.id)]?.length ?? 0,
    hasMySubmission: false,
    mySubmission: null,
  };
}

export function demoDetailById(id: string | number): PlaceDetail | null {
  const place = findDemoPlace(id);
  return place ? demoPlaceDetail(place) : null;
}

/** Criterios del catálogo de ejemplo para «Más filtros», sin pedir nada al servidor. */
export function demoCriteriaCatalog(): readonly { token: string; label: string }[] {
  const labels = new Map(
    DEMO_PLACES.flatMap((item) => item.dimensions)
      .flatMap((item) => item.criteria)
      .map((item) => [item.key, item.shortLabel] as const),
  );
  return [...labels].map(([token, label]) => ({ token, label }));
}
