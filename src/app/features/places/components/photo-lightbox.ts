import { ChangeDetectionStrategy, Component, computed, input, output } from '@angular/core';

import { shortDate } from '../../../shared/domain/format';
import { FocusTrap } from '../../../shared/ui/focus-trap/focus-trap';
import { Icon } from '../../../shared/ui/icon/icon';
import type { GalleryPhoto } from '../domain/accessibility.models';
import { photoAltText, photoLabelText } from '../domain/photo-labels';
import { PhotoPlaceholder } from './photo-placeholder';

/**
 * Visor a pantalla completa con navegación, contador y ficha de la foto:
 * autor, fecha y etiqueta (además de la descripción si la hay).
 */
@Component({
  selector: 'app-photo-lightbox',
  imports: [Icon, PhotoPlaceholder, FocusTrap],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    '(document:keydown.escape)': 'closeLightbox()',
    '(document:keydown.arrowright)': 'next()',
    '(document:keydown.arrowleft)': 'previous()',
  },
  template: `
    @if (index() !== null && photos().length > 0) {
      <div
        class="fixed inset-0 z-[70] flex flex-col bg-black/90 animate-fade-in"
        role="dialog"
        aria-modal="true"
        tabindex="-1"
        appFocusTrap
        aria-label="Visor de fotos"
        aria-describedby="photo-lightbox-caption"
      >
        <div class="flex items-center justify-between px-3 py-2 pt-safe">
          <button
            type="button"
            class="grid size-11 place-items-center rounded-full text-white transition-colors hover:bg-white/10"
            aria-label="Cerrar visor"
            (click)="close.emit()"
          >
            <app-icon name="close" [size]="20" />
          </button>
          <span
            class="rounded-full bg-black/70 px-3 py-1.5 text-[12px] font-semibold text-white"
            aria-live="polite"
          >
            {{ current() + 1 }} / {{ photos().length }}
          </span>
        </div>

        <div class="relative flex min-h-0 flex-1 items-center justify-center px-6">
          @if (current() > 0) {
            <button
              type="button"
              class="absolute left-3 z-10 grid size-11 place-items-center rounded-full bg-black/55 text-white hover:bg-black/70"
              aria-label="Foto anterior"
              (click)="previous()"
            >
              <app-icon name="chevron_left" [size]="26" />
            </button>
          }
          <div class="aspect-[0.85] max-h-full w-full max-w-xl overflow-hidden rounded-2xl">
            <app-photo-placeholder [seed]="currentPhoto()?.url ?? ''" [alt]="currentAlt()" />
          </div>
          @if (current() < photos().length - 1) {
            <button
              type="button"
              class="absolute right-3 z-10 grid size-11 place-items-center rounded-full bg-black/55 text-white hover:bg-black/70"
              aria-label="Foto siguiente"
              (click)="next()"
            >
              <app-icon name="chevron_right" [size]="26" />
            </button>
          }
        </div>

        <div
          id="photo-lightbox-caption"
          class="mx-auto w-full max-w-xl px-4 pb-5 pt-3 pb-safe text-white"
          aria-live="polite"
        >
          @if (currentPhoto(); as photo) {
            <div class="rounded-2xl bg-black/60 px-4 py-3">
              <div class="flex flex-wrap items-center gap-x-2 gap-y-1">
                @if (labelFor(photo); as label) {
                  <span
                    class="inline-flex items-center rounded-md bg-white/15 px-2 py-0.5 text-[11px] font-semibold"
                    >{{ label }}</span
                  >
                }
                @if (photo.authorName) {
                  <span class="text-[13px] font-semibold">{{ photo.authorName }}</span>
                }
                @if (photo.createdAt) {
                  <span class="text-[12px] text-white/75">· {{ shortDate(photo.createdAt) }}</span>
                }
              </div>
              @if (photo.description?.trim()) {
                <p class="mt-1.5 text-[12px] leading-relaxed text-white/85">
                  {{ photo.description }}
                </p>
              }
            </div>
          }
        </div>
      </div>
    }
  `,
})
export class PhotoLightbox {
  readonly photos = input<readonly GalleryPhoto[]>([]);
  readonly index = input<number | null>(null);
  readonly close = output<void>();
  readonly indexChange = output<number>();

  protected readonly current = computed(() =>
    Math.min(this.index() ?? 0, Math.max(0, this.photos().length - 1)),
  );
  protected readonly currentPhoto = computed<GalleryPhoto | null>(
    () => this.photos()[this.current()] ?? null,
  );
  protected readonly currentAlt = computed(() => {
    const photo = this.currentPhoto();
    return photo ? photoAltText(photo) : 'Foto';
  });

  protected readonly shortDate = shortDate;

  protected labelFor(photo: GalleryPhoto): string | null {
    return photoLabelText(photo.label);
  }

  protected closeLightbox(): void {
    if (this.index() !== null) {
      this.close.emit();
    }
  }

  protected next(): void {
    if (this.index() === null) {
      return;
    }
    if (this.current() < this.photos().length - 1) {
      this.move(this.current() + 1);
    }
  }

  protected previous(): void {
    if (this.index() === null) {
      return;
    }
    if (this.current() > 0) {
      this.move(this.current() - 1);
    }
  }

  private move(index: number): void {
    this.indexChange.emit(index);
  }
}
