# AccessPath web — Arquitectura

Documento específico del frontend Angular. La app móvil (Compose Multiplatform)
es la referencia funcional y visual; este proyecto replica su experiencia en
móvil y la amplía en escritorio. El plan transversal de backend,
observabilidad y operación vive en
[`../../docs/PLAN_TECNICO_PENDIENTE.md`](../../docs/PLAN_TECNICO_PENDIENTE.md).

- Stack: **Angular 21 LTS**, TypeScript 5.9, **Tailwind CSS 4**, **Vitest**.
- Mapa: Leaflet + OpenStreetMap.
- Backend: Go/Gin + PostgreSQL + Redis (`AccessPath_backend`).
- Repositorio: `accesspath/AccessPath_web`.

---

## 1. Patrón

La estructura replica la de `tiko/frontend` y combina:

| Patrón                         | Qué aporta                                                             |
| ------------------------------ | ---------------------------------------------------------------------- |
| **Feature-based architecture** | El primer nivel es el caso de uso: `explore`, `places`, `saved`...     |
| **Screaming Architecture**     | Al abrir `src/app/` se entiende el producto sin leer código.           |
| **Vertical Slice**             | Cada feature entrega UI, estado y acceso a datos de extremo a extremo. |
| **Monolito modular**           | Una sola app Angular con fronteras explícitas por feature.             |
| **FSD simplificado**           | Capas `app`, `core`, `shared`, `features`.                             |
| **DDD-lite**                   | Dominio de accesibilidad puro + adaptadores HTTP en los bordes.        |

No es microfrontends, ni NgRx global, ni una arquitectura por tipos de fichero
(`components/`, `services/`, `models/`).

### Plataformas

- **Móvil (< 1024 px):** UI 1:1 con `AccessPath_mobile`: mapa a pantalla
  completa, drawer de 300 px, bottom sheet, detalle, contribución, perfil.
- **Escritorio (≥ 1024 px):** sidebar + topbar + contenido; mapa con lista
  lateral, panel de inicio y gestión de sitios guardados y colecciones.
- La web **no rediseña** lo móvil: lo reproduce. Los añadidos web están
  aislados en la capa de escritorio o en acciones extra (guardar sitio).

---

## 2. Principios

1. **La estructura grita el producto.**
2. **Colocación por feature.** Lo que cambia junto, vive junto.
3. **Fronteras explícitas.** Cada feature tiene su `index.ts`.
4. **Dirección de dependencias:** `shared → core → features → app`.
5. **Dominio independiente de Angular.** Modelos y mappers en TypeScript puro.
6. **Estado cerca de la feature.** Stores con `signal()`/`computed()`.
7. **Componentes tontos, páginas listas.** Las páginas orquestan.
8. **Contrato de API mapeado.** La UI nunca consume snake_case ni DTOs.
9. **La accesibilidad no se colapsa.** Nunca hay media ni nota global; el
   estado global es el peor resultado con datos.

---

## 3. Estructura de carpetas

