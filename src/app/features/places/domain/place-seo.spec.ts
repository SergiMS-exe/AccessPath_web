import { safeJsonLd } from '../../../core/seo/seo.service';
import type { PlaceDetail } from './accessibility.models';
import { buildPlaceSeo } from './place-seo';

function detail(
  overrides: Partial<PlaceDetail> = {},
  states: ('green' | 'red' | 'yellow' | 'no_data')[] = ['green'],
): PlaceDetail {
  return {
    id: 12,
    name: 'Museo de Bellas Artes',
    address: 'Calle Santa Ana 1, 33003 Oviedo',
    latitude: 43.36,
    longitude: -5.84,
    description: null,
    hasMySubmission: false,
    submissions: [],
    accessibility: {
      overallState: states[0] ?? 'no_data',
      dimensions: states.map((state, i) => ({
        id: i,
        key: 'k' + i,
        name: 'Aseos adaptados' + i,
        state,
        conflict: false,
        criteria: [],
      })),
    },
    ...overrides,
  } as unknown as PlaceDetail;
}

describe('buildPlaceSeo', () => {
  it('usa nombre, ciudad y datos reales', () => {
    const seo = buildPlaceSeo(detail(), 'https://ap.example');
    expect(seo.hasData).toBe(true);
    expect(seo.title).toContain('Museo de Bellas Artes (Oviedo)');
    expect(seo.description).toContain('Calle Santa Ana 1');
    expect(seo.description).toContain('accesible');
    expect(seo.path).toBe('/lugares/12-museo-de-bellas-artes-oviedo');
    expect(seo.jsonLd).toMatchObject({
      '@type': 'Place',
      url: 'https://ap.example/lugares/12-museo-de-bellas-artes-oviedo',
    });
  });

  it('sin datos: no hay JSON-LD y se marca como sin datos', () => {
    const seo = buildPlaceSeo(detail({}, ['no_data']), 'https://ap.example');
    expect(seo.hasData).toBe(false);
    expect(seo.jsonLd).toBeNull();
    expect(seo.description).toContain('Todavía no hay datos');
  });

  it('amarillo no se publica como característica ni se inventan estrellas', () => {
    const seo = buildPlaceSeo(detail({}, ['yellow']), 'https://ap.example');
    expect(seo.hasData).toBe(true);
    expect(seo.jsonLd).toBeNull();
    expect(JSON.stringify(seo)).not.toMatch(/aggregateRating|ratingValue|review/i);
  });
});

describe('safeJsonLd', () => {
  it('escapa contenido de usuario que intente cerrar el script', () => {
    const out = safeJsonLd({ name: '</script><script>alert(1)</script> & "x"' });
    expect(out).not.toContain('</script>');
    expect(out).not.toContain('<');
    expect(JSON.parse(out).name).toBe('</script><script>alert(1)</script> & "x"');
  });
});
