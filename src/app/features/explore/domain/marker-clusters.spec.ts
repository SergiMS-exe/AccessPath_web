import { CLUSTER_MAX_ZOOM, clusterMarkers } from './marker-clusters';

const place = (id: number, latitude: number, longitude: number) => ({ id, latitude, longitude });

const oviedo = [place(1, 43.3614, -5.8494), place(2, 43.3616, -5.8496), place(3, 43.3612, -5.8491)];
const gijon = place(4, 43.5322, -5.6611);

describe('clusterMarkers', () => {
  const sizes = (zoom: number, items = [...oviedo, gijon]) =>
    clusterMarkers(items, zoom).map((cluster) => cluster.items.length);

  it('al alejar junta los sitios cercanos y deja sueltos los lejanos', () => {
    expect(sizes(12)).toEqual([3, 1]);
    expect(sizes(5)).toEqual([4]);
  });

  it('desde el zoom máximo de agrupación no junta nada', () => {
    expect(sizes(CLUSTER_MAX_ZOOM)).toEqual([1, 1, 1, 1]);
    expect(sizes(CLUSTER_MAX_ZOOM, [oviedo[0], oviedo[0]])).toEqual([1, 1]);
  });

  it('coloca el grupo en el centro de sus sitios', () => {
    const [cluster] = clusterMarkers(oviedo, 12);
    expect(cluster.latitude).toBeCloseTo(43.3614, 4);
    expect(cluster.longitude).toBeCloseTo(-5.84937, 4);
  });
});