```text
src/app/
├── core/                         # singletons y arranque
│   ├── auth/
│   │   ├── auth-session.service.ts   # tokens, refresh, persistencia
│   │   ├── auth.store.ts             # login/registro/demo/logout
│   │   └── auth.guard.ts             # authGuard / guestGuard
│   ├── config/
│   │   ├── app-config.ts             # APP_CONFIG (API base, fallback demo)
│   │   └── theme.service.ts          # tema oscuro persistido
│   ├── http/
│   │   ├── api-error.ts              # ApiError + envelope { data, error }
│   │   └── auth.interceptor.ts       # Bearer, X-Request-Id, refresh 401
│   ├── layout/
│   │   ├── shell/                    # sidebar + topbar + <router-outlet>
│   │   ├── sidebar/
│   │   ├── topbar/
│   │   ├── mobile-drawer/            # drawer 1:1 de la app
│   │   ├── mobile-header/            # cabecera de pantallas móviles
│   │   ├── navigation-counts.service.ts
│   │   └── drawer.service.ts
│   └── ui/toast.service.ts
│
├── shared/                       # reutilizable, sin negocio
│   ├── domain/format.ts
│   └── ui/
│       ├── button/
│       ├── text-field/
│       ├── modal/                # md / lg, foco atrapado y Escape
│       ├── switch/
│       ├── icon/                 # set Lucide + fallback
│       ├── logo/                 # marca SVG con IDs únicos y onInk
│       ├── focus-trap/
│       ├── skeleton/
│       ├── spinner/
│       ├── empty-state/
│       └── toast-host/
│
├── features/
│   ├── auth/
│   │   └── pages/auth/
│   ├── explore/                  # mapa + búsqueda + filtros (LandingScreen)
│   │   ├── components/           # search-bar, map-canvas, controls, sheet
│   │   ├── data-access/          # explore.store, places-list.store
│   │   ├── pages/explore/
│   │   ├── pages/list/
│   │   └── index.ts
│   ├── places/                   # dominio y detalle del lugar
│   │   ├── domain/               # place.model, accessibility.models, accessibility-summary, fit.models
│   │   ├── data-access/          # http, mappers, stores, demo
│   │   ├── components/           # tarjeta y modal de accesibilidad, place-pin,
│   │   │                         # galería, submissions, acciones de denuncia
│   │   ├── pages/detail/
│   │   ├── pages/experience/
│   │   └── index.ts
│   ├── saved/                    # sitios guardados + colecciones
│   ├── reviews/                  # mis valoraciones (historial local)
│   ├── profile/                  # perfil funcional opt-in
│   ├── settings/                 # apariencia, cuenta, privacidad
│   └── home/                     # panel de escritorio
│
├── app.ts
├── app.html                      # <router-outlet /> + drawer + snackbar
├── app.config.ts
└── app.routes.ts
```

---

## 4. Reglas de dependencia

```text
app ─────► features ─────► core ─────► shared
 │            │             │
 └────────────┴─────────────┴──────► shared
```

| Origen       | Puede importar                                                                                              |
| ------------ | ----------------------------------------------------------------------------------------------------------- |
| `shared`     | Solo Angular y librerías externas. Nunca `core` ni `features`.                                              |
| `core`       | `shared`. Nunca `features`. Los contadores que necesita el layout se publican en `NavigationCountsService`. |
| `features/x` | `core`, `shared`, su propio código y la **API pública** de otra feature (`features/y`).                     |
| `app`        | Todo; es el compositor.                                                                                     |

- Sin imports profundos entre features: solo `features/places`, no
  `features/places/data-access/...`.
- Las features no comparten estado directamente: se comunican por rutas,
  `core` o la API pública.
- `shared/ui` no conoce el dominio de accesibilidad: recibe primitivas o usa
  proyección de contenido.
- La UI no ve DTOs; se mapean en `data-access/mappers.ts`.

---

## 5. Dominio de accesibilidad

`features/places/domain/accessibility.models.ts` es la traducción del modelo
Kotlin:

- `AccessibilityState`: `green | yellow | red | no_data` (accesible, con
  salvedades, no accesible, sin datos), con etiquetas y colores en
  `ACCESSIBILITY_STATE_META`. El punto usa `dotClass = bg-marker-*` y el
  marcador `markerHex` de la paleta `marker-*`.
- `DimensionScore` / `CriterionScore` / `Confidence`: semáforo por dimensión y
  confianza como ejes separados. `CriterionScore` incluye `shortLabel`,
  `answer` (`label` + `shortLabel`, nullable) y `dependsOnCriterionId`
  (nullable); los mappers usan `''` y `null` por defecto para servidores
  antiguos.
- `accessibility-summary.ts`: funciones puras para textos cortos y resúmenes:
  `criterionName` / `criterionAnswer` (caen a la pregunta o al estado si
  faltan), `visibleCriteria` (oculta criterios dependientes sin datos cuando no
  aplica el padre), `sectionSummary` (resumen de sección sin mirar
  `dimension.state`), `fitLines` (una línea por estado de «Apto para mí»),
  `sectionsToOpen` y `joinNames`.
