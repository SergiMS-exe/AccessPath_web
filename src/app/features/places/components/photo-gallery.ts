import { ChangeDetectionStrategy, Component, computed, input, output } from '@angular/core';

import { Icon } from '../../../shared/ui/icon/icon';
import type { GalleryPhoto } from '../domain/accessibility.models';
import { photoAltText, photoLabelText } from '../domain/photo-labels';
import { PhotoPlaceholder } from './photo-placeholder';

/**
 * Fotos de la ficha: tres miniaturas con su etiqueta. La tercera abre el visor
 * si hay más (y cualquier miniatura abre el visor en su posición). Sin fotos →
 * tarjeta neutra tocable que abre la aportación de foto.
 */
@Component({
  selector: 'app-photo-gallery',
  imports: [Icon, PhotoPlaceholder],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (photos().length === 0) {
      <button
        type="button"
        class="flex w-full flex-col items-center gap-2 rounded-[10px] bg-surface-variant px-4 py-7 transition-colors hover:bg-line"
        aria-label="Añadir una foto"
        (click)="addPhoto.emit()"
      >
        <app-icon name="image" [size]="32" class="text-ink-3" />
        <span class="text-[15px] text-ink-3">Aún no hay fotos de este sitio</span>
        <span class="inline-flex items-center gap-1.5 text-[15px] font-semibold text-primary">
          <app-icon name="photo_camera" [size]="16" />
          Toca para añadir una foto
        </span>
      </button>
    } @else {
      <section aria-label="Fotos" class="grid grid-cols-3 gap-2">
        @for (photo of visible(); track photo.id; let index = $index) {
          <button
            type="button"
            class="relative block h-24 w-full overflow-hidden rounded-[10px] lg:h-[104px]"
            [attr.aria-label]="ariaFor(photo, index)"
            (click)="photoClick.emit(index)"
          >
            <app-photo-placeholder [seed]="photo.thumbUrl || photo.url" [alt]="altFor(photo)" />
            @if (labelFor(photo); as label) {
              <span
                class="absolute bottom-1.5 left-1.5 rounded-md bg-surface/90 px-2 py-0.5 text-[15px] font-medium leading-tight text-ink shadow-e1"
              >
                {{ label }}
              </span>
            }
            @if (index === 2 && photos().length > 3) {
              <span
                class="absolute right-1.5 top-1.5 rounded-full bg-black/70 px-2 py-0.5 text-[15px] font-semibold leading-tight text-white"
                aria-hidden="true"
              >
                +{{ photos().length - 3 }}
              </span>
            }
          </button>
        }
      </section>
    }
  `,
})
export class PhotoGallery {
  readonly photos = input<readonly GalleryPhoto[]>([]);
  readonly photoClick = output<number>();
  readonly addPhoto = output<void>();

  protected readonly visible = computed(() => this.photos().slice(0, 3));

  protected altFor(photo: GalleryPhoto): string {
    return photoAltText(photo);
  }

  protected labelFor(photo: GalleryPhoto): string | null {
    return photoLabelText(photo.label);
  }

  protected ariaFor(photo: GalleryPhoto, index: number): string {
    return `Abrir foto ${index + 1} de ${this.photos().length}: ${this.altFor(photo)}`;
  }
}
