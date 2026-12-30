import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  Injector,
  PendingTasks,
  afterNextRender,
  computed,
  inject,
  signal,
  viewChildren,
} from '@angular/core';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';

import { AuthStore } from '../../../../core/auth/auth.store';
import { PlaceDetailStore } from '../../data-access/place-detail.store';
import { findDemoPlace } from '../../data-access/demo-places';
import { FitHttp } from '../../data-access/fit.http';
import { SavedStore } from '../../../saved';
import { ToastService } from '../../../../core/ui/toast.service';
import { Button } from '../../../../shared/ui/button/button';
import { Icon } from '../../../../shared/ui/icon/icon';
import { delayedLoading } from '../../../../shared/ui/skeleton/loading-state';
import { Skeleton } from '../../../../shared/ui/skeleton/skeleton';
import { EmptyState } from '../../../../shared/ui/empty-state/empty-state';
import { CategoryChip } from '../../components/category-chip';
import { AccessibilityCard } from '../../components/accessibility-card';
import { PhotoGallery } from '../../components/photo-gallery';
import { PhotoLightbox } from '../../components/photo-lightbox';
import { SubmissionCard } from '../../components/submission-card';
import { AccessibilityDetailModal } from '../../components/accessibility-detail-modal';
import type { DimensionScore, MySubmission } from '../../domain/accessibility.models';
import type { Fit } from '../../domain/fit.models';
import { APP_CONFIG } from '../../../../core/config/app-config';
import { apiErrorMessage } from '../../../../core/http/api-error';
import { useResponseStatus } from '../../../../core/seo/response-status';
import { SeoService } from '../../../../core/seo/seo.service';
import { parsePlaceId } from '../../../../shared/domain/slug';
import { buildPlaceSeo } from '../../domain/place-seo';
import type { Place } from '../../domain/place.model';

/**
 * Detalle de un lugar: ficha del sitio con tarjeta de accesibilidad, fotos y
 * comentarios. En móvil sigue el orden nombre, dirección, tarjeta, descripción,
 * comentarios, acción y fotos; en escritorio las acciones van bajo el título y
 * el contenido se reparte en dos columnas anchas.
 */