- `Fit`: resultado de «Apto para mí» (`encaja`, `con_reservas`, `no_encaja`,
  `faltan_datos`). `FIT_RESULT_META` asigna a cada clave su `state` del
  semáforo y la etiqueta; `con_reservas` es «Encaja con salvedades».
- `PlaceDetail`, `PlaceSubmission`, `NextQuestion`, `ContributionResult`.
- `FUNCTIONAL_NEEDS`: necesidades opt-in que casan con `profile_tags`.

`features/places/domain/place.model.ts` contiene `Place`, categorías y
`MapBounds`.

El estado global de un lugar nunca se calcula en el cliente: lo devuelve el
backend (`overall_state`). El cliente solo lo pinta. El resultado de «Apto para
mí» también lo calcula el servidor y puede matizar el color del marcador, pero
el cliente no recalcula nada.

---

## 6. Estado

- `ExploreStore` (mapa): región visible, lugar seleccionado, ubicación, zoom,
  filtros y modo demo. Es la traducción de `LandingViewModel.kt`.
- `PlaceDetailStore`: detalle, submissions, necesidades del perfil y fallback
  demo.
- `ContributeStore`: pregunta actual, respuestas, deshacer, comentario.
  `answeredCount` cuenta todas y `definedCount` solo las respuestas con datos
  (los «No lo sé» no cuentan para el cierre). El orden de preguntas lo decide
  el servidor.
- `PlacesListStore`: filtros de servidor, búsqueda, paginación y «Apto para
  mí» por lotes. Expone `groupsMode` y un `computed` `groups` con los grupos
  «Encajan contigo», «Con salvedades», «No encajan» y «Faltan datos», sin los
  vacíos y con el motivo (`reason`) por fila.
- `SavedStore`: colecciones + persistencia local por usuario/demo. Conserva
  `overall_state` y `dimensions` que llegan en listas y colecciones.
- `ProfileStore`: perfil funcional opt-in.
- `ReviewsStore`: historial local de valoraciones (el backend aún no expone
  «mis submissions»; ver plan técnico).
- `AuthStore` + `AuthSessionService`: sesión, refresh y modo demo.

Reglas:

- `signal()` para estado, `computed()` para derivados.
- `effect()` solo para side effects reales (localStorage, clase del tema,
  sincronizar contadores).
- Estado de servidor y de UI separados.
- El refresh del token es _single-flight_ y se hace con `HttpBackend` para no
  re-entrar en la cadena de interceptores.

---

## 7. Rutas

```ts
/auth                         // login/registro (guestGuard)
/                             // landing pública
/mapa                         // mapa (full bleed)
/lista                        // lista de lugares
/inicio                       // panel escritorio
/guardados                    // authGuard
/mis-valoraciones             // authGuard
/lugares/:idSlug              // detalle público (123 o 123-slug)
/lugares/:id/experiencia      // authGuard; /valorar redirige aquí
/perfil                       // authGuard
/perfil/prioridades           // authGuard
/ajustes                      // público (+ seguridad y eliminar cuenta)
/** -> página no encontrada
```

El `Shell` decide el layout: sidebar/topbar en escritorio y solo el outlet en
móvil. Las páginas móviles aportan su cabecera (`app-mobile-header`).

---

## 8. Tailwind y tokens

Los tokens están en `src/styles.css`; el modo oscuro se activa con `.dark` en
`<html>` y no es una inversión. La paleta vigente es la morada de AccessPath
(claro / oscuro):

