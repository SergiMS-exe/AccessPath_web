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
│       ├── modal/
│       ├── switch/
│       ├── icon/
│       ├── spinner/
│       ├── empty-state/
│       └── toast-host/
│
├── features/
│   ├── auth/
│   │   └── pages/auth/
│   ├── explore/                  # mapa + búsqueda + filtros (LandingScreen)
│   │   ├── components/           # search-bar, map-canvas, controls, sheet
│   │   ├── data-access/          # explore.store
│   │   ├── pages/explore/
│   │   └── index.ts
│   ├── places/                   # dominio y detalle del lugar
│   │   ├── domain/               # place.model, accessibility.models
│   │   ├── data-access/          # http, mappers, stores, demo
│   │   ├── components/           # chips, galería, modal, submissions
│   │   ├── pages/detail/
│   │   ├── pages/contribute/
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

- `AccessibilityState`: `green | yellow | red | no_data`, con etiquetas y
  colores en `ACCESSIBILITY_STATE_META`.
- `DimensionScore` / `CriterionScore` / `Confidence`: semáforo por dimensión y
  confianza como ejes separados.
- `PlaceDetail`, `PlaceSubmission`, `NextQuestion`, `ContributionResult`.
- `FUNCTIONAL_NEEDS`: necesidades opt-in que casan con `profile_tags`.

`features/places/domain/place.model.ts` contiene `Place`, categorías y
`MapBounds`.

El estado global de un lugar nunca se calcula en el cliente: lo devuelve el
backend (`overall_state`). El cliente solo lo pinta.

---

## 6. Estado

- `ExploreStore` (mapa): región visible, lugar seleccionado, ubicación, zoom,
  filtros y modo demo. Es la traducción de `LandingViewModel.kt`.
- `PlaceDetailStore`: detalle, submissions, necesidades del perfil y fallback
  demo.
- `ContributeStore`: pregunta actual, respuestas, deshacer, comentario.
- `SavedStore`: colecciones + persistencia local por usuario/demo.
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
/auth                     // login/registro (guestGuard)
/                         // mapa (full bleed)
/inicio                   // panel escritorio
/guardados                // authGuard
/mis-valoraciones         // authGuard
/lugares/:id              // detalle público
/lugares/:id/valorar      // authGuard
/perfil                   // authGuard
/ajustes                  // público
/** -> /
```

El `Shell` decide el layout: sidebar/topbar en escritorio y solo el outlet en
móvil. Las páginas móviles aportan su cabecera (`app-mobile-header`).

---

## 8. Tailwind y tokens

Los tokens están en `src/styles.css` y son un port de `Theme.kt`. La tabla
completa de colores, contrastes y reglas de uso vive en
[`../../docs/REGLAS_UI.md`](../../docs/REGLAS_UI.md):

```css
:root {
  --ap-primary: #6200ee;
  --ap-ink-2: #5c5c5c;
  --ap-success: #157347;
  --ap-warning: #a34600;
  --ap-access-green: #1b5e20;
  --ap-access-yellow: #b34700;
  --ap-access-red: #c62828;
  --ap-access-grey: #616161;
}
.dark {
  /* paleta oscura de Theme.kt: no es una inversión */
}
@theme inline {
  --color-primary: var(--ap-primary);
  --color-access-green: var(--ap-access-green);
  /* ... */
}
```

- Uso: `bg-surface`, `text-ink`, `text-ink-2`, `border-line`, `bg-primary`.
- El modo oscuro se activa con la clase `.dark` en `<html>`; el mapa invierte
  las teselas con un filtro CSS.
- Nunca se usan clases dinámicas construidas con strings: las variantes de
  color viven en mapas estáticos (`ACCESSIBILITY_STATE_META`) para que Tailwind
  las detecte.
- Los tokens corregidos (`textSecondary`, `success`, `warning`,
  `access-yellow`, `secondary`) cumplen WCAG AA en claro y oscuro; si se
  cambia uno, se actualiza también `Theme.kt` y `WcagContrastTest`.

---

## 9. Mapa

- `MapCanvas` crea un `L.Map` con teselas OSM, controles propios y un
  `divIcon` por lugar.
- Colores de marcador equivalentes a Google Maps: verde, naranja, rojo; azul
  para «sin datos».
- `moveend` emite `MapBounds` → `ExploreStore.loadArea()`.
- `click` emite `mapClick` → cierra la ficha seleccionada. Leaflet solo dispara
  `click` en un clic/toque sin arrastre ni zoom; los marcadores usan
  `bubblingMouseEvents: false` para no propagar el clic al mapa.
- «Buscar en esta zona» aparece si el centro se ha movido ≥30 % o el zoom
  cambió lo suficiente.
- El contenedor de Leaflet crea su propio contexto de apilado para que el
  buscador, los controles y el sheet queden siempre por encima.
- La ficha (`app-place-sheet`) mide como máximo `max-w-xl` (576 px) y entra/sale
  con `animate.enter` / `animate.leave` (`sheet-enter` / `sheet-leave`).

---

## 10. Datos y fallback demo

- `PlacesHttp`, `SavedHttp`, `ContributionsHttp`, `ProfileHttp` encapsulan el
  backend Go y lanzan `ApiError` normalizado.
- `mappers.ts` convierte DTOs snake_case a dominio.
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

## 11. Accesibilidad

Reglas completas en [`../../docs/REGLAS_UI.md`](../../docs/REGLAS_UI.md).

- Contraste WCAG AA en ambos temas (misma paleta corregida que la app móvil).
- El color nunca es la única señal: los chips llevan texto.
- `aria-pressed` en filtros y guardado; `aria-current` en navegación;
  `aria-expanded` en desplegables y dimensiones; `aria-live` en snackbars y
  contador del visor.
- Targets de 44–56 px en móvil.
- Foco visible propio en inputs y contenedores; `prefers-reduced-motion`
  desactiva animaciones.
- Iconos decorativos con `aria-hidden`; iconos informativos con `label`.

---

## 12. Testing

- **Dominio/mappers:** tests puros de estados, contribuciones y detección de
  alias.
- **Catálogo demo:** consistencia de estados, coordenadas y dimensiones.
- **App:** bootstrap con `HttpClientTesting` y router vacío.
- Comandos: `npm test`, `npm run build`.
- Próximos pasos: contract testing contra OpenAPI, axe en páginas críticas y
  Playwright para `mapa → detalle → valorar → guardado`.

---

## 13. Reglas de oro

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
