import { ChangeDetectionStrategy, Component, ElementRef, inject, input, output, signal, viewChild } from '@angular/core';

import { formatPhotoSize } from '../../../shared/domain/format';
import { Button } from '../../../shared/ui/button/button';
import { Icon } from '../../../shared/ui/icon/icon';

interface SelectedPhoto {
  readonly base64: string;
  readonly sizeBytes: number;
  readonly previewUrl: string;
}

const MAX_PHOTO_DIMENSION = 1600;
const JPEG_QUALITY = 0.8;

/**
 * Pantalla propia de foto opcional, equivalente a `PhotoDetailScreen` de la
 * app movil. Redimensiona la imagen en el navegador (max. 1600 px, JPEG 80 %)
 * y la envia en base64 al backend.
 */
@Component({
  selector: 'app-photo-detail',
  imports: [Button, Icon],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="mx-auto w-full max-w-2xl px-4 pb-10 pt-safe lg:px-6 lg:py-8">
      <header class="flex items-center gap-2 py-2">
        <button
          type="button"
          class="grid size-11 flex-none place-items-center rounded-full text-icon hover:bg-surface-variant"
          aria-label="Volver a valorar"
          (click)="back.emit()"
        >
          <app-icon name="arrow_back" [size]="20" />
        </button>
        <h1 class="min-w-0 flex-1 truncate text-[20px] font-semibold text-ink">Foto (opcional)</h1>
      </header>

      @if (placeName()) {
        <p class="truncate text-[13px] text-ink-3">{{ placeName() }}</p>
      }

      <p class="mt-3 text-[14px] leading-relaxed text-ink-2">
        Una foto ayuda a ver la entrada, el baño o la rampa. Elige una imagen de tu dispositivo.
        Este paso es opcional.
      </p>

      <div class="mt-4 flex flex-col gap-3">
        @if (saved()) {
          <div class="flex items-center gap-2 rounded-2xl bg-surface-variant px-4 py-4">
            <app-icon name="check" [size]="18" class="text-success" />
            <p class="text-[13px] font-semibold text-ink">Foto guardada</p>
          </div>
        }

        <input
          #fileInput
          type="file"
          accept="image/*"
          class="hidden"
          aria-hidden="true"
          tabindex="-1"
          (change)="onFileSelected($event)"
        />

        @if (selected(); as photo) {
          <div class="flex items-center gap-3 rounded-2xl bg-surface-variant p-3">
            <img
              [src]="photo.previewUrl"
              alt="Vista previa de la foto seleccionada"
              class="size-[76px] flex-none rounded-xl object-cover"
            />
            <div class="min-w-0 flex-1">
              <p class="text-[14px] font-semibold text-ink">Foto seleccionada</p>
              <p class="text-[12px] text-ink-2">
                {{ formatSize(photo.sizeBytes) }}
                {{ saved() ? ' · guardada' : ' · lista para guardar' }}
              </p>
            </div>
            @if (!saved()) {
              <button
                type="button"
                class="grid size-11 flex-none place-items-center rounded-full text-icon hover:bg-line disabled:opacity-50"
                aria-label="Quitar foto"
                [disabled]="saving()"
                (click)="remove()"
              >
                <app-icon name="close" [size]="18" />
              </button>
            }
          </div>

          @if (!saved()) {
            <app-button
              size="lg"
              [block]="true"
              [loading]="saving()"
              [disabled]="saving() || processing()"
              (click)="save.emit(photo.base64)"
            >
              Guardar foto
            </app-button>
          }

          <button
            type="button"
            class="min-h-12 w-full rounded-xl text-[14px] font-semibold text-primary hover:bg-surface-variant disabled:opacity-50"
            [disabled]="saving() || processing()"
            (click)="pick()"
          >
            {{ saved() ? 'Elegir otra foto' : 'Cambiar foto' }}
          </button>
        } @else {
          <button
            type="button"
            class="flex min-h-14 w-full items-center justify-center gap-2 rounded-2xl border border-line px-5 text-[15px] font-semibold text-primary transition-colors hover:bg-surface-variant disabled:opacity-50"
            [disabled]="saving() || processing()"
            (click)="pick()"
          >
            <app-icon name="photo_camera" [size]="20" />
            {{ processing() ? 'Preparando foto…' : 'Elegir una foto' }}
          </button>
        }

        @if (localError() ?? error(); as message) {
          <p class="rounded-xl bg-error/10 px-4 py-2.5 text-[13px] text-error" role="alert">
            {{ message }}
          </p>
        }

        @if (!saved() && selected()) {
          <p class="text-[12px] text-ink-3">
            Si vuelves a valorar sin guardar, se descartará la foto elegida.
          </p>
        }

        <button
          type="button"
          class="min-h-14 w-full rounded-xl text-[14px] font-semibold text-primary hover:bg-surface-variant disabled:opacity-50"
          [disabled]="saving()"
          (click)="back.emit()"
        >
          Volver a valorar
        </button>
      </div>
    </div>
  `,
})
export class PhotoDetail {
  private readonly fileInput = viewChild.required<ElementRef<HTMLInputElement>>('fileInput');

  readonly placeName = input('');
  readonly saved = input(false);
  readonly saving = input(false);
  readonly error = input<string | null>(null);
  readonly save = output<string>();
  readonly edited = output<void>();
  readonly back = output<void>();

  protected readonly selected = signal<SelectedPhoto | null>(null);
  protected readonly processing = signal(false);
  protected readonly localError = signal<string | null>(null);
  protected readonly formatSize = formatPhotoSize;

  protected pick(): void {
    this.localError.set(null);
    this.fileInput().nativeElement.click();
  }

  protected remove(): void {
    this.selected.set(null);
    this.localError.set(null);
    this.edited.emit();
  }

  protected async onFileSelected(event: Event): Promise<void> {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    input.value = '';
    if (!file) {
      return;
    }
    this.localError.set(null);
    this.processing.set(true);
    try {
      const photo = await processPhoto(file);
      this.selected.set(photo);
      this.edited.emit();
    } catch (error) {
      this.localError.set(
        error instanceof Error ? error.message : 'No se pudo leer la imagen. Prueba con otra.',
      );
    } finally {
      this.processing.set(false);
    }
  }
}

async function processPhoto(file: File): Promise<SelectedPhoto> {
  if (!file.type.startsWith('image/')) {
    throw new Error('El archivo elegido no es una imagen.');
  }
  const dataUrl = await readAsDataUrl(file);
  const image = await loadImage(dataUrl);
  const scale = Math.min(1, MAX_PHOTO_DIMENSION / Math.max(image.naturalWidth, image.naturalHeight));
  const width = Math.max(1, Math.round(image.naturalWidth * scale));
  const height = Math.max(1, Math.round(image.naturalHeight * scale));

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext('2d');
  if (!context) {
    throw new Error('Tu navegador no permite procesar la imagen.');
  }
  context.drawImage(image, 0, 0, width, height);
  const previewUrl = canvas.toDataURL('image/jpeg', JPEG_QUALITY);
  const base64 = previewUrl.split(',')[1] ?? '';
  if (!base64) {
    throw new Error('No se pudo preparar la imagen.');
  }
  const sizeBytes = Math.ceil((base64.length * 3) / 4);
  return { base64, sizeBytes, previewUrl };
}

function readAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        resolve(reader.result);
      } else {
        reject(new Error('No se pudo leer la imagen.'));
      }
    };
    reader.onerror = () => reject(new Error('No se pudo leer la imagen.'));
    reader.readAsDataURL(file);
  });
}

function loadImage(dataUrl: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error('Formato de imagen no soportado.'));
    image.src = dataUrl;
  });
}