| Token (`--ap-*`)        | Claro                    | Oscuro                   | Uso                                      |
| ----------------------- | ------------------------ | ------------------------ | ---------------------------------------- |
| `background`            | `#fafafa`                | `#121212`                | Fondo de página                          |
| `surface`               | `#ffffff`                | `#1e1e1e`                | Tarjetas, barras, hojas                  |
| `surface-variant`       | `#f5f5f5`                | `#2d2d2d`                | Chips, inputs, estados vacíos            |
| `line`                  | `#e4e4e4`                | `#3d3d3d`                | Separadores y bordes suaves              |
| `line-strong`           | `#757575`                | `#8a8a8a`                | Bordes de control y divisores fuertes    |
| `ink` / `icon`          | `#1f1f1f`                | `#e1e1e1`                | Texto principal e iconos                 |
| `ink-2`                 | `#5c5c5c`                | `#b0b0b0`                | Texto secundario y subtítulos            |
| `ink-3`                 | `#6e6e6e`                | `#a0a0a0`                | Texto auxiliar y metadatos               |
| `primary`               | `#6200ee`                | `#bb86fc`                | Acento morado: acción, selección y firma |
| `primary-variant`       | `#3700b3`                | `#cfa8ff`                | Hover de acción primaria                 |
| `on-primary`            | `#ffffff`                | `#000000`                | Texto/icono sobre `primary`              |
| `access-green` / `-bg`  | `#1b5e20` / `#e8f5e9`    | `#81c784` / `#1b3d1f`    | Semáforo: accesible                      |
| `access-yellow` / `-bg` | `#b34700` / `#fff3e0`    | `#ffb74d` / `#4a2800`    | Semáforo: con salvedades                 |
| `access-red` / `-bg`    | `#c62828` / `#ffebee`    | `#e57373` / `#4a1c1c`    | Semáforo: no accesible                   |
| `access-grey` / `-bg`   | `#616161` / `#f0f0f0`    | `#bdbdbd` / `#424242`    | Semáforo: sin datos                      |
| `marker-green`          | `#34a853`                | `#34a853`                | Marcador: accesible                      |
| `marker-yellow`         | `#fbbc04`                | `#fbbc04`                | Marcador: con salvedades                 |
| `marker-red`            | `#ea4335`                | `#ea4335`                | Marcador: no accesible                   |
| `marker-grey`           | `#757575`                | `#757575`                | Marcador: sin datos                      |
| `tint`                  | `#efe5fd`                | `#35274d`                | Fondo del menú activo                    |

`@theme inline` expone los tokens como utilidades (`bg-canvas`, `bg-surface`,
`text-ink`, `text-ink-2`, `border-line`, `bg-primary`, `bg-access-*`,
`bg-marker-*`, `bg-tint`, etc.). `--ap-secondary`, `--ap-success`,
`--ap-warning`, `--ap-error`, `--ap-error-container`, `--ap-on-error-container`
y `--ap-star` completan los tokens semánticos y también están mapeados.

- Colores de estado: `green` = accesible, `yellow` = con salvedades, `red` = no
  accesible, `no_data` = sin datos. El color va siempre acompañado de texto o
  punto; el texto de estado usa `text-access-*`, nunca el ámbar como letra.
- El marcador del mapa tiene paleta propia e igual en claro y oscuro:
  `--ap-marker-*`. `ACCESSIBILITY_STATE_META` usa `dotClass = bg-marker-*` y
  `markerHex` (`no_data` = `#757575`).
- `index.html` fija `theme-color` `#fafafa` / `#121212` y
  `manifest.webmanifest` usa los mismos colores; incluye `icon-maskable-512.png`
  con `"purpose": "maskable"` y los iconos nuevos de `public/`.
- Nunca se usan clases dinámicas construidas con strings: las variantes de
  color viven en mapas estáticos (`ACCESSIBILITY_STATE_META`) para que Tailwind
  las detecte.
- La tabla completa de contrastes y reglas de uso vive en
  [`../../docs/REGLAS_UI.md`](../../docs/REGLAS_UI.md). Si se cambia un token,
  se actualiza también `Theme.kt` y `WcagContrastTest` (la app móvil alinea la
  paleta en la fase 5; hasta entonces conserva la anterior).

### Logo, modal e iconos

