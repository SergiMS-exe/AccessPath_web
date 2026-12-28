import {
  ChangeDetectionStrategy,
  Component,
  PendingTasks,
  computed,
  inject,
  signal,
} from '@angular/core';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';

import { AuthStore } from '../../../../core/auth/auth.store';
import { PlaceDetailStore } from '../../data-access/place-detail.store';
import { findDemoPlace } from '../../data-access/demo-places';
import { SavedStore } from '../../../saved';
import { ToastService } from '../../../../core/ui/toast.service';
import { Button } from '../../../../shared/ui/button/button';
import { Icon } from '../../../../shared/ui/icon/icon';
import { delayedLoading } from '../../../../shared/ui/skeleton/loading-state';
import { Skeleton } from '../../../../shared/ui/skeleton/skeleton';
import { EmptyState } from '../../../../shared/ui/empty-state/empty-state';
import { CategoryChip } from '../../components/category-chip';
import { FitCard } from '../../components/fit-card';
import { PhotoGallery } from '../../components/photo-gallery';
import { PhotoLightbox } from '../../components/photo-lightbox';
import { SubmissionCard } from '../../components/submission-card';
import { AccessibilityDetailModal } from '../../components/accessibility-detail-modal';
import {
  ACCESSIBILITY_STATE_META,
  type AccessibilityState,
  type DimensionScore,
  type MySubmission,
} from '../../domain/accessibility.models';
import { answerOutcomeLabel } from '../../domain/answer-summary';
import { APP_CONFIG } from '../../../../core/config/app-config';
import { useResponseStatus } from '../../../../core/seo/response-status';
import { SeoService } from '../../../../core/seo/seo.service';
import { parsePlaceId } from '../../../../shared/domain/slug';
import { buildPlaceSeo } from '../../domain/place-seo';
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
    Skeleton,
    EmptyState,
    CategoryChip,
    FitCard,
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
          <app-icon name="arrow_back" [size]="20" />
        </button>
        <h1 class="min-w-0 flex-1 truncate text-[20px] font-semibold text-ink">{{ title() }}</h1>
        <button
          type="button"
          class="grid size-11 flex-none place-items-center rounded-full"
          [class.text-primary]="saved()"
          [class.text-icon]="!saved()"
          [attr.aria-label]="saved() ? 'Quitar de sitios guardados' : 'Guardar sitio'"
          [attr.aria-pressed]="saved()"
          (click)="toggleSaved()"
        >
          <app-icon [name]="saved() ? 'bookmark' : 'bookmark_border'" [size]="20" />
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
                ? 'border-primary/40 bg-surface-variant text-ink-2'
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
                  <span class="font-mono text-[11px] text-warning"> Datos de ejemplo </span>
                }
              </div>
              <h1 class="mt-2 text-[30px] font-semibold leading-tight tracking-tight text-ink">
                {{ place.name }}
              </h1>
            </div>

            <app-photo-gallery
              [photos]="photos()"
              (photoClick)="lightboxIndex.set($event)"
              (addPhoto)="contribute()"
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
                    class="mt-1 min-h-10 w-full rounded-lg text-[13px] font-semibold text-primary hover:bg-surface-variant"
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

            @if (auth.isAuthenticated() && !auth.isDemo()) {
              <div class="mt-3"><app-fit-card [placeId]="placeId" /></div>
            }

            @if ((place.description ?? '').trim()) {
              <section class="mt-3 rounded-2xl bg-surface px-4 py-3.5 shadow-e1">
                <p class="text-[13px] leading-relaxed text-ink-2">{{ place.description }}</p>
              </section>
            }

            <div class="mt-4">
              @if (store.mySubmission(); as mine) {
                <section
                  class="mb-2.5 rounded-2xl bg-surface px-4 py-3 text-[13px] text-ink-2 shadow-e1"
                  aria-labelledby="my-experience-title"
                >
                  <div class="flex items-start gap-2">
                    <app-icon
                      name="check"
                      [size]="20"
                      class="mt-0.5 text-success"
                      aria-hidden="true"
                    />
                    <div class="min-w-0 flex-1">
                      <h2 id="my-experience-title" class="font-semibold text-ink">
                        Tu experiencia
                      </h2>
                      <p class="mt-0.5 text-[12px] text-ink-3">{{ mySummary(mine) }}</p>
                    </div>
                  </div>
                  @if (myAnswers().length > 0) {
                    <ul class="mt-2.5 flex flex-col gap-1.5" aria-label="Resumen de tus respuestas">
                      @for (answer of myAnswers(); track answer.contributionId) {
                        <li
                          class="flex items-start justify-between gap-3 rounded-xl bg-surface-variant px-3 py-2"
                        >
                          <span class="min-w-0 flex-1 text-[13px] leading-snug text-ink-2">{{
                            answer.prompt
                          }}</span>
                          <span
                            class="flex flex-none items-center gap-1.5 text-[12px] font-semibold"
                            [class]="outcomeText(answer.outcome)"
                          >
                            <span
                              class="size-2 rounded-full"
                              [class]="outcomeDot(answer.outcome)"
                              aria-hidden="true"
                            ></span>
                            {{ answer.label }}
                            <span class="font-normal text-ink-3"
                              >({{ answerOutcome(answer.outcome) }})</span
                            >
                          </span>
                        </li>
                      }
                    </ul>
                  }
                </section>
              }
              <app-button
                size="lg"
                [block]="true"
                [icon]="store.hasMine() ? 'edit' : 'rate_review'"
                [disabled]="store.loading()"
                (click)="contribute()"
                >{{
                  store.hasMine() ? 'Editar mi experiencia' : 'Contar mi experiencia'
                }}</app-button
              >
            </div>

            <section class="mt-6" aria-labelledby="submissions-title">
              <h2 id="submissions-title" class="text-[16px] font-semibold text-ink">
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
                    (click)="contribute()"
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
                    class="flex w-full items-center gap-3 rounded-2xl bg-surface px-4 py-3.5 text-left transition-colors hover:bg-surface-variant"
                    aria-label="Añadir un comentario"
                    (click)="contribute()"
                  >
                    <span
                      class="grid size-10 flex-none place-items-center rounded-xl bg-surface-variant text-ink-2"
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
                      (changed)="reload()"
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

  private readonly idSlug = this.route.snapshot.paramMap.get('idSlug');
  /** Id numérico de la URL (`123` o `123-museo-oviedo`); vacío si no es válido. */
  protected readonly placeId = parsePlaceId(this.idSlug) ?? '';
  private readonly seo = inject(SeoService);
  private readonly status = useResponseStatus();
  private readonly pending = inject(PendingTasks);
  private readonly config = inject(APP_CONFIG);
  protected readonly lightboxIndex = signal<number | null>(null);
  protected readonly showAccessibility = signal(false);
  protected readonly expanded = signal(false);

  protected readonly detail = this.store.detail;
  protected reload(): void {
    void this.store.load(this.placeId);
  }
  protected readonly submissions = this.store.submissions;
  protected readonly photos = this.store.photos;
  protected readonly shortDate = shortDate;
  protected readonly answerOutcome = answerOutcomeLabel;
  protected readonly myAnswers = computed(() => {
    const mine = this.store.mySubmission();
    if (!mine) {
      return [];
    }
    const promptsById = new Map<number, string>();
    const promptsByKey = new Map<string, string>();
    for (const dimension of this.store.detail()?.accessibility.dimensions ?? []) {
      for (const criterion of dimension.criteria) {
        promptsById.set(criterion.criterionId, criterion.prompt);
        promptsByKey.set(criterion.key, criterion.prompt);
      }
    }
    return mine.answers.map((answer) => ({
      ...answer,
      prompt:
        promptsById.get(answer.criterionId) ??
        promptsByKey.get(answer.criterionKey) ??
        answer.criterionKey,
    }));
  });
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
  protected readonly category = computed(() =>
    this.store.demoMode()
      ? (findDemoPlace(this.placeId)?.category ?? ('other' as const))
      : ('other' as const),
  );

  constructor() {
    this.store.reset();
    if (!this.placeId) {
      this.notFound();
      return;
    }
    // PendingTasks hace que el SSR espere a la API antes de generar el HTML.
    void this.pending.run(async () => {
      await this.store.load(this.placeId);
      this.applySeo();
    });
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

  protected contribute(): void {
    void this.router.navigate(['/lugares', this.placeId, 'experiencia']);
  }

  protected openPhoto(url: string): void {
    const index = this.photos().findIndex((photo) => photo.url === url);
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

  protected outcomeText(outcome: Parameters<typeof answerOutcomeLabel>[0]): string {
    return ACCESSIBILITY_STATE_META[this.outcomeState(outcome)].textClass;
  }

  protected outcomeDot(outcome: Parameters<typeof answerOutcomeLabel>[0]): string {
    return ACCESSIBILITY_STATE_META[this.outcomeState(outcome)].dotClass;
  }

  private outcomeState(outcome: Parameters<typeof answerOutcomeLabel>[0]): AccessibilityState {
    if (outcome === 'favorable') {
      return 'green';
    }
    if (outcome === 'parcial') {
      return 'yellow';
    }
    if (outcome === 'desfavorable') {
      return 'red';
    }
    return 'no_data';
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
