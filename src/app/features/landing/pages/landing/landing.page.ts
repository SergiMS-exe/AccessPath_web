import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { Router, RouterLink } from '@angular/router';

import { AuthStore } from '../../../../core/auth/auth.store';
import { ThemeService } from '../../../../core/config/theme.service';
import { Icon } from '../../../../shared/ui/icon/icon';

type DemoTab = 'aspectos' | 'comentario' | 'foto';

/**
 * Landing publica del proyecto. Un solo objetivo: explorar el mapa. Presenta
 * AccessPath, explica como funciona el semaforo por dimensiones y las tres
 * formas opcionales de aportar (aspectos, comentario y foto), y repite la misma
 * llamada a la accion principal en cada tramo de la pagina.
 */
@Component({
  selector: 'app-landing-page',
  imports: [RouterLink, Icon],
  changeDetection: ChangeDetectionStrategy.OnPush,
  styles: `
    summary::-webkit-details-marker {
      display: none;
    }
  `,
  template: `
    <div class="min-h-dvh bg-canvas text-ink">
      <a
        href="#contenido"
        class="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-50 focus:rounded-xl focus:bg-primary focus:px-4 focus:py-2 focus:text-[13px] focus:font-semibold focus:text-on-primary"
      >
        Saltar al contenido
      </a>

      <header
        class="sticky top-0 z-40 border-b border-line/70 bg-canvas/85 pt-safe backdrop-blur"
      >
        <div class="mx-auto flex max-w-6xl items-center gap-3 px-4 py-2 sm:px-6">
          <a
            routerLink="/"
            class="inline-flex min-h-12 items-center gap-2.5 rounded-xl"
            aria-label="AccessPath, inicio"
          >
            <span
              class="grid size-10 place-items-center rounded-2xl bg-primary text-on-primary shadow-e1"
            >
              <app-icon name="accessibility" [size]="24" />
            </span>
            <span class="text-[19px] font-bold leading-none tracking-tight text-ink">
              AccessPath
            </span>
          </a>

          <nav class="ml-4 hidden flex-1 items-center gap-0.5 lg:flex" aria-label="Secciones">
            <a
              href="#como-funciona"
              class="inline-flex min-h-12 items-center rounded-lg px-3 text-[13px] font-medium text-ink-2 transition-colors hover:bg-surface-variant hover:text-ink"
              >Cómo funciona</a
            >
            <a
              href="#aportar"
              class="inline-flex min-h-12 items-center rounded-lg px-3 text-[13px] font-medium text-ink-2 transition-colors hover:bg-surface-variant hover:text-ink"
              >Aportar</a
            >
            <a
              href="#por-que"
              class="inline-flex min-h-12 items-center rounded-lg px-3 text-[13px] font-medium text-ink-2 transition-colors hover:bg-surface-variant hover:text-ink"
              >Por qué AccessPath</a
            >
            <a
              href="#accesibilidad"
              class="inline-flex min-h-12 items-center rounded-lg px-3 text-[13px] font-medium text-ink-2 transition-colors hover:bg-surface-variant hover:text-ink"
              >Accesibilidad</a
            >
            <a
              href="#preguntas"
              class="inline-flex min-h-12 items-center rounded-lg px-3 text-[13px] font-medium text-ink-2 transition-colors hover:bg-surface-variant hover:text-ink"
              >Preguntas</a
            >
          </nav>

          <div class="ml-auto flex items-center gap-1.5 sm:gap-2">
            <button
              type="button"
              class="grid size-12 place-items-center rounded-xl text-ink-2 transition-colors hover:bg-surface-variant"
              [attr.aria-label]="theme.dark() ? 'Activar modo claro' : 'Activar modo oscuro'"
              (click)="theme.toggle()"
            >
              <app-icon [name]="theme.dark() ? 'light_mode' : 'dark_mode'" [size]="21" />
            </button>

            @if (!auth.isAuthenticated()) {
              <a
                routerLink="/auth"
                data-cta="header-login"
                class="hidden min-h-12 items-center rounded-xl px-3 text-[13px] font-semibold text-ink-2 transition-colors hover:bg-surface-variant sm:inline-flex"
                >Entrar</a
              >
            }
            <a
              routerLink="/mapa"
              data-cta="header"
              class="hidden min-h-12 items-center gap-1.5 rounded-xl bg-primary px-3.5 text-[13px] font-semibold text-on-primary shadow-e1 transition hover:brightness-110 sm:inline-flex sm:px-4"
            >
              Explorar el mapa <app-icon name="arrow_forward" [size]="17" />
            </a>
          </div>
        </div>
      </header>

      <main id="contenido" tabindex="-1" class="outline-none">
        <!-- Hero -->
        <section class="relative overflow-hidden">
          <div
            class="pointer-events-none absolute -right-40 -top-40 size-[520px] rounded-full bg-primary/10 blur-3xl"
            aria-hidden="true"
          ></div>
          <div
            class="pointer-events-none absolute -bottom-48 -left-32 size-[420px] rounded-full bg-secondary/10 blur-3xl"
            aria-hidden="true"
          ></div>

          <div
            class="relative mx-auto grid max-w-6xl items-center gap-10 px-4 pb-14 pt-8 sm:px-6 sm:pb-20 sm:pt-14 lg:grid-cols-[1.05fr_1fr] lg:gap-12 lg:py-24"
          >
            <div>
              <p
                class="inline-flex items-center gap-2 rounded-full bg-primary/10 px-3 py-1.5 text-[12px] font-semibold text-primary"
              >
                <app-icon name="public" [size]="16" />
                Accesibilidad contada por la comunidad
              </p>
              <h1
                class="mt-4 text-balance text-[34px] font-bold leading-[1.06] tracking-tight text-ink sm:mt-5 sm:text-[50px] lg:text-[58px]"
              >
                Encuentra sitios
                <span class="text-primary">accesibles</span>
                antes de ir.
              </h1>
              <p class="mt-4 max-w-xl text-[15px] leading-relaxed text-ink-2 sm:mt-5 sm:text-[18px]">
                AccessPath reúne información real sobre la accesibilidad de cada lugar, contada por
                quienes la viven: la entrada, el baño, la rampa, la iluminación o el ruido.
              </p>

              <div class="mt-6 flex flex-col gap-2.5 sm:mt-7 sm:flex-row sm:flex-wrap">
                <a
                  routerLink="/mapa"
                  data-cta="hero"
                  class="inline-flex min-h-14 w-full items-center justify-center gap-2 rounded-2xl bg-primary px-6 text-[15px] font-semibold text-on-primary shadow-e2 transition hover:brightness-110 sm:w-auto"
                >
                  <app-icon name="explore" [size]="20" /> Explorar el mapa
                </a>
                @if (!auth.isAuthenticated()) {
                  <button
                    type="button"
                    data-cta="demo"
                    class="inline-flex min-h-14 w-full items-center justify-center gap-2 rounded-2xl border border-line bg-surface px-6 text-[15px] font-semibold text-primary shadow-e1 transition-colors hover:bg-surface-variant sm:w-auto"
                    (click)="enterDemo()"
                  >
                    <app-icon name="play_arrow" [size]="20" /> Probar demo sin cuenta
                  </button>
                }
              </div>

              <ul class="mt-6 flex flex-wrap gap-x-5 gap-y-2 text-[13px] text-ink-2 sm:mt-8">
                <li class="flex items-center gap-2">
                  <app-icon name="check_circle" [size]="18" class="text-success" />
                  Sin medias opacas
                </li>
                <li class="flex items-center gap-2">
                  <app-icon name="check_circle" [size]="18" class="text-success" />
                  Perfil funcional opcional
                </li>
                <li class="flex items-center gap-2">
                  <app-icon name="check_circle" [size]="18" class="text-success" />
                  Sin cuenta para explorar
                </li>
                <li class="flex items-center gap-2">
                  <app-icon name="check_circle" [size]="18" class="text-success" />
                  Web y móvil
                </li>
              </ul>
            </div>

            <!-- Mockup de la app -->
            <div class="relative mx-auto w-full max-w-[400px] lg:max-w-[420px]" aria-hidden="true">
              <div class="absolute -inset-5 rounded-[3.2rem] bg-primary/10 blur-2xl"></div>
              <div
                class="relative rounded-[2.6rem] border border-line bg-surface p-3 shadow-e3 lg:rotate-1"
              >
                <div class="overflow-hidden rounded-[2rem] bg-canvas">
                  <div class="flex items-center gap-2 bg-surface px-4 pb-3 pt-5">
                    <span
                      class="grid size-10 place-items-center rounded-full bg-surface-variant text-icon"
                    >
                      <app-icon name="menu" [size]="21" />
                    </span>
                    <span
                      class="flex min-h-11 flex-1 items-center gap-2 rounded-full bg-surface-variant px-4 text-[12px] text-ink-2"
                    >
                      <app-icon name="search" [size]="18" /> Buscar lugares accesibles
                    </span>
                  </div>

                  <div class="relative h-[360px] overflow-hidden bg-[#e8eef5] dark:bg-[#1b2430]">
                    <div
                      class="absolute inset-0 opacity-70"
                      style="background-image: linear-gradient(#c9d6e4 1px, transparent 1px), linear-gradient(90deg, #c9d6e4 1px, transparent 1px); background-size: 46px 46px"
                    ></div>
                    <div
                      class="absolute left-[-20%] top-[32%] h-5 w-[140%] rotate-[-12deg] bg-white/80 dark:bg-[#2b3644]"
                    ></div>
                    <div
                      class="absolute left-[34%] top-[-10%] h-[130%] w-4 rotate-[18deg] bg-white/75 dark:bg-[#2b3644]"
                    ></div>

                    <span
                      class="absolute left-[20%] top-[18%] grid size-9 place-items-center rounded-full border-2 border-white bg-access-green text-white shadow-e2"
                    >
                      <app-icon name="accessibility_new" [size]="18" />
                    </span>
                    <span
                      class="absolute right-[18%] top-[27%] grid size-9 place-items-center rounded-full border-2 border-white bg-access-yellow text-white shadow-e2"
                    >
                      <app-icon name="accessibility_new" [size]="18" />
                    </span>
                    <span
                      class="absolute left-[46%] top-[10%] grid size-9 place-items-center rounded-full border-2 border-white bg-access-green text-white shadow-e2"
                    >
                      <app-icon name="accessibility_new" [size]="18" />
                    </span>
                    <span
                      class="absolute right-[34%] top-[42%] grid size-9 place-items-center rounded-full border-2 border-white bg-access-red text-white shadow-e2"
                    >
                      <app-icon name="accessibility_new" [size]="18" />
                    </span>

                    <div
                      class="absolute inset-x-3 bottom-3 rounded-2xl bg-surface p-4 shadow-e2"
                    >
                      <div class="flex items-start justify-between gap-2">
                        <div class="min-w-0">
                          <p class="truncate text-[15px] font-bold text-ink">
                            Centro Cultural Abierto
                          </p>
                          <p class="truncate text-[11px] text-ink-3">
                            Calle de la Estación, 12
                          </p>
                        </div>
                        <span
                          class="flex-none rounded-full bg-access-green-bg px-2.5 py-1 text-[11px] font-semibold text-access-green"
                          >Accesible</span
                        >
                      </div>
                      <div class="mt-3 flex flex-wrap gap-2">
                        <span
                          class="inline-flex items-center gap-1.5 rounded-full bg-surface-variant px-2.5 py-1 text-[11px] font-medium text-ink-2"
                        >
                          <span class="size-2 rounded-full bg-access-green"></span> Movilidad
                        </span>
                        <span
                          class="inline-flex items-center gap-1.5 rounded-full bg-surface-variant px-2.5 py-1 text-[11px] font-medium text-ink-2"
                        >
                          <span class="size-2 rounded-full bg-access-yellow"></span> Sensorial
                        </span>
                      </div>
                      <div
                        class="mt-3 flex min-h-10 items-center justify-center rounded-xl bg-primary text-[12px] font-semibold text-on-primary"
                      >
                        Ver detalle
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              <div
                class="absolute -bottom-9 -left-4 hidden w-[250px] rounded-2xl border border-line bg-surface p-4 shadow-e3 sm:block"
              >
                <p class="text-[13px] font-bold text-ink">¿Quieres aportar algo?</p>
                <p class="mt-0.5 text-[11px] text-ink-2">Elige lo que quieras. Todo es opcional.</p>
                <ul class="mt-3 flex flex-col gap-2 text-[12px] text-ink">
                  <li class="flex items-center gap-2">
                    <app-icon name="check_circle" [size]="16" class="text-success" />
                    Valorar aspectos
                  </li>
                  <li class="flex items-center gap-2">
                    <app-icon name="edit" [size]="16" class="text-primary" />
                    Dejar un comentario
                  </li>
                  <li class="flex items-center gap-2">
                    <app-icon name="photo_camera" [size]="16" class="text-primary" />
                    Añadir una foto
                  </li>
                </ul>
              </div>
            </div>
          </div>
        </section>

        <!-- Cómo funciona -->
        <section
          id="como-funciona"
          aria-labelledby="como-funciona-title"
          class="scroll-mt-20 border-t border-line bg-surface py-16 sm:py-20"
        >
          <div class="mx-auto max-w-6xl px-4 sm:px-6">
            <div class="max-w-2xl">
              <p class="text-[12px] font-bold uppercase tracking-wider text-primary">
                Cómo funciona
              </p>
              <h2
                id="como-funciona-title"
                class="mt-2 text-balance text-[28px] font-bold leading-tight tracking-tight text-ink sm:text-[38px]"
              >
                Decide con información real, no con suposiciones.
              </h2>
              <p class="mt-4 text-[16px] leading-relaxed text-ink-2">
                Cada lugar tiene un semáforo por dimensión. No hay notas medias ni números que
                escondan problemas: ves lo que está bien y lo que no.
              </p>
            </div>

            <ol class="mt-10 grid gap-4 md:grid-cols-3">
              <li
                class="rounded-3xl border border-line/70 bg-canvas p-6 shadow-e1 transition-shadow hover:shadow-e2"
              >
                <span
                  class="grid size-12 place-items-center rounded-2xl bg-primary/10 text-primary"
                >
                  <app-icon name="map" [size]="24" />
                </span>
                <p class="mt-5 text-[12px] font-bold uppercase tracking-wide text-ink-3">
                  Paso 1
                </p>
                <h3 class="mt-1 text-[18px] font-bold text-ink">Encuentra el sitio</h3>
                <p class="mt-2 text-[14px] leading-relaxed text-ink-2">
                  Busca en el mapa o por nombre y filtra por categoría o por estado de
                  accesibilidad.
                </p>
              </li>
              <li
                class="rounded-3xl border border-line/70 bg-canvas p-6 shadow-e1 transition-shadow hover:shadow-e2"
              >
                <span
                  class="grid size-12 place-items-center rounded-2xl bg-access-green-bg text-access-green"
                >
                  <app-icon name="traffic" [size]="24" />
                </span>
                <p class="mt-5 text-[12px] font-bold uppercase tracking-wide text-ink-3">
                  Paso 2
                </p>
                <h3 class="mt-1 text-[18px] font-bold text-ink">Lee el semáforo</h3>
                <p class="mt-2 text-[14px] leading-relaxed text-ink-2">
                  Verde: accesible. Naranja: con salvedades. Rojo: no accesible. Gris: sin datos.
                  Consulta el detalle de cada dimensión.
                </p>
              </li>
              <li
                class="rounded-3xl border border-line/70 bg-canvas p-6 shadow-e1 transition-shadow hover:shadow-e2"
              >
                <span
                  class="grid size-12 place-items-center rounded-2xl bg-primary/10 text-primary"
                >
                  <app-icon name="rate_review" [size]="24" />
                </span>
                <p class="mt-5 text-[12px] font-bold uppercase tracking-wide text-ink-3">
                  Paso 3
                </p>
                <h3 class="mt-1 text-[18px] font-bold text-ink">Aporta lo que sepas</h3>
                <p class="mt-2 text-[14px] leading-relaxed text-ink-2">
                  Responde solo las preguntas que quieras. Si te apetece, añade también un
                  comentario o una foto.
                </p>
              </li>
            </ol>
          </div>
        </section>

        <!-- Así se valora: tres aportes opcionales -->
        <section id="aportar" aria-labelledby="aportar-title" class="scroll-mt-20 py-16 sm:py-20">
          <div class="mx-auto max-w-6xl px-4 sm:px-6">
            <div class="grid items-center gap-10 lg:grid-cols-[0.9fr_1.1fr]">
              <div>
                <p class="text-[12px] font-bold uppercase tracking-wider text-primary">
                  Así se valora
                </p>
                <h2
                  id="aportar-title"
                  class="mt-2 text-balance text-[28px] font-bold leading-tight tracking-tight text-ink sm:text-[38px]"
                >
                  Tres formas de ayudar. Ninguna es obligatoria.
                </h2>
                <p class="mt-4 text-[16px] leading-relaxed text-ink-2">
                  Puedes hacer una, dos o las tres cosas. La valoración se centra en las preguntas
                  de accesibilidad; el comentario y la foto son pasos opcionales que abres solo si
                  quieres.
                </p>
                <ul class="mt-5 flex flex-col gap-2.5 text-[14px] text-ink-2">
                  <li class="flex items-start gap-2.5">
                    <app-icon name="check_circle" [size]="18" class="mt-0.5 text-success" />
                    <span>Responde una pregunta a la vez, con opciones grandes y “No lo sé”.</span>
                  </li>
                  <li class="flex items-start gap-2.5">
                    <app-icon name="check_circle" [size]="18" class="mt-0.5 text-success" />
                    <span>Deshaz la última respuesta sin miedo y sal cuando quieras.</span>
                  </li>
                  <li class="flex items-start gap-2.5">
                    <app-icon name="check_circle" [size]="18" class="mt-0.5 text-success" />
                    <span>Comenta o adjunta una foto por separado, cuando te venga bien.</span>
                  </li>
                </ul>
                <div class="mt-7">
                  <a
                    routerLink="/mapa"
                    data-cta="aportar"
                    class="inline-flex min-h-12 items-center gap-2 rounded-2xl bg-primary px-5 text-[14px] font-semibold text-on-primary shadow-e1 transition hover:brightness-110"
                  >
                    <app-icon name="explore" [size]="19" /> Explorar el mapa
                  </a>
                </div>
              </div>

              <div class="rounded-3xl border border-line/70 bg-surface p-4 shadow-e2 sm:p-6">
                <div
                  class="flex flex-wrap gap-1.5 rounded-2xl bg-surface-variant p-1"
                  role="group"
                  aria-label="Formas de aportar"
                >
                  <button
                    type="button"
                    [attr.aria-pressed]="demoTab() === 'aspectos'"
                    class="inline-flex min-h-12 flex-1 items-center justify-center gap-1.5 rounded-xl px-2 text-[12px] font-semibold transition-colors sm:text-[13px]"
                    [class]="
                      demoTab() === 'aspectos'
                        ? 'bg-primary text-on-primary shadow-e1'
                        : 'text-ink-2 hover:text-ink'
                    "
                    (click)="demoTab.set('aspectos')"
                  >
                    <app-icon name="rate_review" [size]="17" /> Valorar aspectos
                  </button>
                  <button
                    type="button"
                    [attr.aria-pressed]="demoTab() === 'comentario'"
                    class="inline-flex min-h-12 flex-1 items-center justify-center gap-1.5 rounded-xl px-2 text-[12px] font-semibold transition-colors sm:text-[13px]"
                    [class]="
                      demoTab() === 'comentario'
                        ? 'bg-primary text-on-primary shadow-e1'
                        : 'text-ink-2 hover:text-ink'
                    "
                    (click)="demoTab.set('comentario')"
                  >
                    <app-icon name="edit" [size]="17" /> Comentario
                  </button>
                  <button
                    type="button"
                    [attr.aria-pressed]="demoTab() === 'foto'"
                    class="inline-flex min-h-12 flex-1 items-center justify-center gap-1.5 rounded-xl px-2 text-[12px] font-semibold transition-colors sm:text-[13px]"
                    [class]="
                      demoTab() === 'foto'
                        ? 'bg-primary text-on-primary shadow-e1'
                        : 'text-ink-2 hover:text-ink'
                    "
                    (click)="demoTab.set('foto')"
                  >
                    <app-icon name="photo_camera" [size]="17" /> Foto
                  </button>
                </div>

                <div
                  class="mt-4 rounded-2xl bg-canvas p-4 sm:p-5"
                  role="region"
                  aria-label="Ejemplo de aportación"
                >
                  @switch (demoTab()) {
                    @case ('aspectos') {
                      <p class="text-[12px] font-semibold text-ink-3">Valoración</p>
                      <h3 class="mt-1 text-[19px] font-bold leading-snug text-ink">
                        ¿La entrada principal es accesible sin escalones?
                      </h3>
                      <p class="mt-1 text-[12px] text-ink-2">
                        Responde solo las preguntas que quieras.
                      </p>
                      <div class="mt-4 flex flex-col gap-2" aria-hidden="true">
                        <div
                          class="flex min-h-12 items-center rounded-2xl bg-surface px-4 text-[14px] font-medium text-ink shadow-e1"
                        >
                          Sí, sin problemas
                        </div>
                        <div
                          class="flex min-h-12 items-center rounded-2xl bg-surface px-4 text-[14px] font-medium text-ink shadow-e1"
                        >
                          Sí, pero con dificultades
                        </div>
                        <div
                          class="flex min-h-12 items-center rounded-2xl bg-surface px-4 text-[14px] font-medium text-ink shadow-e1"
                        >
                          No
                        </div>
                        <div
                          class="flex min-h-12 items-center rounded-2xl bg-surface-variant px-4 text-[14px] font-medium text-ink-2"
                        >
                          No lo sé
                        </div>
                      </div>
                    }
                    @case ('comentario') {
                      <p class="text-[12px] font-semibold text-ink-3">Comentario (opcional)</p>
                      <h3 class="mt-1 text-[19px] font-bold leading-snug text-ink">
                        Cuenta lo que ayude a otras personas
                      </h3>
                      <div
                        class="mt-4 min-h-28 rounded-2xl bg-surface px-4 py-3 text-[14px] leading-relaxed text-ink-3 shadow-e1"
                        aria-hidden="true"
                      >
                        Ej.: la rampa lateral es más cómoda que la entrada principal.
                      </div>
                      <p class="mt-3 text-[12px] text-ink-2">
                        Puedes volver a la valoración sin guardar si no quieres añadir nada.
                      </p>
                      <div
                        class="mt-4 flex min-h-12 items-center justify-center rounded-2xl bg-primary text-[14px] font-semibold text-on-primary"
                        aria-hidden="true"
                      >
                        Guardar comentario
                      </div>
                    }
                    @case ('foto') {
                      <p class="text-[12px] font-semibold text-ink-3">Foto (opcional)</p>
                      <h3 class="mt-1 text-[19px] font-bold leading-snug text-ink">
                        Enseña la entrada, el baño o la rampa
                      </h3>
                      <div
                        class="mt-4 flex min-h-36 flex-col items-center justify-center gap-2 rounded-2xl border-2 border-dashed border-line bg-surface px-4 text-center"
                        aria-hidden="true"
                      >
                        <app-icon name="photo_camera" [size]="32" class="text-primary" />
                        <p class="text-[14px] font-semibold text-ink">Elegir una foto</p>
                        <p class="text-[12px] text-ink-3">
                          Desde tu dispositivo, cuando tú quieras
                        </p>
                      </div>
                      <p class="mt-3 text-[12px] text-ink-2">
                        Este paso es opcional: la valoración funciona sin foto.
                      </p>
                    }
                  }
                </div>

                <p class="mt-3 text-center text-[12px] text-ink-3">
                  Todo es opcional. Puedes terminar cuando quieras.
                </p>
              </div>
            </div>
          </div>
        </section>

        <!-- Por qué AccessPath: beneficios (resultado primero, función después) -->
        <section
          id="por-que"
          aria-labelledby="por-que-title"
          class="scroll-mt-20 border-t border-line bg-surface py-16 sm:py-20"
        >
          <div class="mx-auto max-w-6xl px-4 sm:px-6">
            <div class="max-w-2xl">
              <p class="text-[12px] font-bold uppercase tracking-wider text-primary">
                Por qué AccessPath
              </p>
              <h2
                id="por-que-title"
                class="mt-2 text-balance text-[28px] font-bold leading-tight tracking-tight text-ink sm:text-[38px]"
              >
                Decide mejor sin depender de suposiciones.
              </h2>
              <p class="mt-4 text-[16px] leading-relaxed text-ink-2">
                Tres cosas que cambian cómo eliges dónde ir y cómo ayudas a la próxima persona.
              </p>
            </div>

            <div class="mt-10 grid gap-4 lg:grid-cols-3">
              <article
                class="flex flex-col rounded-3xl border border-line/70 bg-canvas p-6 shadow-e1 transition-shadow hover:shadow-e2"
              >
                <div class="h-[240px] overflow-hidden rounded-2xl bg-surface p-4 shadow-e1" aria-hidden="true">
                  <p class="text-[11px] font-semibold uppercase tracking-wide text-ink-3">
                    Semáforo por dimensión
                  </p>
                  <div class="mt-3 flex flex-col gap-2">
                    <div class="flex items-center justify-between gap-2">
                      <span class="flex items-center gap-2 text-[12px] font-medium text-ink">
                        <span class="size-2 rounded-full bg-access-green"></span> Movilidad
                      </span>
                      <span
                        class="rounded-full bg-access-green-bg px-2.5 py-1 text-[11px] font-semibold text-access-green"
                        >Accesible</span
                      >
                    </div>
                    <div class="flex items-center justify-between gap-2">
                      <span class="flex items-center gap-2 text-[12px] font-medium text-ink">
                        <span class="size-2 rounded-full bg-access-yellow"></span> Sensorial
                      </span>
                      <span
                        class="rounded-full bg-access-yellow-bg px-2.5 py-1 text-[11px] font-semibold text-access-yellow"
                        >Con salvedades</span
                      >
                    </div>
                    <div class="flex items-center justify-between gap-2">
                      <span class="flex items-center gap-2 text-[12px] font-medium text-ink">
                        <span class="size-2 rounded-full bg-access-red"></span> Cognitiva
                      </span>
                      <span
                        class="rounded-full bg-access-red-bg px-2.5 py-1 text-[11px] font-semibold text-access-red"
                        >No accesible</span
                      >
                    </div>
                    <div class="flex items-center justify-between gap-2">
                      <span class="flex items-center gap-2 text-[12px] font-medium text-ink">
                        <span class="size-2 rounded-full bg-access-grey"></span> Auditiva
                      </span>
                      <span
                        class="rounded-full bg-access-grey-bg px-2.5 py-1 text-[11px] font-semibold text-access-grey"
                        >Sin datos</span
                      >
                    </div>
                  </div>
                </div>
                <h3 class="mt-5 text-[19px] font-bold text-ink">Llega sin sorpresas</h3>
                <p class="mt-2 text-[14px] leading-relaxed text-ink-2">
                  Consulta el estado de cada dimensión —movilidad, entorno sensorial, accesibilidad
                  cognitiva— antes de salir. Sin notas medias que escondan problemas.
                </p>
              </article>

              <article
                class="flex flex-col rounded-3xl border border-line/70 bg-canvas p-6 shadow-e1 transition-shadow hover:shadow-e2"
              >
                <div class="h-[240px] overflow-hidden rounded-2xl bg-surface p-4 shadow-e1" aria-hidden="true">
                  <div class="flex items-center justify-between gap-2">
                    <p class="text-[11px] font-semibold uppercase tracking-wide text-ink-3">
                      Perfil funcional
                    </p>
                    <span
                      class="rounded-full bg-primary/10 px-2.5 py-1 text-[11px] font-semibold text-primary"
                      >Opcional</span
                    >
                  </div>
                  <div class="mt-3 flex flex-col gap-2">
                    <div
                      class="flex items-center justify-between rounded-xl bg-primary/10 px-3 py-2 text-[12px] font-semibold text-primary"
                    >
                      Movilidad
                      <span class="grid size-4 place-items-center rounded-full bg-primary text-on-primary">
                        <app-icon name="check" [size]="11" />
                      </span>
                    </div>
                    <div
                      class="flex items-center justify-between rounded-xl bg-primary/10 px-3 py-2 text-[12px] font-semibold text-primary"
                    >
                      Visión
                      <span class="grid size-4 place-items-center rounded-full bg-primary text-on-primary">
                        <app-icon name="check" [size]="11" />
                      </span>
                    </div>
                    <div
                      class="flex items-center justify-between rounded-xl bg-surface-variant px-3 py-2 text-[12px] font-medium text-ink-2"
                    >
                      Audición
                      <span
                        class="size-4 rounded-full border border-line-strong"
                      ></span>
                    </div>
                  </div>
                  <p class="mt-3 text-[11px] leading-snug text-ink-3">
                    Puedes borrarlo cuando quieras.
                  </p>
                </div>
                <h3 class="mt-5 text-[19px] font-bold text-ink">Prioriza lo que te importa</h3>
                <p class="mt-2 text-[14px] leading-relaxed text-ink-2">
                  Cuéntanos tus necesidades una sola vez y AccessPath ordena preguntas y sitios
                  según lo que más te afecta. El perfil es opcional y puedes borrarlo cuando
                  quieras.
                </p>
              </article>

              <article
                class="flex flex-col rounded-3xl border border-line/70 bg-canvas p-6 shadow-e1 transition-shadow hover:shadow-e2"
              >
                <div class="h-[240px] overflow-hidden rounded-2xl bg-surface p-4 shadow-e1" aria-hidden="true">
                  <p class="text-[11px] font-semibold uppercase tracking-wide text-ink-3">
                    Valoración en un minuto
                  </p>
                  <p class="mt-2 text-[13px] font-semibold leading-snug text-ink">
                    ¿La entrada principal es accesible sin escalones?
                  </p>
                  <div class="mt-3 flex flex-col gap-1.5">
                    <div class="rounded-lg bg-canvas px-3 py-2 text-[11px] font-medium text-ink">
                      Sí, sin problemas
                    </div>
                    <div class="rounded-lg bg-canvas px-3 py-2 text-[11px] font-medium text-ink">
                      Sí, pero con dificultades
                    </div>
                    <div
                      class="rounded-lg bg-surface-variant px-3 py-2 text-[11px] font-medium text-ink-2"
                    >
                      No lo sé
                    </div>
                  </div>
                  <div class="mt-3 flex flex-wrap gap-1.5">
                    <span
                      class="rounded-full bg-primary/10 px-2.5 py-1 text-[11px] font-semibold text-primary"
                      >Comentario</span
                    >
                    <span
                      class="rounded-full bg-primary/10 px-2.5 py-1 text-[11px] font-semibold text-primary"
                      >Foto</span
                    >
                    <span
                      class="rounded-full bg-surface-variant px-2.5 py-1 text-[11px] font-semibold text-ink-2"
                      >Guardar sitio</span
                    >
                  </div>
                </div>
                <h3 class="mt-5 text-[19px] font-bold text-ink">Ayuda en un minuto</h3>
                <p class="mt-2 text-[14px] leading-relaxed text-ink-2">
                  Responde una pregunta cada vez, con opciones grandes y «No lo sé» siempre
                  disponible. Comenta, añade una foto o guarda el sitio solo si te apetece.
                </p>
              </article>
            </div>
          </div>
        </section>

        <!-- Accesibilidad -->
        <section
          id="accesibilidad"
          aria-labelledby="accesibilidad-title"
          class="scroll-mt-20 py-16 sm:py-20"
        >
          <div class="mx-auto max-w-6xl px-4 sm:px-6">
            <div
              class="grid gap-8 overflow-hidden rounded-3xl bg-primary p-7 text-on-primary shadow-e2 sm:p-10 lg:grid-cols-[1fr_1fr] lg:items-center"
            >
              <div>
                <p class="text-[12px] font-bold uppercase tracking-wider text-on-primary/80">
                  Accesibilidad
                </p>
                <h2
                  id="accesibilidad-title"
                  class="mt-2 text-balance text-[28px] font-bold leading-tight tracking-tight sm:text-[36px]"
                >
                  La accesibilidad no es un extra: es el producto.
                </h2>
                <p class="mt-4 max-w-xl text-[15px] leading-relaxed text-on-primary/85">
                  Por eso también cuidamos la accesibilidad de AccessPath: navegación con teclado,
                  textos claros, botones grandes, alto contraste y modo oscuro.
                </p>
                <a
                  routerLink="/mapa"
                  data-cta="accesibilidad"
                  class="mt-6 inline-flex min-h-12 items-center gap-2 rounded-2xl bg-surface px-5 text-[14px] font-semibold text-primary shadow-e1 transition hover:bg-surface-variant"
                >
                  <app-icon name="explore" [size]="19" /> Explorar el mapa
                </a>
              </div>
              <ul class="grid gap-3 text-[14px]">
                <li class="flex items-start gap-3 rounded-2xl bg-on-primary/10 p-4">
                  <app-icon name="keyboard" [size]="21" class="mt-0.5 flex-none" />
                  <span>Navegación completa con teclado y foco visible en todos los controles.</span>
                </li>
                <li class="flex items-start gap-3 rounded-2xl bg-on-primary/10 p-4">
                  <app-icon name="contrast" [size]="21" class="mt-0.5 flex-none" />
                  <span>Contraste alto, modo claro y modo oscuro, y respeto por “reducir movimiento”.</span>
                </li>
                <li class="flex items-start gap-3 rounded-2xl bg-on-primary/10 p-4">
                  <app-icon name="touch_app" [size]="21" class="mt-0.5 flex-none" />
                  <span>Objetivos táctiles amplios, opciones claras y salida sin culpa en cada paso.</span>
                </li>
                <li class="flex items-start gap-3 rounded-2xl bg-on-primary/10 p-4">
                  <app-icon name="privacy_tip" [size]="21" class="mt-0.5 flex-none" />
                  <span>Tu perfil funcional es opcional y puedes borrarlo cuando quieras.</span>
                </li>
              </ul>
            </div>
          </div>
        </section>

        <!-- Preguntas frecuentes -->
        <section
          id="preguntas"
          aria-labelledby="preguntas-title"
          class="scroll-mt-20 border-t border-line bg-surface py-16 sm:py-20"
        >
          <div class="mx-auto max-w-3xl px-4 sm:px-6">
            <p class="text-[12px] font-bold uppercase tracking-wider text-primary">Preguntas</p>
            <h2
              id="preguntas-title"
              class="mt-2 text-balance text-[28px] font-bold leading-tight tracking-tight text-ink sm:text-[36px]"
            >
              Antes de empezar
            </h2>

            <div class="mt-8 flex flex-col gap-3">
              <details
                class="group rounded-2xl border border-line/70 bg-canvas p-5 shadow-e1 open:shadow-e2"
              >
                <summary
                  class="flex min-h-12 cursor-pointer list-none items-center justify-between gap-4 text-[15px] font-semibold text-ink"
                >
                  ¿Necesito cuenta para usar AccessPath?
                  <app-icon
                    name="expand_more"
                    [size]="20"
                    class="flex-none text-ink-3 transition-transform group-open:rotate-180"
                  />
                </summary>
                <p class="mt-3 text-[14px] leading-relaxed text-ink-2">
                  Puedes explorar el mapa sin cuenta. Para guardar sitios, valorar o aportar
                  comentarios y fotos, inicia sesión o entra en el modo demo para probar la
                  experiencia sin registrarte.
                </p>
              </details>
              <details
                class="group rounded-2xl border border-line/70 bg-canvas p-5 shadow-e1 open:shadow-e2"
              >
                <summary
                  class="flex min-h-12 cursor-pointer list-none items-center justify-between gap-4 text-[15px] font-semibold text-ink"
                >
                  ¿Qué significa el semáforo?
                  <app-icon
                    name="expand_more"
                    [size]="20"
                    class="flex-none text-ink-3 transition-transform group-open:rotate-180"
                  />
                </summary>
                <p class="mt-3 text-[14px] leading-relaxed text-ink-2">
                  Verde indica accesible; naranja, accesible con salvedades; rojo, no accesible; y
                  gris, sin datos suficientes. El estado de cada dimensión se muestra por separado y
                  el estado global es siempre el peor resultado con datos, nunca una media.
                </p>
              </details>
              <details
                class="group rounded-2xl border border-line/70 bg-canvas p-5 shadow-e1 open:shadow-e2"
              >
                <summary
                  class="flex min-h-12 cursor-pointer list-none items-center justify-between gap-4 text-[15px] font-semibold text-ink"
                >
                  ¿Tengo que responder todas las preguntas?
                  <app-icon
                    name="expand_more"
                    [size]="20"
                    class="flex-none text-ink-3 transition-transform group-open:rotate-180"
                  />
                </summary>
                <p class="mt-3 text-[14px] leading-relaxed text-ink-2">
                  No. Puedes responder solo las preguntas que quieras, parar cuando quieras y
                  deshacer la última respuesta. También puedes valorar un aspecto y terminar sin
                  añadir nada más.
                </p>
              </details>
              <details
                class="group rounded-2xl border border-line/70 bg-canvas p-5 shadow-e1 open:shadow-e2"
              >
                <summary
                  class="flex min-h-12 cursor-pointer list-none items-center justify-between gap-4 text-[15px] font-semibold text-ink"
                >
                  ¿Puedo añadir solo un comentario o solo una foto?
                  <app-icon
                    name="expand_more"
                    [size]="20"
                    class="flex-none text-ink-3 transition-transform group-open:rotate-180"
                  />
                </summary>
                <p class="mt-3 text-[14px] leading-relaxed text-ink-2">
                  Sí. En la valoración tienes accesos separados para el comentario y la foto. Puedes
                  usar uno, los dos o ninguno: las tres formas de aportar (aspectos, comentario y
                  foto) son opcionales e independientes.
                </p>
              </details>
              <details
                class="group rounded-2xl border border-line/70 bg-canvas p-5 shadow-e1 open:shadow-e2"
              >
                <summary
                  class="flex min-h-12 cursor-pointer list-none items-center justify-between gap-4 text-[15px] font-semibold text-ink"
                >
                  ¿De dónde sale la información?
                  <app-icon
                    name="expand_more"
                    [size]="20"
                    class="flex-none text-ink-3 transition-transform group-open:rotate-180"
                  />
                </summary>
                <p class="mt-3 text-[14px] leading-relaxed text-ink-2">
                  Combinamos un catálogo de lugares con las aportaciones de la comunidad. Cada
                  dimensión muestra cuántas valoraciones la sustentan y el nivel de confianza de los
                  datos.
                </p>
              </details>
            </div>
          </div>
        </section>

        <!-- CTA final -->
        <section class="border-t border-line py-16 sm:py-20">
          <div class="mx-auto max-w-4xl px-4 text-center sm:px-6">
            <h2
              class="text-balance text-[28px] font-bold leading-tight tracking-tight text-ink sm:text-[38px]"
            >
              Tu experiencia puede ayudar a la próxima persona.
            </h2>
            <p class="mx-auto mt-4 max-w-2xl text-[16px] leading-relaxed text-ink-2">
              Entra en AccessPath, consulta la accesibilidad de un lugar o comparte lo que sabes en
              menos de un minuto.
            </p>
            <div class="mt-7 flex flex-col justify-center gap-2.5 sm:flex-row">
              <a
                routerLink="/mapa"
                data-cta="final"
                class="inline-flex min-h-14 w-full items-center justify-center gap-2 rounded-2xl bg-primary px-6 text-[15px] font-semibold text-on-primary shadow-e2 transition hover:brightness-110 sm:w-auto"
              >
                <app-icon name="explore" [size]="20" /> Explorar el mapa
              </a>
              @if (!auth.isAuthenticated()) {
                <a
                  routerLink="/auth"
                  data-cta="login"
                  class="inline-flex min-h-14 w-full items-center justify-center gap-2 rounded-2xl border border-line bg-surface px-6 text-[15px] font-semibold text-ink shadow-e1 transition-colors hover:bg-surface-variant sm:w-auto"
                >
                  <app-icon name="login" [size]="20" /> Entrar o crear cuenta
                </a>
              }
            </div>
            <p class="mt-4 text-[12px] text-ink-3">
              Sin cuenta para explorar · Modo demo sin registro
            </p>
          </div>
        </section>
      </main>

      <footer class="border-t border-line bg-surface py-10">
        <div
          class="mx-auto flex max-w-6xl flex-col gap-8 px-4 sm:px-6 lg:flex-row lg:items-start lg:justify-between"
        >
          <div class="max-w-sm">
            <div class="flex items-center gap-2.5">
              <span
                class="grid size-10 place-items-center rounded-2xl bg-primary text-on-primary"
              >
                <app-icon name="accessibility" [size]="24" />
              </span>
              <span class="text-[18px] font-bold text-ink">AccessPath</span>
            </div>
            <p class="mt-3 text-[13px] leading-relaxed text-ink-2">
              Accesibilidad para todos. Información real contada por quienes viven cada lugar.
            </p>
          </div>

          <nav class="flex flex-wrap gap-x-10 gap-y-4" aria-label="Enlaces del pie">
            <div class="flex min-w-[160px] flex-col">
              <p class="text-[12px] font-bold uppercase tracking-wide text-ink-3">Web app</p>
              <a
                routerLink="/mapa"
                class="inline-flex min-h-12 items-center text-[13px] text-ink-2 hover:text-primary"
                >Explorar el mapa</a
              >
              @if (!auth.isAuthenticated()) {
                <a
                  routerLink="/auth"
                  class="inline-flex min-h-12 items-center text-[13px] text-ink-2 hover:text-primary"
                  >Entrar</a
                >
              }
              <a
                routerLink="/perfil"
                class="inline-flex min-h-12 items-center text-[13px] text-ink-2 hover:text-primary"
                >Perfil de accesibilidad</a
              >
            </div>
            <div class="flex min-w-[160px] flex-col">
              <p class="text-[12px] font-bold uppercase tracking-wide text-ink-3">Proyecto</p>
              <a
                href="#como-funciona"
                class="inline-flex min-h-12 items-center text-[13px] text-ink-2 hover:text-primary"
                >Cómo funciona</a
              >
              <a
                href="#aportar"
                class="inline-flex min-h-12 items-center text-[13px] text-ink-2 hover:text-primary"
                >Aportar</a
              >
              <a
                href="#por-que"
                class="inline-flex min-h-12 items-center text-[13px] text-ink-2 hover:text-primary"
                >Por qué AccessPath</a
              >
              <a
                href="#accesibilidad"
                class="inline-flex min-h-12 items-center text-[13px] text-ink-2 hover:text-primary"
                >Accesibilidad</a
              >
              <a
                href="#preguntas"
                class="inline-flex min-h-12 items-center text-[13px] text-ink-2 hover:text-primary"
                >Preguntas</a
              >
            </div>
          </nav>
        </div>
        <div class="mx-auto mt-8 max-w-6xl border-t border-line px-4 pt-5 sm:px-6">
          <p class="text-[12px] text-ink-3">
            AccessPath · Proyecto de accesibilidad comunitaria. Hecho con cuidado para que ir a
            cualquier sitio no dependa de la suerte.
          </p>
        </div>
      </footer>
    </div>
  `,
})
export class LandingPage {
  protected readonly auth = inject(AuthStore);
  protected readonly theme = inject(ThemeService);
  private readonly router = inject(Router);
  protected readonly demoTab = signal<DemoTab>('aspectos');

  protected enterDemo(): void {
    this.auth.enterDemo();
    void this.router.navigateByUrl('/mapa');
  }
}