- **Logo (`shared/ui/logo`):** SVG con la marca completa a partir de 48 px y la
  versión simplificada por debajo (`small = markSize < 48`, sin línea
  discontinua). Cada instancia obtiene IDs únicos de `clipPath` y `mask` con
  `LogoIdService` para poder repetir el logo en la misma página, incluido SSR.
  Inputs: `markSize`, `wordSize`, `wordmark` y `onInk`; con `onInk` el símbolo
  se pinta blanco sobre paneles de tinta y el wordmark usa `text-canvas`.
- **Modal (`shared/ui/modal`):** `size = 'md' | 'lg'` (por defecto `md`). Con
  `lg` ocupa toda la pantalla en móvil sin esquinas redondeadas y hasta
  `sm:max-w-[960px]` en escritorio; el botón de cerrar añade el texto «Cerrar».
  El foco atrapado, Escape y la devolución del foco siguen en `appFocusTrap`.
- **Iconos (`shared/ui/icon`):** set Lucide indexado por nombres de Material.
  Incluye `warning`, `cancel`, `help`, `filter_list` y `more_horiz`; un nombre
  desconocido cae en `place` en vez de romper la plantilla. La navegación usa
  `home`, `bookmark_border` y `rate_review`.

---

## 9. Mapa

- `MapCanvas` crea un `L.Map` con teselas OSM, controles propios y un
  `divIcon` por lugar.
- El marcador es único: `placePinSvg(state)` en `places/components/place-pin.ts`
  (misma forma siempre, solo cambia el color), tamaño `27×39` y ancla
  `[13.5, 39]`. No lleva insignia con ✓ ! × ?. `app-place-pin` usa la misma
  forma para listas y tarjetas.
- Color del marcador: si hay resultado de «Apto para mí», el de su
  `FIT_RESULT_META[result].state` (`encaja` verde, `con_reservas` amarillo,
  `no_encaja` rojo, `faltan_datos` gris); si no, el `overallState` del lugar.
  El `title`, el `alt` y el `aria-label` dicen lo mismo que el color («Apto para
  mí: …» o la etiqueta del estado).
- `moveend` emite `MapBounds` → `ExploreStore.loadArea()`.
- `click` emite `mapClick` → cierra la ficha seleccionada. Leaflet solo dispara
  `click` en un clic/toque sin arrastre ni zoom; los marcadores usan
  `bubblingMouseEvents: false` para no propagar el clic al mapa. Enter y Espacio
  abren la ficha desde el teclado.
- «Buscar en esta zona» aparece si el centro se ha movido ≥30 % o el zoom
  cambió lo suficiente.
- El contenedor de Leaflet crea su propio contexto de apilado para que el
  buscador, los controles y el sheet queden siempre por encima.
- La lista lateral de escritorio muestra `<app-place-pin>`, nombre y el texto
  del resultado («Apto para mí» o `overall_state`), con `aria-pressed` y
  `bg-tint` en el seleccionado, skeleton durante la carga y la leyenda del
  semáforo en el pie (solo en el mapa; Inicio ya no la muestra).
- La ficha (`app-place-sheet`) mide como máximo `max-w-xl` (576 px) y entra/sale
  con `animate.enter` / `animate.leave` (`sheet-enter` / `sheet-leave`).
  Contiene marcador + texto del resultado, hasta cuatro dimensiones con datos
  (`<dl>` con punto y etiqueta), y los botones «Ver el sitio» (principal) y
  «Cómo llegar» (Google Maps). Mantiene handle, arrastre para cerrar, botón de
  cerrar, Escape y devolución del foco.

---

## 10. Ficha del lugar y componentes

`pages/detail/detail.page.ts` carga el detalle y también el `Fit` de «Apto para
mí» (una sola petición, compartida entre la tarjeta y el modal). El orden móvil
es: nombre; dirección con «Cómo llegar» y copiar; tarjeta de accesibilidad;
descripción si la hay; comentarios; «Contar mi experiencia»; fotos. Guardar es
un icono en la cabecera móvil. En escritorio, las acciones van bajo el título y
el contenido usa dos columnas (`min-[1150px]:grid-cols-[1.35fr_1fr]`): tarjeta
y fotos a la izquierda, comentarios a la derecha; por debajo de ese ancho, una
columna con comentarios al final. «Cómo llegar» usa la misma URL de Google Maps
que `directionsUrl()` de `place-sheet.ts`; copiar la dirección se conserva como
acción secundaria y los skeletons siguen la forma nueva.

