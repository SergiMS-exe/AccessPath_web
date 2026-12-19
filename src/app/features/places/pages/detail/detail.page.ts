import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';

import { PlaceDetailStore } from '../../data-access/place-detail.store';
import { findDemoPlace } from '../../data-access/demo-places';
import { SavedStore } from '../../../saved';
import { ToastService } from '../../../../core/ui/toast.service';
import { Button } from '../../../../shared/ui/button/button';
import { Icon } from '../../../../shared/ui/icon/icon';
import { Modal } from '../../../../shared/ui/modal/modal';
import { delayedLoading } from '../../../../shared/ui/skeleton/loading-state';
import { Skeleton } from '../../../../shared/ui/skeleton/skeleton';
import { EmptyState } from '../../../../shared/ui/empty-state/empty-state';
import { CategoryChip } from '../../components/category-chip';
import { PhotoGallery } from '../../components/photo-gallery';
import { PhotoLightbox } from '../../components/photo-lightbox';
import { SubmissionCard } from '../../components/submission-card';
import { AccessibilityDetailModal } from '../../components/accessibility-detail-modal';
import {
  ACCESSIBILITY_STATE_META,
  type DimensionScore,
  type PlaceSubmission,
} from '../../domain/accessibility.models';
import { shortDate } from '../../../../shared/domain/format';
import type { Place } from '../../domain/place.model';

const COLLAPSED_THRESHOLD = 4;

/**
 * Detalle de un lugar. Réplica 1:1 de `PlaceDetailScreen.kt`: galería,
 * dirección copiable, mini-semáforo por dimensión, descripción, acciones y
 * "Qué cuenta la gente". Añade guardar en la cabecera (función web).
 */
