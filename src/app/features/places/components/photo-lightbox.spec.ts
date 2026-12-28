import { TestBed } from '@angular/core/testing';

import type { GalleryPhoto } from '../domain/accessibility.models';
import { PhotoLightbox } from './photo-lightbox';

const PHOTO: GalleryPhoto = {
  id: 'sub-1',
  url: 'https://example.org/foto.jpg',
  thumbUrl: null,
  description: null,
  label: 'entrada',
  authorName: 'Lucía M.',
  createdAt: '2026-10-12T09:20:00Z',
  contributionId: null,
};

function setup(photos: readonly GalleryPhoto[], index: number | null) {
  TestBed.configureTestingModule({ imports: [PhotoLightbox] });
  const fixture = TestBed.createComponent(PhotoLightbox);
  fixture.componentRef.setInput('photos', photos);
  fixture.componentRef.setInput('index', index);
  fixture.detectChanges();
  return fixture;
}

describe('PhotoLightbox', () => {
  it('muestra autor, fecha y etiqueta junto a la foto', () => {
    const fixture = setup([PHOTO], 0);
    const text = (fixture.nativeElement as HTMLElement).textContent ?? '';
    expect(text).toContain('Lucía M.');
    expect(text).toContain('2026-10-12');
    expect(text).toContain('Entrada');
    expect(text).toContain('1 / 1');
  });

  it('emite el cierre y la navegación con un índice válido', () => {
    const fixture = setup(
      [PHOTO, { ...PHOTO, id: 'sub-2', url: 'https://example.org/2.jpg', label: 'aseo' }],
      0,
    );
    let closed = false;
    let nextIndex: number | null = null;
    fixture.componentInstance.close.subscribe(() => (closed = true));
    fixture.componentInstance.indexChange.subscribe((value) => (nextIndex = value));

    const host = fixture.nativeElement as HTMLElement;
    const next = host.querySelector<HTMLButtonElement>('button[aria-label="Foto siguiente"]');
    next?.click();
    expect(nextIndex).toBe(1);

    const close = host.querySelector<HTMLButtonElement>('button[aria-label="Cerrar visor"]');
    close?.click();
    expect(closed).toBe(true);
  });
});