- **`AccessibilityCard`** (`accessibility-card.ts`): sustituye al mini semáforo
  de la página y a `fit-card.ts` (eliminado junto con `COLLAPSED_THRESHOLD`,
  `expanded`, `visibleDimensions` y `hiddenCount`).
  - Con perfil disponible: marcador + `fit.label` como título y debajo
    `fitLines()`, una línea por estado con punto, nombre del estado y texto.
  - Sin sesión, perfil o consentimiento: título «Accesibilidad» sin veredicto y
    las mismas líneas con los criterios `isBlocking` (`blockingLines`).
  - Sin ningún dato (`visibleCriteria` sin estados con datos): «Aún no hay datos
    de accesibilidad» y botón «Contar mi experiencia».
  - Mantiene la invitación al perfil de `fit-card.ts` con sus dos textos
    (`no_consent` / sin perfil), solo para quien tiene sesión real.
  - Al pie, siempre, «Ver toda la accesibilidad» con `aria-haspopup="dialog"`.
- **`AccessibilityDetailModal`**: modal `size="lg"`. Las dimensiones van en el
  orden de la API y se ocultan las que no tienen criterios tras
  `visibleCriteria()`, que también oculta criterios dependientes sin datos
  cuando el padre no aplica (p. ej. «Barras de apoyo» en un sitio sin aseo).
  Cada fila es `<dl>/<dt>/<dd>` con nombre corto, respuesta y punto a la
  derecha; si hay `answer` se muestra su texto corto y el estado va en
  `sr-only`; si no, se muestra la etiqueta del estado. Bajo la fila, solo si
  procede: «Opiniones divididas» (`conflict`) y «Ver N fotos» con
  `photosForCriterion`. En escritorio, dos columnas y todo abierto. En móvil,
  secciones plegables: la cabecera es un `<button>` con `aria-expanded` dentro
  de un `<h3>`, con nombre y `sectionSummary()`; al abrir se despliegan las de
  `sectionsToOpen()` y arriba hay «Abrir todo» / «Cerrar todo». La cabecera no
  usa `dimension.state` (solo resumiría los imprescindibles). Pie: «Último
  dato: … Es orientativo, confírmalo con el sitio antes de ir.» y enlace
  «Cambiar mis prioridades». Ya no aparecen «Para ti», «Ver el resto» ni el
  número de respuestas por criterio.
- **`PhotoGallery`**: tres miniaturas con su etiqueta; la tercera abre el visor
  si hay más (`+N`). Sin fotos conserva la tarjeta neutra tocable para añadir
  una foto.
- **`SubmissionCard`**: nombre y fecha (`dayMonth`) en una línea, texto y
  fotos. Se quitaron el avatar y el «Resumen de respuestas» de los comentarios.
- **`SubmissionActions`**: el botón de denunciar/bloquear es el icono
  `more_horiz` de 44 px con `aria-label="Opciones del comentario de {nombre}:
  denunciar o bloquear"`. El modal que abre no cambia.
- **«Tu experiencia»**: se queda en una línea («Ya lo has contado: 5 respuestas
  y 2 fotos» y variantes) y el botón pasa a «Editar mi experiencia».
- **Otros:** `FIT_RESULT_META` usa `state: AccessibilityState` en lugar de
  `glyph`/`markerHex` y la etiqueta de `con_reservas` es «Encaja con
  salvedades». `CriterionScore` y `api.types.ts`/`mappers.ts` incorporan
  `shortLabel`, `answer` y `dependsOnCriterionId`; `demo-places.ts` y
  `contribute.store.ts` rellenan textos cortos de verdad.

---

## 11. Experiencia, listas, guardados e inicio