@Component({
  selector: 'app-place-detail-page',
  imports: [
    RouterLink,
    Button,
    Icon,
    Skeleton,
    EmptyState,
    CategoryChip,
    AccessibilityCard,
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
      <!-- Cabecera móvil -->
      <header
        class="sticky top-0 z-20 flex items-center justify-between bg-canvas/95 px-2 py-2 pt-safe backdrop-blur lg:hidden"
      >
        <button
          type="button"
          class="grid size-12 flex-none place-items-center rounded-xl text-icon hover:bg-surface-variant"
          aria-label="Volver"
          (click)="back()"
        >
          <app-icon name="arrow_back" [size]="24" />
        </button>
        <button
          type="button"
          class="grid size-12 flex-none place-items-center rounded-xl"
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
        class="mx-auto w-full max-w-[1080px] px-4 pb-12 lg:px-6 lg:py-12"
        [attr.aria-busy]="(store.loading() && !detail()) || loadingSkeleton() ? 'true' : 'false'"
      >
        @if (loadingSkeleton() || (store.loading() && !detail())) {
          <div
            class="transition-opacity duration-150"
            [class.opacity-0]="!loadingSkeleton()"
            [class.ap-skeleton-group]="loadingSkeleton()"
            aria-hidden="true"
          >
            <div class="hidden pb-5 lg:block">
              <app-skeleton class="h-5 w-36 rounded-md"></app-skeleton>
              <app-skeleton class="mt-4 h-10 w-2/3 rounded-xl"></app-skeleton>
              <app-skeleton class="mt-2 h-5 w-1/2 rounded-md"></app-skeleton>
              <div class="mt-5 flex flex-wrap gap-3">
                @for (action of [1, 2, 3]; track action) {
                  <app-skeleton class="h-[50px] w-40 rounded-[10px]"></app-skeleton>
                }
              </div>
            </div>

            <div class="lg:hidden">
              <app-skeleton class="h-9 w-4/5 rounded-lg"></app-skeleton>
              <app-skeleton class="mt-2 h-5 w-1/2 rounded-md"></app-skeleton>
            </div>

            <div
              class="mt-6 grid grid-cols-1 gap-y-6 min-[1150px]:grid-cols-[1.35fr_1fr] min-[1150px]:items-start min-[1150px]:gap-x-12"
            >
              <div class="order-1 min-w-0 min-[1150px]:col-start-1 min-[1150px]:row-start-1">
                <div class="rounded-[14px] bg-surface p-5">
                  <app-skeleton class="h-7 w-2/3 rounded-md"></app-skeleton>
                  <div class="mt-5 space-y-4">
                    @for (line of [1, 2]; track line) {
                      <div class="flex gap-3">
                        <app-skeleton class="mt-1 size-3 flex-none rounded-full"></app-skeleton>
                        <div class="flex-1 space-y-1.5">
                          <app-skeleton class="h-4 w-28 rounded-md"></app-skeleton>
                          <app-skeleton class="h-4 w-3/4 rounded-md"></app-skeleton>
                        </div>
                      </div>
                    }
                  </div>
                  <app-skeleton class="mt-5 h-11 w-full rounded-lg"></app-skeleton>
                </div>
              </div>

              <div
                class="order-3 min-w-0 lg:order-5 min-[1150px]:col-start-2 min-[1150px]:row-start-1 min-[1150px]:row-span-3"
              >
                <app-skeleton class="h-7 w-44 rounded-md"></app-skeleton>
                <div class="mt-5 flex flex-col gap-5">
                  @for (card of [1, 2]; track card) {
                    <div>
                      <div class="flex items-center justify-between gap-3">
                        <app-skeleton class="h-5 w-40 rounded-md"></app-skeleton>
                        <app-skeleton class="size-11 rounded-full"></app-skeleton>
                      </div>
                      <div class="mt-3 space-y-2">
                        <app-skeleton class="h-4 w-full rounded-md"></app-skeleton>
                        <app-skeleton class="h-4 w-5/6 rounded-md"></app-skeleton>
                      </div>
                    </div>
                  }
                </div>
              </div>

              <div
                class="order-5 min-w-0 lg:order-3 min-[1150px]:col-start-1 min-[1150px]:row-start-3"
              >
                <div class="grid grid-cols-3 gap-2">
                  @for (photo of [1, 2, 3]; track photo) {
                    <app-skeleton class="h-24 rounded-[10px] lg:h-[104px]"></app-skeleton>
                  }
                </div>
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
              <div class="mt-2 flex flex-wrap items-center justify-center gap-3">
                <app-button (click)="reload()">Reintentar</app-button>
                <a
                  routerLink="/mapa"
                  class="inline-flex min-h-12 items-center rounded-xl border border-line px-4 text-[15px] font-semibold text-ink"
                  >Volver al mapa</a
                >
              </div>
            </app-empty-state>
          </div>
        } @else if (detail(); as place) {
          <div class="animate-page-up">
            <div class="hidden pb-4 lg:block">
              <a
                routerLink="/mapa"
                class="inline-flex min-h-11 items-center gap-2 text-[17px] text-primary underline underline-offset-2"
              >
                <app-icon name="arrow_back" [size]="20" /> Volver al mapa
              </a>
            </div>

            <div class="hidden flex-wrap items-center gap-2 pb-2 lg:flex">
              <app-category-chip [category]="category()" />
              @if (store.demoMode()) {
                <span class="font-mono text-[15px] text-warning">Datos de ejemplo</span>
              }
            </div>

            <h1
              class="m-0 text-[30px] font-semibold leading-[1.12] tracking-tight text-ink lg:text-[38px]"
            >
              {{ place.name }}
            </h1>

            <div class="mt-2 flex flex-wrap items-center gap-x-3 gap-y-0">
              <p class="m-0 text-[17px] text-ink-2">
                {{ place.address || 'Dirección no disponible' }}
              </p>
              <a
                [href]="directionsUrl()"
                target="_blank"
                rel="noopener noreferrer"
                class="inline-flex min-h-11 items-center text-[17px] text-primary underline underline-offset-2 lg:hidden"
              >
                Cómo llegar
              </a>
              <button
                type="button"
                class="grid size-11 flex-none place-items-center rounded-xl text-icon transition-colors hover:bg-surface-variant"
                aria-label="Copiar dirección"
                (click)="copyAddress()"
              >
                <app-icon name="content_copy" [size]="18" />
              </button>
            </div>

            @if (store.demoMode()) {
              <p class="mt-1 text-[15px] text-warning lg:hidden">Datos de ejemplo</p>
            }

            <!-- Acciones de escritorio, bajo el título -->
            <div class="mt-8 hidden flex-wrap items-center gap-3 lg:flex">
              <app-button
                size="lg"
                [icon]="hasExperience() ? 'edit' : 'rate_review'"
                [disabled]="store.loading()"
                (click)="contribute()"
              >
                {{ hasExperience() ? 'Editar mi experiencia' : 'Contar mi experiencia' }}
              </app-button>
              <a
                [href]="directionsUrl()"
                target="_blank"
                rel="noopener noreferrer"
                class="inline-flex min-h-[50px] items-center justify-center rounded-[10px] border border-line-strong bg-surface px-[22px] text-[17px] font-medium text-ink transition-colors hover:bg-surface-variant"
              >
                Cómo llegar
              </a>
              <button
                type="button"
                class="inline-flex min-h-[50px] items-center justify-center gap-2 rounded-[10px] border px-[22px] text-[17px] font-medium transition-colors"
                [class]="
                  saved()
                    ? 'border-primary/40 bg-surface-variant text-ink-2'
                    : 'border-line-strong bg-surface text-ink hover:bg-surface-variant'
                "
                [attr.aria-pressed]="saved()"
                (click)="toggleSaved()"
              >
                <app-icon [name]="saved() ? 'bookmark' : 'bookmark_border'" [size]="20" />
                {{ saved() ? 'Guardado' : 'Guardar sitio' }}
              </button>
            </div>

            @if (store.mySubmission(); as mine) {
              <p class="mt-3 hidden text-[17px] text-ink-2 lg:block">{{ mySummary(mine) }}</p>
            }

            <div
              class="mt-6 grid grid-cols-1 gap-y-6 min-[1150px]:grid-cols-[1.35fr_1fr] min-[1150px]:items-start min-[1150px]:gap-x-12 lg:mt-8"
            >
              <div class="order-1 min-w-0 min-[1150px]:col-start-1 min-[1150px]:row-start-1">
                <app-accessibility-card
                  [fit]="fit()"
                  [dimensions]="dimensions()"
                  [hasSession]="hasSession()"
                  [placeId]="placeId"
                  (showDetail)="showAccessibility.set(true)"
                />
              </div>

              @if ((place.description ?? '').trim()) {
                <section
                  class="order-2 min-w-0 min-[1150px]:col-start-1 min-[1150px]:row-start-2"
                  aria-label="Descripción"
                >
                  <p class="m-0 text-[17px] leading-relaxed text-ink-2">
                    {{ place.description }}
                  </p>
                </section>
              }

              <section
                class="order-3 min-w-0 lg:order-5 min-[1150px]:col-start-2 min-[1150px]:row-start-1 min-[1150px]:row-span-3"
                aria-labelledby="submissions-title"
              >
                <h2
                  id="submissions-title"
                  class="m-0 text-[21px] font-semibold tracking-tight text-ink lg:text-[24px]"
                >
                  Comentarios
                </h2>

                <div class="mt-3 flex flex-col gap-3">
                  @if (store.loading()) {
                    <div class="ap-skeleton-group flex flex-col gap-5" aria-hidden="true">
                      @for (card of [1, 2]; track card) {
                        <div>
                          <div class="flex items-center justify-between gap-3">
                            <app-skeleton class="h-5 w-40 rounded-md"></app-skeleton>
                            <app-skeleton class="size-11 rounded-full"></app-skeleton>
                          </div>
                          <div class="mt-3 space-y-2">
                            <app-skeleton class="h-4 w-full rounded-md"></app-skeleton>
                            <app-skeleton class="h-4 w-5/6 rounded-md"></app-skeleton>
                          </div>
                        </div>
                      }
                    </div>
                  } @else if (submissions().length === 0) {
                    <button
                      type="button"
                      class="flex w-full flex-col items-center gap-2 rounded-2xl bg-surface-variant px-6 py-8 text-center transition-colors hover:bg-line"
                      aria-label="Añadir un comentario"
                      (click)="contribute()"
                    >
                      <span
                        class="grid size-14 place-items-center rounded-full bg-surface text-ink-3 shadow-e1"
                      >
                        <app-icon name="forum" [size]="26" />
                      </span>
                      <span class="text-[17px] font-semibold text-ink">
                        Aún nadie ha contado nada
                      </span>
                      <span class="max-w-sm text-[15px] leading-relaxed text-ink-3">
                        Sé la primera persona en valorar la accesibilidad de este sitio.
                      </span>
                      <span
                        class="mt-1 inline-flex min-h-11 items-center gap-1.5 text-[15px] font-semibold text-primary"
                      >
                        <app-icon name="edit" [size]="16" /> Añade tu comentario
                      </span>
                    </button>
                  } @else {
                    @for (submission of submissions(); track submission.id) {
                      <app-submission-card
                        tabindex="-1"
                        class="block"
                        [submission]="submission"
                        (photoClick)="openPhoto($event)"
                        (changed)="reload()"
                      />
                    }
                    @if (store.remainingSubmissions() > 0 || expanded()) {
                      <p class="m-0 text-center text-[15px] text-ink-2" role="status">
                        Mostrando {{ submissions().length }} de
                        {{ submissions().length + store.remainingSubmissions() }} comentarios
                      </p>
                    }
                    @if (store.remainingSubmissions() > 0) {
                      <app-button
                        variant="outlined"
                        [block]="true"
                        [loading]="store.loadingMore()"
                        loadingLabel="Cargando comentarios"
                        (click)="loadMore()"
                      >
                        Ver más comentarios
                      </app-button>
                    }
                  }
                </div>
              </section>

              <div class="order-4 min-w-0 lg:hidden">
                @if (store.mySubmission(); as mine) {
                  <p class="mb-2 text-[17px] text-ink-2">{{ mySummary(mine) }}</p>
                }
                <app-button
                  size="lg"
                  [block]="true"
                  [icon]="hasExperience() ? 'edit' : 'rate_review'"
                  [disabled]="store.loading()"
                  (click)="contribute()"
                >
                  {{ hasExperience() ? 'Editar mi experiencia' : 'Contar mi experiencia' }}
                </app-button>
              </div>

              <section
                class="order-5 min-w-0 lg:order-3 min-[1150px]:col-start-1 min-[1150px]:row-start-3"
                aria-label="Fotos"
              >
                <app-photo-gallery
                  [photos]="photos()"
                  (photoClick)="lightboxIndex.set($event)"
                  (addPhoto)="contribute()"
                />
              </section>
            </div>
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
          [fit]="fit()"
          [photos]="photos()"
          [myAnswers]="store.mySubmission()?.answers ?? []"
          (photoClick)="openPhoto($event)"
          (dismiss)="showAccessibility.set(false)"
        />
      </div>
    </div>
  `,
})
export class PlaceDetailPage {
  protected readonly store = inject(PlaceDetailStore);
  protected readonly auth = inject(AuthStore);
  private readonly savedStore = inject(SavedStore);
  private readonly toasts = inject(ToastService);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly fitHttp = inject(FitHttp);

  private readonly idSlug = this.route.snapshot.paramMap.get('idSlug');
  /** Id numérico de la URL (`123` o `123-museo-oviedo`); vacío si no es válido. */
  protected readonly placeId = parsePlaceId(this.idSlug) ?? '';
  private readonly seo = inject(SeoService);
  private readonly status = useResponseStatus();
  private readonly pending = inject(PendingTasks);
  private readonly config = inject(APP_CONFIG);
  protected readonly lightboxIndex = signal<number | null>(null);
  /** Se ha pulsado «Ver más»: el recuento sigue visible al llegar al final. */
  protected readonly expanded = signal(false);
  private readonly submissionCards = viewChildren<unknown, ElementRef<HTMLElement>>(
    SubmissionCard,
    {
      read: ElementRef,
    },
  );
  private readonly injector = inject(Injector);
  protected readonly showAccessibility = signal(false);
  protected readonly fit = signal<Fit | null>(null);

  protected readonly detail = this.store.detail;
  protected reload(): void {
    void this.store.load(this.placeId);
    void this.loadFit();
  }
  protected readonly submissions = this.store.submissions;
  protected readonly photos = this.store.photos;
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
  protected readonly hasSession = computed(
    () => this.auth.isAuthenticated() && !this.auth.isDemo(),
  );
  protected readonly hasExperience = computed(
    () => this.store.hasMine() || this.store.mySubmission() !== null,
  );
  protected readonly dimensions = computed<readonly DimensionScore[]>(
    () => this.store.detail()?.accessibility.dimensions ?? [],
  );
  protected readonly directionsUrl = computed(() => {
    const detail = this.store.detail();
    return detail
      ? `https://www.google.com/maps/dir/?api=1&destination=${detail.latitude},${detail.longitude}`
      : '';
  });
  protected readonly category = computed(() =>
    this.store.demoMode()
      ? (findDemoPlace(this.placeId)?.category ?? ('other' as const))
      : ('other' as const),
  );

  constructor() {
    this.store.reset();
    this.fit.set(null);
    if (!this.placeId) {
      this.notFound();
      return;
    }
    // PendingTasks hace que el SSR espere a la API antes de generar el HTML.
    void this.pending.run(async () => {
      await this.store.load(this.placeId);
      this.applySeo();
    });
    void this.loadFit();
  }

  private async loadFit(): Promise<void> {
    if (!this.hasSession() || !this.placeId) {
      this.fit.set(null);
      return;
    }
    try {
      this.fit.set(await this.fitHttp.forPlace(this.placeId));
    } catch {
      this.fit.set(null); // sin resultado: la ficha sigue siendo utilizable
    }
  }

  private notFound(): void {
    this.status.set(404);
    this.seo.setNoindex('Lugar no encontrado · AccessPath');
  }

  /** Metadatos, estado HTTP y URL canónica según el resultado de la API. */
  private applySeo(): void {
    const detail = this.store.detail();
    if (!detail) {
      const code = this.store.errorStatus();
      if (code === 404) {
        this.notFound();
      } else {
        // La API no responde: 5xx (nunca contenido de demostración).
        this.status.set(code && code >= 500 ? code : 503, { 'Retry-After': '60' });
        this.seo.setNoindex('Servicio no disponible · AccessPath');
      }
      return;
    }
    if (this.store.demoMode()) {
      this.seo.setNoindex(`${detail.name} · AccessPath (demostración)`);
      return;
    }
    const seo = buildPlaceSeo(detail, this.config.siteUrl);
    const canonical = seo.path.replace('/lugares/', '');
    if (this.idSlug !== canonical) {
      // 301 desde /lugares/123 o desde un slug incorrecto.
      this.status.set(301, { Location: seo.path });
      if (typeof window !== 'undefined') {
        void this.router.navigateByUrl(seo.path, { replaceUrl: true });
      }
    }
    this.seo.set({
      title: seo.title,
      description: seo.description,
      path: seo.path,
      type: 'article',
      noindex: !seo.hasData,
      jsonLd: seo.jsonLd,
    });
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

  protected async loadMore(): Promise<void> {
    if (this.store.loadingMore()) {
      return;
    }
    const loaded = this.submissions().length;
    try {
      await this.store.loadMoreSubmissions();
      this.expanded.set(true);
      // El foco va al primer comentario nuevo: el botón se mueve o desaparece.
      afterNextRender(() => this.submissionCards()[loaded]?.nativeElement.focus(), {
        injector: this.injector,
      });
    } catch (error) {
      this.toasts.error(apiErrorMessage(error, 'No se pudieron cargar más comentarios.'));
    }
  }

  protected contribute(): void {
    void this.router.navigate(['/lugares', this.placeId, 'experiencia']);
  }

  protected openPhoto(url: string): void {
    const index = this.photos().findIndex((photo) => photo.url === url);
    if (index >= 0) {
      this.lightboxIndex.set(index);
    }
  }

  protected mySummary(submission: MySubmission): string {
    const parts: string[] = [];
    if (submission.answers.length > 0) {
      parts.push(
        `${submission.answers.length} respuesta${submission.answers.length === 1 ? '' : 's'}`,
      );
    }
    if (submission.photos.length > 0) {
      parts.push(`${submission.photos.length} foto${submission.photos.length === 1 ? '' : 's'}`);
    }
    if (submission.comment?.trim()) {
      parts.push('un comentario');
    }
    if (parts.length === 0) {
      return 'Ya lo has contado.';
    }
    const joined =
      parts.length === 1
        ? parts[0]
        : `${parts.slice(0, -1).join(', ')} y ${parts[parts.length - 1]}`;
    return `Ya lo has contado: ${joined}`;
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