@Component({
  selector: 'app-place-detail-page',
  imports: [
    RouterLink,
    Button,
    Icon,
    Modal,
    Skeleton,
    EmptyState,
    CategoryChip,
    PhotoGallery,
    PhotoLightbox,
    SubmissionCard,
    AccessibilityDetailModal,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="min-h-[100dvh] bg-canvas lg:min-h-0">
      <p class="sr-only" role="status" aria-live="polite" aria-atomic="true">
        {{ loadingStatus() }}
      </p>
      <!-- Cabecera móvil 1:1 con la app -->
      <header
        class="sticky top-0 z-20 flex items-center gap-1 bg-canvas/95 px-2 py-2 pt-safe backdrop-blur lg:hidden"
      >
        <button
          type="button"
          class="grid size-11 flex-none place-items-center rounded-full text-icon hover:bg-surface-variant"
          aria-label="Volver"
          (click)="back()"
        >
          <app-icon name="arrow_back" [size]="24" />
        </button>
        <h1 class="min-w-0 flex-1 truncate text-[20px] font-bold text-ink">{{ title() }}</h1>
        <button
          type="button"
          class="grid size-11 flex-none place-items-center rounded-full"
          [class.text-primary]="saved()"
          [class.text-icon]="!saved()"
          [attr.aria-label]="saved() ? 'Quitar de sitios guardados' : 'Guardar sitio'"
          [attr.aria-pressed]="saved()"
          (click)="toggleSaved()"
        >
          <app-icon [name]="saved() ? 'bookmark' : 'bookmark_border'" [size]="24" />
        </button>
      </header>

      <div
        class="mx-auto w-full max-w-[920px] px-4 pb-12 lg:px-8 lg:py-8"
        [attr.aria-busy]="(store.loading() && !detail()) || loadingSkeleton() ? 'true' : 'false'"
      >
        <!-- Cabecera de escritorio -->
        <div class="mb-5 hidden items-center justify-between gap-4 lg:flex">
          <a
            routerLink="/mapa"
            class="inline-flex min-h-10 items-center gap-2 rounded-xl px-3 text-[13px] font-medium text-ink-2 hover:bg-surface-variant"
          >
            <app-icon name="arrow_back" [size]="19" /> Volver al mapa
          </a>
          <button
            type="button"
            class="inline-flex min-h-10 items-center gap-2 rounded-xl border px-4 text-[13px] font-semibold transition-colors"
            [class]="
              saved()
                ? 'border-primary/40 bg-primary/10 text-primary'
                : 'border-line text-ink-2 hover:bg-surface-variant'
            "
            [attr.aria-pressed]="saved()"
            (click)="toggleSaved()"
          >
            <app-icon [name]="saved() ? 'bookmark' : 'bookmark_border'" [size]="19" />
            {{ saved() ? 'Guardado' : 'Guardar sitio' }}
          </button>
        </div>

        @if (loadingSkeleton() || (store.loading() && !detail())) {
          <div
            class="transition-opacity duration-150"
            [class.opacity-0]="!loadingSkeleton()"
            [class.ap-skeleton-group]="loadingSkeleton()"
            aria-hidden="true"
          >
            <div class="hidden pb-5 lg:block">
              <div class="flex flex-wrap items-center gap-2">
                <app-skeleton class="h-6 w-24 rounded-full"></app-skeleton>
                <app-skeleton class="h-6 w-28 rounded-full"></app-skeleton>
              </div>
              <app-skeleton class="mt-3 h-9 w-2/3 rounded-xl"></app-skeleton>
            </div>

            <app-skeleton class="h-[210px] w-full rounded-[20px]"></app-skeleton>
            <div class="mt-2 flex gap-2">
              @for (thumb of [1, 2, 3, 4]; track thumb) {
                <app-skeleton class="size-[84px] flex-none rounded-[14px]"></app-skeleton>
              }
            </div>

            <div class="mt-3 flex items-center gap-3 rounded-2xl bg-surface-variant px-4 py-3.5">
              <app-skeleton class="h-3.5 w-2/3 rounded-md"></app-skeleton>
            </div>

            <div class="mt-3 rounded-2xl bg-surface px-4 py-3.5 shadow-e1">
              <div class="flex flex-wrap gap-x-4 gap-y-2">
                @for (item of [1, 2, 3]; track item) {
                  <div class="flex items-center gap-1.5">
                    <app-skeleton class="size-2.5 rounded-full"></app-skeleton>
                    <app-skeleton class="h-3 w-20 rounded-md"></app-skeleton>
                    <app-skeleton class="h-3 w-14 rounded-md"></app-skeleton>
                  </div>
                }
              </div>
              <app-skeleton class="mt-4 h-10 w-full rounded-lg"></app-skeleton>
            </div>

            <div class="mt-3 rounded-2xl bg-surface px-4 py-3.5 shadow-e1">
              <app-skeleton class="h-3 w-full rounded-md"></app-skeleton>
              <app-skeleton class="mt-2 h-3 w-4/5 rounded-md"></app-skeleton>
            </div>

            <app-skeleton class="mt-4 h-14 w-full rounded-2xl"></app-skeleton>

            <div class="mt-6">
              <app-skeleton class="h-5 w-44 rounded-md"></app-skeleton>
              <div class="mt-3 flex flex-col gap-3">
                @for (card of [1, 2]; track card) {
                  <div class="rounded-2xl bg-surface p-4 shadow-e1">
                    <div class="flex items-center gap-3">
                      <app-skeleton class="size-10 flex-none rounded-full"></app-skeleton>
                      <div class="space-y-1.5">
                        <app-skeleton class="h-4 w-32 rounded-md"></app-skeleton>
                        <app-skeleton class="h-3 w-20 rounded-md"></app-skeleton>
                      </div>
                    </div>
                    <div class="mt-3 space-y-2">
                      <app-skeleton class="h-3.5 w-full rounded-md"></app-skeleton>
                      <app-skeleton class="h-3.5 w-5/6 rounded-md"></app-skeleton>
                    </div>
                    @if (card === 1) {
                      <div class="mt-3 flex gap-2">
                        <app-skeleton class="size-[72px] flex-none rounded-xl"></app-skeleton>
                        <app-skeleton class="size-[72px] flex-none rounded-xl"></app-skeleton>
                      </div>
                    }
                  </div>
                }
              </div>
            </div>
          </div>
        } @else if (store.error() && !detail()) {
          <div class="py-10">
            <app-empty-state
              icon="cloud_off"
              title="No se pudo cargar el lugar"
              [description]="store.error()"
            >
              <a
                routerLink="/mapa"
                class="mt-2 rounded-xl bg-primary px-4 py-2.5 text-[13px] font-semibold text-on-primary"
                >Volver al mapa</a
              >
            </app-empty-state>
          </div>
        } @else if (detail(); as place) {
          <div class="animate-page-up">
            <div class="hidden pb-5 lg:block">
              <div class="flex flex-wrap items-center gap-2">
                <app-category-chip [category]="category()" />
                @if (store.demoMode()) {
                  <span
                    class="rounded-full bg-warning/15 px-2.5 py-1 text-[10px] font-bold uppercase text-warning"
                  >
                    Datos de ejemplo
                  </span>
                }
              </div>
              <h1 class="mt-2 text-[30px] font-bold leading-tight tracking-tight text-ink">
                {{ place.name }}
              </h1>
            </div>

            <app-photo-gallery
              [photos]="photos()"
              (photoClick)="lightboxIndex.set($event)"
              (addPhoto)="contributeTo('foto')"
            />

            <div class="mt-3">
              <button
                type="button"
                class="flex w-full items-center gap-3 rounded-2xl bg-surface-variant px-4 py-3.5 text-left transition-colors hover:bg-line"
                aria-label="Copiar dirección"
                (click)="copyAddress()"
              >
                <span class="min-w-0 flex-1 text-[13px] leading-relaxed text-ink">{{
                  place.address || 'Dirección no disponible'
                }}</span>
                <app-icon name="content_copy" [size]="18" class="text-icon" />
              </button>
            </div>

            <!-- Mini semáforo -->
            <section
              class="mt-3 rounded-2xl bg-surface px-4 py-3.5 shadow-e1"
              aria-label="Accesibilidad"
            >
              @if (store.loading() && dimensions().length === 0) {
                <p class="text-[12px] text-ink-3">Cargando accesibilidad…</p>
              } @else if (withData().length === 0) {
                <div class="flex items-center gap-2">
                  <span class="size-2.5 rounded-full bg-access-grey"></span>
                  <p class="text-[13px] font-semibold text-ink">Sin datos aún</p>
                </div>
              } @else {
                <div class="flex flex-wrap gap-x-4 gap-y-2">
                  @for (dimension of visibleDimensions(); track dimension.dimensionId) {
                    <div class="flex items-center gap-1.5">
                      <span class="size-2.5 rounded-full" [class]="dimensionDot(dimension)"></span>
                      <span class="text-[13px] font-semibold text-ink">{{ dimension.name }}</span>
                      <span class="text-[12px]" [class]="dimensionText(dimension)">{{
                        dimensionLabel(dimension)
                      }}</span>
                      @if (dimension.nContributions > 0) {
                        <span class="text-[12px] text-ink-3"
                          >· {{ dimension.nContributions }}
                          {{ dimension.nContributions === 1 ? 'valoración' : 'valoraciones' }}</span
                        >
                      }
                    </div>
                  }
                </div>

                @if (collapsible()) {
                  <button
                    type="button"
                    class="mt-1 min-h-10 w-full rounded-lg text-[13px] font-semibold text-primary hover:bg-primary/6"
                    (click)="expanded.set(!expanded())"
                  >
                    {{ expanded() ? 'Ver menos' : 'Ver más (' + hiddenCount() + ')' }}
                  </button>
                }
              }

              <button
                type="button"
                class="mt-1 flex min-h-10 w-full items-center justify-center gap-1 rounded-lg text-[13px] font-semibold disabled:opacity-50"
                [class.text-primary]="!store.loading() && dimensions().length > 0"
                [class.text-ink-3]="store.loading() || dimensions().length === 0"
                [disabled]="store.loading() || dimensions().length === 0"
                (click)="showAccessibility.set(true)"
              >
                Ver detalle
                <app-icon name="expand_more" [size]="18" />
              </button>
            </section>

            @if ((place.description ?? '').trim()) {
              <section class="mt-3 rounded-2xl bg-surface px-4 py-3.5 shadow-e1">
                <p class="text-[13px] leading-relaxed text-ink-2">{{ place.description }}</p>
              </section>
            }

            <div class="mt-4">
              @if (store.mySubmission(); as mine) {
                <button
                  type="button"
                  class="flex w-full items-center gap-3 rounded-2xl bg-surface px-4 py-3.5 text-left shadow-e1"
                  (click)="showMySubmission.set(true)"
                >
                  <app-icon name="check" [size]="20" class="text-success" />
                  <span class="min-w-0 flex-1">
                    <span class="block text-[14px] font-semibold text-ink">Tu valoración</span>
                    <span class="block text-[12px] text-ink-3">{{ mySummary(mine) }}</span>
                  </span>
                  <span class="text-[13px] font-semibold text-primary">Ver detalle</span>
                </button>

                <div class="mt-2.5">
                  <app-button size="lg" [block]="true" icon="rate_review" (click)="contribute()"
                    >Continuar valorando</app-button
                  >
                </div>
                <div class="mt-2.5">
                  <app-button
                    size="lg"
                    variant="outlined"
                    [block]="true"
                    icon="edit"
                    (click)="showMySubmission.set(true)"
                    >Mis contribuciones</app-button
                  >
                </div>
              } @else {
                <app-button
                  size="lg"
                  [block]="true"
                  icon="rate_review"
                  [disabled]="store.loading()"
                  (click)="contribute()"
                  >Quiero valorar</app-button
                >
              }
            </div>

            <section class="mt-6" aria-labelledby="submissions-title">
              <h2 id="submissions-title" class="text-[16px] font-bold text-ink">
                Qué cuenta la gente
                @if (submissions().length > 0) {
                  ({{ submissions().length }})
                }
              </h2>

              <div class="mt-3 flex flex-col gap-3">
                @if (store.loading()) {
                  <div class="ap-skeleton-group flex flex-col gap-3" aria-hidden="true">
                    @for (card of [1, 2]; track card) {
                      <div class="rounded-2xl bg-surface p-4 shadow-e1">
                        <div class="flex items-center gap-3">
                          <app-skeleton class="size-10 flex-none rounded-full"></app-skeleton>
                          <div class="space-y-1.5">
                            <app-skeleton class="h-4 w-32 rounded-md"></app-skeleton>
                            <app-skeleton class="h-3 w-20 rounded-md"></app-skeleton>
                          </div>
                        </div>
                        <div class="mt-3 space-y-2">
                          <app-skeleton class="h-3.5 w-full rounded-md"></app-skeleton>
                          <app-skeleton class="h-3.5 w-5/6 rounded-md"></app-skeleton>
                        </div>
                      </div>
                    }
                  </div>
                } @else if (submissions().length === 0) {
                  <button
                    type="button"
                    class="flex w-full flex-col items-center gap-2 rounded-2xl bg-surface-variant px-6 py-9 text-center transition-colors hover:bg-line"
                    aria-label="Añadir un comentario"
                    (click)="contributeTo('comentario')"
                  >
                    <span
                      class="grid size-14 place-items-center rounded-full bg-surface text-ink-3 shadow-e1"
                    >
                      <app-icon name="forum" [size]="26" />
                    </span>
                    <span class="text-[16px] font-semibold text-ink">
                      Aún nadie ha contado nada
                    </span>
                    <span class="max-w-sm text-[13px] leading-relaxed text-ink-3">
                      Sé la primera persona en valorar la accesibilidad de este sitio.
                    </span>
                    <span
                      class="mt-1 inline-flex items-center gap-1.5 text-[13px] font-semibold text-primary"
                    >
                      <app-icon name="edit" [size]="16" /> Toca para añadir un comentario
                    </span>
                  </button>
                } @else {
                  <button
                    type="button"
                    class="flex w-full items-center gap-3 rounded-2xl bg-surface px-4 py-3.5 text-left shadow-e1 transition-shadow hover:shadow-e2"
                    aria-label="Añadir un comentario"
                    (click)="contributeTo('comentario')"
                  >
                    <span
                      class="grid size-10 flex-none place-items-center rounded-xl bg-primary/10 text-primary"
                    >
                      <app-icon name="edit" [size]="20" />
                    </span>
                    <span class="min-w-0 flex-1">
                      <span class="block text-[14px] font-semibold text-ink">
                        Añade tu comentario
                      </span>
                      <span class="block text-[12px] text-ink-3">
                        ¿Has estado aquí? Cuenta tu experiencia. Es opcional.
                      </span>
                    </span>
                    <app-icon name="chevron_right" [size]="18" class="text-ink-3" />
                  </button>
                  @for (submission of submissions(); track submission.id) {
                    <app-submission-card
                      [submission]="submission"
                      (photoClick)="openPhoto($event)"
                    />
                  }
                }
              </div>
            </section>
          </div>
        }

        <app-photo-lightbox
          [photos]="photos()"
          [index]="lightboxIndex()"
          (indexChange)="lightboxIndex.set($event)"
          (close)="lightboxIndex.set(null)"
        />

        <app-accessibility-detail-modal
          [open]="showAccessibility()"
          [dimensions]="dimensions()"
          [userNeeds]="store.userNeeds()"
          (dismiss)="showAccessibility.set(false)"
        />

        <app-modal
          [open]="showMySubmission() && !!store.mySubmission()"
          title="Tus contribuciones"
          (dismiss)="showMySubmission.set(false)"
        >
          @if (store.mySubmission(); as mine) {
            <div class="rounded-2xl bg-surface p-4 shadow-e1">
              @if (mine.createdAt) {
                <p class="text-[12px] text-ink-3">Publicada el {{ shortDate(mine.createdAt) }}</p>
              }
              @if (mine.photos.length > 0) {
                <p class="mt-2 flex items-center gap-1.5 text-[13px] text-ink-2">
                  <app-icon name="photo_camera" [size]="16" />
                  {{ mine.photos.length }} foto{{ mine.photos.length === 1 ? '' : 's' }}
                </p>
              }
              <p class="mt-2 text-[13px] leading-relaxed text-ink">
                {{ mine.comment || 'Sin comentario escrito.' }}
              </p>
            </div>
            <div class="mt-3 grid grid-cols-2 gap-2">
              <app-button variant="outlined" icon="edit" (click)="contributeFromModal('comentario')">
                Comentario
              </app-button>
              <app-button
                variant="outlined"
                icon="photo_camera"
                (click)="contributeFromModal('foto')"
              >
                Foto
              </app-button>
            </div>
            <p class="mt-3 text-[12px] leading-relaxed text-ink-3">
              Puedes añadir o editar tu comentario y tus fotos por separado. También puedes
              continuar valorando los aspectos de accesibilidad.
            </p>
            <div class="mt-4">
              <app-button size="lg" [block]="true" icon="rate_review" (click)="continueFromModal()"
                >Continuar valorando</app-button
              >
            </div>
          }
        </app-modal>
      </div>
    </div>
  `,
})
export class PlaceDetailPage {
  protected readonly store = inject(PlaceDetailStore);
  private readonly savedStore = inject(SavedStore);
  private readonly toasts = inject(ToastService);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);

  protected readonly placeId = this.route.snapshot.paramMap.get('id') ?? '';
  protected readonly lightboxIndex = signal<number | null>(null);
  protected readonly showAccessibility = signal(false);
  protected readonly showMySubmission = signal(false);
  protected readonly expanded = signal(false);

  protected readonly detail = this.store.detail;
  protected readonly submissions = this.store.submissions;
  protected readonly photos = this.store.photos;
  protected readonly shortDate = shortDate;
  protected readonly loadingSkeleton = delayedLoading(
    () => this.store.loading() && !this.store.detail(),
  );
  protected readonly loadingStatus = computed(() => {
    if ((this.store.loading() && !this.store.detail()) || this.loadingSkeleton()) {
      return 'Cargando lugar…';
    }
    if (this.store.error() && !this.store.detail()) {
      return 'No se pudo cargar el lugar';
    }
    return this.store.detail() ? 'Detalle del lugar cargado' : '';
  });
  protected readonly saved = computed(() => this.savedStore.isSaved(this.placeId));
  protected readonly dimensions = computed<readonly DimensionScore[]>(
    () => this.store.detail()?.accessibility.dimensions ?? [],
  );
  protected readonly withData = computed(() =>
    this.dimensions().filter((dimension) => dimension.state !== 'no_data'),
  );
  protected readonly collapsible = computed(() => this.withData().length > COLLAPSED_THRESHOLD);
  protected readonly visibleDimensions = computed(() =>
    this.expanded() ? this.withData() : this.withData().slice(0, COLLAPSED_THRESHOLD),
  );
  protected readonly hiddenCount = computed(
    () => this.withData().length - this.visibleDimensions().length,
  );
  protected readonly title = computed(() => this.store.detail()?.name ?? 'Detalle del lugar');
  protected readonly category = computed(
    () => findDemoPlace(this.placeId)?.category ?? ('other' as const),
  );

  constructor() {
    this.store.reset();
    void this.store.load(this.placeId);
  }

  protected back(): void {
    if (window.history.length > 1) {
      window.history.back();
    } else {
      void this.router.navigateByUrl('/mapa');
    }
  }

  protected async toggleSaved(): Promise<void> {
    const place = this.asPlace();
    if (!place) {
      return;
    }
    const nowSaved = await this.savedStore.toggle(place);
    this.toasts.show(nowSaved ? 'Guardado en tus sitios.' : 'Quitado de tus sitios.');
  }

  protected copyAddress(): void {
    const address = this.store.detail()?.address;
    if (!address) {
      return;
    }
    if (!navigator.clipboard) {
      this.toasts.error('Tu navegador no permite copiar al portapapeles.');
      return;
    }
    navigator.clipboard.writeText(address).then(
      () => this.toasts.show('Dirección copiada'),
      () => this.toasts.error('No se pudo copiar la dirección'),
    );
  }

  protected contribute(): void {
    void this.router.navigate(['/lugares', this.placeId, 'valorar']);
  }

  protected contributeTo(section: 'comentario' | 'foto'): void {
    void this.router.navigate(['/lugares', this.placeId, 'valorar'], {
      queryParams: { seccion: section },
    });
  }

  protected contributeFromModal(section: 'comentario' | 'foto'): void {
    this.showMySubmission.set(false);
    this.contributeTo(section);
  }

  protected continueFromModal(): void {
    this.showMySubmission.set(false);
    this.contribute();
  }

  protected openPhoto(url: string): void {
    const index = this.photos().indexOf(url);
    if (index >= 0) {
      this.lightboxIndex.set(index);
    }
  }

  protected dimensionDot(dimension: DimensionScore): string {
    return ACCESSIBILITY_STATE_META[dimension.state].dotClass;
  }

  protected dimensionText(dimension: DimensionScore): string {
    return ACCESSIBILITY_STATE_META[dimension.state].textClass;
  }

  protected dimensionLabel(dimension: DimensionScore): string {
    return ACCESSIBILITY_STATE_META[dimension.state].label;
  }

  protected mySummary(submission: PlaceSubmission): string {
    const parts: string[] = [];
    if (submission.createdAt) {
      parts.push(`publicada el ${shortDate(submission.createdAt)}`);
    }
    if (submission.photos.length > 0) {
      parts.push(`${submission.photos.length} foto${submission.photos.length === 1 ? '' : 's'}`);
    }
    if (submission.comment?.trim()) {
      parts.push('con comentario');
    }
    return parts.join(' · ');
  }

  private asPlace(): Place | null {
    const detail = this.store.detail();
    if (!detail) {
      return null;
    }
    return {
      id: String(detail.id),
      name: detail.name,
      address: detail.address,
      latitude: detail.latitude,
      longitude: detail.longitude,
      category: findDemoPlace(detail.id)?.category ?? 'other',
      imageUrl: null,
      description: detail.description,
      overallState: detail.accessibility.overallState,
      dimensions: detail.accessibility.dimensions,
    };
  }
}