- **Contar mi experiencia (`experience.page.ts`):** `INITIAL_QUESTIONS = 5` y
  `MORE_QUESTIONS = 3`; el orden lo decide el servidor. El progreso combina el
  camino SVG (`aria-hidden`) con «Pregunta X de Y» en una zona
  `aria-live="polite"`; en la segunda tanda hay tres paradas y, si el servidor
  se queda sin preguntas, el total se acorta al contestado. Las opciones van en
  una sola lista con separadores y 60 px de alto por opción. Al terminar,
  «Has contestado N preguntas. Gracias.» usa `definedCount` (no cuenta los «No
  lo sé»), con «Responder 3 más» si quedan preguntas y «Cambiar la respuesta
  anterior» como deshacer. El aviso de fotos es solo «Evita que salgan caras o
  matrículas: las fotos son públicas.»; la frase de ubicación y metadatos se
  quitó solo aquí (sigue en `legal-docs.ts`) y el procesado de fotos no cambia.
- **Lugares (`list.page.ts`):** buscador + `<select>` «Todos los tipos» (llama
  a `store.setCategories()`); si la URL trae varias categorías se muestra
  «Varios tipos» sin perderlas. `<app-criteria-filters>` sigue plegado debajo
  del buscador. Con «Apto para mí» disponible, grupos `<details>` (los dos
  primeros abiertos, vacíos ocultos) desde `store.groups`; sin perfil, una
  sola lista con marcador y etiqueta de `overall_state`. Cada fila lleva
  `<app-place-pin>`, nombre, dirección y, en grupos con pegas, el motivo de
  `fit.reservations`/`fit.failed` con `short_label` y «… y N más» si hay más de
  dos. Se mantienen «Mostrando N de M», «Cargar más lugares», filtros,
  reintentar, vacío y modo demo; mientras se calcula «Apto para mí» se muestra
  el skeleton y los sitios no saltan de grupo, con `aria-busy` y estado
  `sr-only`.
- **Sitios guardados (`saved.page.ts`):** lista en una sola columna (sin
  rejilla de tarjetas): marcador, nombre, dirección y estado a la derecha
  («Encaja contigo» o «Encaja con salvedades: …»). En móvil el estado sustituye
  a la dirección. Quitar de guardados sigue disponible con icono `bookmark` de
  44 px al final de cada fila. Las listas son pestañas subrayadas con botones
  `aria-pressed` dentro de un `role="group"` (sin `role="tab"`), y «Nueva
  colección» pasa a «Nueva lista» en todos los textos. `overall_state` y
  `dimensions` llegan por `mapPlaceFromDto`/`mapSavedPlace` y se conservan al
  fusionar snapshots locales.
- **Inicio (`home.page.html`):** sin cajas de contadores ni leyenda del
  semáforo. Queda «Buscamos sitios para …» con enlaces a perfil y prioridades,
  tres sitios guardados con la misma fila de Guardados y lo último que has
  contado (tres valoraciones con `dayMonth` y enlace a editar), además del
  estado vacío, el aviso de modo demo y la cabecera móvil. El menú lateral usa
  `home`, `bookmark_border` y `rate_review` (también en el sidebar de
  escritorio) en lugar de `dashboard`, `favorite` y `star`.
- **Resto de pantallas:** landing pública, Mis valoraciones, Perfil,
  Prioridades, Ajustes, Acceso y `legal-nav` adoptan la paleta morada,
  tipografía de 15/17 px, objetivos de 44 px y menos cajas. La landing usa la
  imagen estática `public/mapa-ejemplo.webp` en el hero con atribución de
  OpenStreetMap y sin cifras ni opiniones inventadas. Perfil usa lista de
  casillas, Prioridades una tabla de radios, Ajustes secciones con filas
  enlazadas y Acceso el panel de marca en `primary` con pestañas subrayadas
  `aria-pressed`. Textos legales, consentimientos y lógica de formularios no
  cambian.

## 12. Datos y fallback demo

- `PlacesHttp`, `SavedHttp`, `ContributionsHttp`, `ProfileHttp` encapsulan el
  backend Go y lanzan `ApiError` normalizado.
