import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';

import { Icon } from '../../../shared/ui/icon/icon';
import type { GalleryPhoto } from '../domain/accessibility.models';
import { photoAltText } from '../domain/photo-labels';
import { PhotoPlaceholder } from './photo-placeholder';

/**
 * Galería del detalle: foto principal 210 px + tira de miniaturas, igual que
 * `PhotoGallery` de la app móvil. Sin fotos → tarjeta neutra tocable que abre
 * la aportación de foto.
 */
@Component({
  selector: 'app-photo-gallery',
  imports: [Icon, PhotoPlaceholder],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (photos().length === 0) {
      <button
        type="button"
        class="flex w-full flex-col items-center gap-2 rounded-[20px] bg-surface-variant px-4 py-7 transition-colors hover:bg-line"
        aria-label="Añadir una foto"
        (click)="addPhoto.emit()"
      >
        <app-icon name="image" [size]="32" class="text-ink-3" />
        <span class="text-[13px] text-ink-3">Aún no hay fotos de este sitio</span>
        <span class="inline-flex items-center gap-1.5 text-[13px] font-semibold text-primary">
          <app-icon name="photo_camera" [size]="16" />
          Toca para añadir una foto
        </span>
      </button>
    } @else {
      <div class="flex flex-col gap-2">
        <button
          type="button"
          class="relative block h-[210px] w-full overflow-hidden rounded-[20px]"
          [attr.aria-label]="'Abrir foto 1 de ' + photos().length + ': ' + altFor(photos()[0])"
          (click)="photoClick.emit(0)"
        >
          <app-photo-placeholder [seed]="photos()[0].url" [alt]="altFor(photos()[0])" />

          <span
            class="absolute bottom-3 right-3 inline-flex items-center gap-1.5 rounded-full bg-black/70 px-2.5 py-1 text-[12px] font-semibold text-white"
          >
            <app-icon name="photo_camera" [size]="15" />
            {{ photos().length }} foto{{ photos().length === 1 ? '' : 's' }}
          </span>
        </button>

        <!-- Carrusel horizontal: resto de fotos + tarjeta final para añadir una -->
        <div class="flex gap-2 overflow-x-auto pb-1">
          @for (photo of photos().slice(1); track photo.id; let index = $index) {
            <button
              type="button"
              class="size-[84px] flex-none overflow-hidden rounded-[14px]"
              [attr.aria-label]="
                'Abrir foto ' + (index + 2) + ' de ' + photos().length + ': ' + altFor(photo)
              "
              (click)="photoClick.emit(index + 1)"
            >
              <app-photo-placeholder [seed]="photo.thumbUrl || photo.url" [alt]="altFor(photo)" />
            </button>
          }
          <button
            type="button"
            class="flex size-[84px] flex-none flex-col items-center justify-center gap-1 rounded-[14px] border border-dashed border-primary/60 bg-surface-variant px-1 text-primary transition-colors hover:bg-surface-variant"
            aria-label="Añadir una foto"
            (click)="addPhoto.emit()"
          >
            <app-icon name="photo_camera" [size]="18" />
            <span class="text-center text-[10px] font-semibold leading-tight">Añadir foto</span>
          </button>
        </div>
      </div>
    }
  `,
})
export class PhotoGallery {
  readonly photos = input<readonly GalleryPhoto[]>([]);
  readonly photoClick = output<number>();
  readonly addPhoto = output<void>();

  protected altFor(photo: GalleryPhoto): string {
    return photoAltText(photo);
  }
}