- `mappers.ts` convierte DTOs snake_case a dominio. `PlaceDto`/`SavedPlaceDto`
  incluyen `overall_state` y `dimensions` opcionales; `mapPlaceFromDto` y
  `mapSavedPlace` los mapean (con `no_data` y `[]` por defecto para servidores
  antiguos), de modo que listas y colecciones ya pintan el estado real.
- Si el backend no responde y `APP_CONFIG.demoFallback` está activo, el mapa y
  el detalle usan el catálogo demo de Oviedo/Asturias (`demo-places.ts`): 14
  sitios reales extraídos de Overture Maps (`overture_oviedo.parquet`) con
  datos de accesibilidad sintéticos. La UI lo marca siempre: snackbar, chip
  «Modo demo», badge «Demo · Oviedo», aviso en contribución y atribución
  «© Overture Maps Foundation (CDLA-Permissive 2.0)».
- En modo demo el mapa se centra en Oviedo (`DEFAULT_MAP_CENTER`, zoom 14)
  aunque el GPS esté en otra ciudad.
- El modo demo nunca llama a endpoints de escritura reales: guardados, perfil
  y valoraciones se simulan o persisten en `localStorage`.

---

## 13. Accesibilidad

Reglas completas en [`../../docs/REGLAS_UI.md`](../../docs/REGLAS_UI.md).

- Contraste WCAG AA en ambos temas; la paleta morada se comparte con la app
  móvil (alineación móvil pendiente de la fase 5).
- El color nunca es la única señal: los chips llevan texto y los marcadores
  llevan `title`, `alt` y `aria-label` coherentes con su color; los puntos de
  estado van acompañados de su etiqueta.
- `aria-pressed` en filtros, guardado y pestañas de listas guardadas;
  `aria-current` en navegación; `aria-expanded` en desplegables y secciones
  plegables; `aria-live` en snackbars, contador del visor y progreso de
  «Contar mi experiencia» («Pregunta X de Y»); `aria-haspopup="dialog"` en
  «Ver toda la accesibilidad». Los grupos de la lista usan `<details>` nativos
  y las filas de quitar de guardados tienen 44 px.
- El modal `lg` atrapa el foco, cierra con Escape, devuelve el foco al botón y
  en móvil es pantalla completa; las filas usan `<dl>/<dt>/<dd>` y el estado
  oculto para lectores va en `sr-only`.
- Targets de 44–56 px en móvil.
- Foco visible propio en inputs y contenedores; `prefers-reduced-motion`
  desactiva animaciones.
- Iconos decorativos con `aria-hidden`; iconos informativos con `label`.

---

## 14. Testing

- **Dominio/mappers:** tests puros de estados, contribuciones, detección de
  alias, `accessibility-summary.spec.ts` y mappers de los campos nuevos.
- **Componentes:** `accessibility-card.spec.ts`, `accessibility-detail-modal.spec.ts`
  y `submission-card.spec.ts` cubren los textos, el modal `lg`, las secciones
  plegables y la ausencia de «Para ti» / «Ver el resto» / resumen de respuestas.
- **Catálogo demo:** consistencia de estados, coordenadas y dimensiones.
- **App:** bootstrap con `HttpClientTesting` y router vacío.
- Comandos: `npm test`, `npm run build`.
- Próximos pasos: contract testing contra OpenAPI, axe en páginas críticas y
  Playwright para `mapa → detalle → experiencia → guardado`.

---

## 15. Reglas de oro

1. Si un fichero cambia por dos motivos distintos, está en la feature
   equivocada.
2. Si dos features se importan entre sí, falta un contrato en `core`.
3. Si `shared` conoce `Place`, ya no es shared.
4. Si la UI calcula el estado global de accesibilidad, la regla está mal
   ubicada.
5. Si una página hace `http.get`, falta `data-access`.
6. Si el layout importa una feature, debe pasar por `core`.
7. Si un componente móvil se separa de Compose sin motivo, la paridad se
   rompe: actualizar `docs/paridad-mobile.md`.
