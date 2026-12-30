# Paridad con AccessPath Mobile

Referencia: `AccessPath_mobile/composeApp/src/commonMain/kotlin/org/s3m4su/accesspath/`.
La regla es: **en móvil (< 1024 px) la web se comporta y se ve como la app**; en
escritorio se amplía sin alterar esa base.

Tras las fases 2, 3 y 4 (web), la web ya usa la paleta morada, el marcador
único, el logo nuevo, la ficha rediseñada, la experiencia por lotes 5+3, las
listas agrupadas, guardados en columna y el inicio nuevo. La app móvil mantiene
todavía la paleta azul y los componentes anteriores: los puntos de alineación
están marcados como **pendientes de la fase 5** en este documento y en el
código móvil.

## Tokens

La paleta de la web es la de `src/styles.css` (`:root` y `.dark`). En móvil,
`Theme.kt` debe adoptar los mismos valores en la fase 5 (pendiente); hasta
entonces conserva la paleta anterior.

| Token web / `--ap-*`     | Claro     | Oscuro    | Uso                                                         |
| ------------------------ | --------- | --------- | ----------------------------------------------------------- |
| `background`             | `#fbf9fe` | `#121212` | Fondo de página                                             |
| `surface`                | `#ffffff` | `#1e1e1e` | Tarjetas, barras, hojas                                     |
| `surface-variant`        | `#f3eefb` | `#2b2636` | Chips, inputs, estados vacíos                               |
| `line`                   | `#e4e4e4` | `#3d3d3d` | Separadores y bordes suaves                                 |
| `line-strong`            | `#757575` | `#8a8a8a` | Bordes de control y divisores fuertes                       |
| `ink` / `icon`           | `#1f1f1f` | `#e1e1e1` | Texto principal e iconos                                    |
| `ink-2`                  | `#5c5c5c` | `#b0b0b0` | Texto secundario, subtítulos                                |
| `ink-3`                  | `#666666` | `#a8a8a8` | Texto auxiliar, metadatos                                   |
| `primary`                | `#6200ee` | `#bb86fc` | Acento morado: acción principal, selección y firma          |
| `primary-variant`        | `#3700b3` | `#cfa8ff` | Hover de acción primaria                                    |
| `on-primary`             | `#ffffff` | `#000000` | Texto/icono sobre `primary`                                 |
| `secondary`              | `#0f766e` | `#5ec8bd` | Acento secundario                                           |
| `success`                | `#157347` | `#5fd39a` | Confirmación y check                                        |
| `warning`                | `#a34600` | `#e8b15c` | Avisos y «Modo demo»                                        |
| `error`                  | `#b00020` | `#f08080` | Errores                                                     |
| `error-container`        | `#fdecea` | `#3a1a1f` | Fondo de error                                              |
| `on-error-container`     | `#8c1d18` | `#ffb4ab` | Texto sobre `error-container`                               |
| `star`                   | `#b45309` | `#e8b15c` | Estrellas (no se usa para accesibilidad)                    |
| `access-green` / `-bg`   | `#1b5e20` / `#e8f5e9` | `#81c784` / `#1b3d1f` | Semáforo: accesible                         |
| `access-yellow` / `-bg`  | `#b34700` / `#fff3e0` | `#ffb74d` / `#4a2800` | Semáforo: con salvedades                    |
| `access-red` / `-bg`     | `#c62828` / `#ffebee` | `#e57373` / `#4a1c1c` | Semáforo: no accesible                      |
| `access-grey` / `-bg`    | `#616161` / `#f0f0f0` | `#bdbdbd` / `#424242` | Semáforo: sin datos                         |
| `marker-green`           | `#34a853` | `#34a853` | Marcador del mapa: accesible                                |
| `marker-yellow`          | `#fbbc04` | `#fbbc04` | Marcador del mapa: con salvedades                           |
| `marker-red`             | `#ea4335` | `#ea4335` | Marcador del mapa: no accesible                             |
| `marker-grey`            | `#757575` | `#757575` | Marcador del mapa: sin datos                                |
| `header` | `#efe8fb` | `#231c30` | Barra lateral, menú, cabecera móvil y franjas de marca |
| `tint` | `#e6dcf8` | `#35274d` | Resaltes: caja de Inicio, hueco de foto, fila elegida |
| `state-green-bg` | `#e0f4e5` | `#1c3522` | Fondo suave: tarjeta de la ficha y cabeceras de grupo |
| `state-yellow-bg` | `#fff0c7` | `#3a3110` | Ídem, con salvedades |
| `state-red-bg` | `#fde3df` | `#44211f` | Ídem, no accesible |
| `state-grey-bg` | `#e9e6ee` | `#33303a` | Ídem, sin datos |

Los tokens `marker-*` y `tint` son iguales en claro y oscuro salvo `--ap-tint`;
en Tailwind se exponen como `bg-marker-*` y `bg-tint`. La tabla completa y las
reglas de contraste están en [`../../docs/REGLAS_UI.md`](../../docs/REGLAS_UI.md)
(actualizar ese documento cuando se cierre la fase 5 en móvil).

- **Estados de accesibilidad:** `green` = accesible, `yellow` = con salvedades,
  `red` = no accesible, `no_data` = sin datos. El estado global es el peor
  resultado con datos; nunca se colapsa en una media.
- En `ACCESSIBILITY_STATE_META`, el punto usa `dotClass = bg-marker-*` y el
  marcador usa `markerHex` de la paleta `marker-*` (`no_data` = `#757575`).
- En móvil, `Theme.kt` y `WcagContrastTest.kt` se alinean en la fase 5
  (pendiente). El icono de la app (Android e iOS) también se actualiza en esa
  fase.

## Marca, modal e iconos

- **Logo (`app-logo`):** SVG con la marca completa a partir de 48 px y la
  versión simplificada `icono-pequeno` por debajo de 48 px (sin línea
  discontinua). Cada instancia genera IDs únicos para `clipPath` y `mask`
  (`LogoIdService`), de modo que varios logos conviven en la misma página.
  Tiene los inputs `markSize`, `wordSize`, `wordmark` y `symbol`; con `symbol`
  pinta solo la figura en `primary`. En `public/` están los iconos
  nuevos y el manifest incluye `icon-maskable-512.png` con
  `"purpose": "maskable"`. `index.html` usa `theme-color` `#fbf9fe` en claro y
  `#121212` en oscuro.
- **Modal (`app-modal`):** `size="md"` (por defecto), `size="lg"` o `size="panel"` (filtros, 640 px). Con `lg`
  el modal ocupa toda la pantalla en móvil sin esquinas redondeadas y hasta
  960 px (`sm:max-w-[960px]`) en escritorio; el botón de cerrar añade el texto
  «Cerrar» además del icono. El foco atrapado, Escape y la devolución del foco
  se mantienen con `appFocusTrap`.
- **Iconos:** el set Lucide (`<app-icon>`) incluye ya `warning`, `cancel`,
  `help`, `filter_list` y `more_horiz`; cualquier nombre desconocido cae en
  `place`.

## Estados de carga

- **Skeleton, no spinner centrado**, para cargas de contenido estructurado
  (listas de sitios, detalle, ficha de perfil, pregunta de valoración, perfil).
  Web: `app-skeleton` + `.ap-skeleton-group`; móvil: `SkeletonBlock` +
  `SkeletonLayout` (`ui/components/Skeleton.kt`).
- Ambos retrasan la aparición 250 ms y mantienen el skeleton visible al menos
  450 ms una vez mostrado (`delayedLoading` / `rememberDelayedLoading`) para no
  parpadear en respuestas rápidas. Durante el retraso el hueco queda reservado.
- La región en carga expone `aria-busy` (web) y una región viva / etiqueta
  accesible («Cargando…») mientras los bloques skeleton quedan ocultos a
  lectores de pantalla. En web el pulso se desactiva con
  `prefers-reduced-motion`; en móvil los bloques son estáticos.
- Los spinners se reservan a acciones inline: botón de guardar/enviar, buscador
  de catálogo e importación de lugar.

## Pantalla a pantalla

### AuthScreen → `/auth`

| Compose                                           | Web                                     |
| ------------------------------------------------- | --------------------------------------- |
| Icono Accessibility 56 + «AccessPath» + subtítulo | Igual, centrado.                        |
| Tabs en `surfaceVariant`, seleccionado `primary` | Sin pestañas: «Crear una cuenta» / «Ya tengo cuenta» como botón secundario. |
| Card `surface`, radio 24, sombra                  | Igual.                                  |
| `OutlinedTextField` con label flotante e icono    | `app-text-field` con la etiqueta encima del campo.        |
| Ojo de contraseña                                 | Botón con `aria-label` Mostrar/Ocultar. |
| Botón principal fuera de la card                  | Igual (form + botón debajo).            |
| Error en superficie `error/10`                    | Igual con `role="alert"`.               |

Añadido web: enlace «Explorar en modo demo, sin cuenta» y panel de marca solo
en escritorio.

### LandingScreen → `/mapa`

| Compose                                                                          | Web                                                                       |
| -------------------------------------------------------------------------------- | ------------------------------------------------------------------------- |
| Mapa a pantalla completa                                                         | Leaflet a pantalla completa; teselas OSM.                                 |
| Marcador único: misma forma y solo cambia el color (verde/amarillo/rojo/gris)    | `placePinSvg(state)` de `place-pin.ts`; 27×39, ancla `[13.5, 39]`.        |
| Sin insignia ✓ ! × ?                                                             | Igual; se eliminó la insignia.                                            |
| Color = `overall_state`                                                          | Si hay resultado de «Apto para mí», manda su color; si no, `overall_state`. |
| `title`/`alt`/`aria-label` coherentes con el color                               | Igual: «Apto para mí: …» o la etiqueta del estado.                        |
| `TopSearchBar` con menú, label, limpiar, filtros                                 | `app-search-bar` 1:1.                                                     |
| Dropdown de resultados local (máx. 5)                                            | Igual.                                                                    |
| «Buscar … en el catálogo» + modo catálogo                                        | Igual, con debounce 300 ms.                                               |
| `FilterSheet`                                        | Un solo botón «Filtros» en el buscador y `app-filters-panel`, también en Lugares.                                  |
| Aviso de ubicación desactivada + recargar                                        | Igual.                                                                    |
| «Buscar en esta zona» (≥30 % de movimiento)                                      | Misma fórmula en `ExploreStore.showSearchArea`.                           |
| FAB mi ubicación + grupo zoom 56 px                                              | `app-map-controls`.                                                       |
| `PlaceBottomSheet` con handle, nombre, categoría, dirección, chip y dos acciones | `app-place-sheet` (máx. 576 px, botón cerrar, swipe-to-dismiss, Esc): marcador + texto del resultado, hasta 4 dimensiones con datos, «Ver el sitio» (principal) y «Cómo llegar» (Google Maps). |
| Clic/toque en el mapa cierra la ficha; arrastrar/zoom no                          | Igual: `mapClick` de Leaflet + `bubblingMouseEvents: false` en marcadores. |
| Entrada/salida de la ficha con `AnimatedContent`                                 | `animate.enter` / `animate.leave` con `sheet-enter` / `sheet-leave`.      |
| Menú        | `app-mobile-drawer` sobre `header`: Mapa, Lugares, Inicio, Sitios guardados, Mis valoraciones, Configuración y, al pie, el perfil; seleccionado `surface` + `primary`.            |

En móvil, el borde inferior es una barra «n sitios en esta zona · Ver lista» que
la ficha sustituye al elegir un sitio. Los controles siguen siendo el botón de
ubicación y, aparte, la pastilla + / −.

Añadidos web en escritorio (ocultos en móvil): columna fija de 372 px con el
buscador, el recuento, la lista, «Demo · Oviedo» y la atribución de Overture. En
móvil se añade solo un
icono de guardado en la cabecera del detalle (no existe en la app) para poder
usar «Sitios guardados».

**Pendiente fase 5 (móvil):** el dibujo del marcador actual (punto blanco) pasa
a la figura única, `MARKER_NO_DATA` cambia a `#757575` y el color del resultado
de «Apto para mí» tiene prioridad sobre el estado global, igual que en web.
La ficha del mapa (`PlaceBottomSheet`) adopta marcador + resultado, hasta
cuatro dimensiones con datos y los botones «Ver el sitio» / «Cómo llegar».

### PlaceDetailScreen → `/lugares/:id`

La ficha web ya está unificada tras la fase 3. En móvil, `MiniSemaforoCard` y
`FitCard` siguen separados y el diálogo mantiene el diseño anterior hasta la
fase 5 (ver «Pendiente fase 5»).

| Compose                                                          | Web                                                                                   |
| ---------------------------------------------------------------- | ------------------------------------------------------------------------------------- |
| Cabecera con volver + nombre                                     | Cabecera móvil con volver + bookmark; en escritorio, título y acciones bajo el título. |
| Orden: cabecera, tarjeta, «Contar mi experiencia», fotos, comentarios | Igual. Desde 1150 px, dos columnas: tarjeta y fotos a la izquierda, comentarios a la derecha, y la acción junto a «Cómo llegar». |
| Dirección copiable + snackbar                                    | Igual con Clipboard API; en móvil «Cómo llegar» va junto a la dirección (misma URL que `directionsUrl()` de `place-sheet.ts`). |
| `MiniSemaforoCard` + `FitCard` separados                         | Un solo `app-accessibility-card`: con perfil, marcador + `fit.label` y `fitLines()`; sin sesión/perfil/consentimiento, `overall_state` y criterios `isBlocking`; sin datos, «Aún no hay datos de accesibilidad»; fondo suave del estado; conserva la invitación al perfil solo con sesión; pie «Ver toda la accesibilidad» con `aria-haspopup="dialog"`. La carga del `Fit` sube a la página y se comparte con el modal. |
| `PhotoGallery` 210 px + tira 84 px + contador                     | Tres miniaturas con etiqueta; la tercera abre el visor si hay más (`+N`). Sin fotos, estado neutro tocable. |
| `DescriptionCard`                                                | Igual.                                                                                |
| Badge «Tu valoración» / acciones                                 | Igual; «Tu experiencia» en una línea («Ya lo has contado: 5 respuestas y 2 fotos») y botón «Editar mi experiencia». Guardar en cabecera móvil y bajo el título en escritorio. |
| «Qué cuenta la gente» + submissions                              | `app-submission-card`: nombre y fecha en una línea, texto y fotos; sin avatar ni «Resumen de respuestas». Acciones en icono `more_horiz` de 44 px con `aria-label` «Opciones del comentario de {nombre}: denunciar o bloquear»; el modal de denuncia/bloqueo no cambia. |
| Dialog de accesibilidad con «Para ti» / «Ver el resto»           | `app-accessibility-detail-modal` con `size="lg"`: filas `<dl>/<dt>/<dd>` con nombre corto, respuesta y punto; estado en `sr-only`; `visibleCriteria()`; «Opiniones divididas» y «Ver N fotos»; en escritorio dos columnas abiertas; en móvil pantalla completa con secciones plegables (`<h3><button aria-expanded>`), `sectionSummary()`, secciones con pegas abiertas y «Abrir todo»/«Cerrar todo»; cabecera sin `dimension.state`; pie con último dato, aviso y «Cambiar mis prioridades». Sin «Para ti», «Ver el resto» ni recuentos por criterio. |
| Dialog de mi submission                                          | Igual.                                                                                |
| PhotoLightbox                                                    | Igual + flechas de teclado.                                                            |

**Pendiente fase 5 (móvil):** unir `MiniSemaforoCard` + `FitCard` en una tarjeta,
pasar `AccessibilityDetailDialog` a pantalla completa con secciones plegables
(`Role.Button` y `stateDescription` «abierta»/«cerrada»), portar
`accessibility-summary.ts` a Kotlin con los mismos tests y añadir los campos
opcionales `shortLabel`, `answer` y `dependsOnCriterionId` a
`AccessibilityModels.kt` y `Accessibility.kt`.

### ContributeScreen → `/lugares/:id/experiencia`

Una pregunta a la vez, opciones apiladas ≥56 px, «No lo sé» desde catálogo,
semáforo en vivo + Deshacer, comentario opcional, salida sin culpa y
«Prefiero solo dejar un comentario». En demo las preguntas se generan del
catálogo local y no se envían.

Web (fase 4): `INITIAL_QUESTIONS = 5` y `MORE_QUESTIONS = 3` con el orden del
servidor; camino de progreso `aria-hidden` + «Pregunta X de Y» en
`aria-live="polite"` (en la segunda tanda, tres paradas; si el servidor se
queda sin preguntas, el total se acorta). Opciones en una sola lista con
separadores y 60 px por opción. Al terminar, «Has contestado N preguntas.
Gracias.» con `definedCount` (no cuenta los «No lo sé»), «Responder 3 más» y
«Cambiar la respuesta anterior» (deshacer). El aviso de fotos queda solo como
«Evita que salgan caras o matrículas: las fotos son públicas.» (sin la frase de
ubicación y metadatos; la de `legal-docs.ts` se mantiene y las fotos se siguen
limpiando igual).

**Pendiente fase 5 (móvil):** límite de 5 preguntas y luego de 3 en 3,
progreso accesible equivalente y quitar en `PhotoPrivacyNotice` la frase de la
ubicación y los metadatos (la de `legal-docs.ts` se mantiene).

### Lista de lugares → `/lista`

Pantalla web `Lugares` (sin equivalente 1:1 en Compose hasta la fase 5):
buscador con el botón «Filtros» dentro (el mismo `app-filters-panel` del mapa), y
con «Apto para mí» disponible grupos `<details>` «Encajan
contigo», «Con salvedades», «No encajan» y «Faltan datos» (los dos primeros
abiertos, vacíos ocultos) desde el `computed` `groups`, con la cabecera en
el color suave del estado. Sin perfil, una sola
lista con marcador y etiqueta de `overall_state`. Fila con `<app-place-pin>`,
nombre, dirección y motivo con `short_label` («… y N más» si hay más de dos).
Se mantienen «Mostrando N de M», «Cargar más lugares», reintentar, vacío y
modo demo; skeleton mientras carga o calcula «Apto para mí» sin saltos de
grupo.

**Pendiente fase 5 (móvil):** `PlaceList.kt` con la misma fila, buscador,
selector de tipo, grupos plegables, motivos con `shortLabel` y paginación.

### Sitios guardados → `/guardados`

Lista en una sola columna: marcador, nombre, dirección y a la derecha «Encaja
contigo» o «Encaja con salvedades: …»; en móvil el estado sustituye a la
dirección. Quitar de guardados con icono `bookmark` de 44 px al final de cada
fila (añadido web). Listas como pestañas subrayadas con botones `aria-pressed`
(no `role="tab"`), «Nueva lista» en lugar de «Nueva colección» y uso de
`overall_state`/`dimensions` reales de listas y colecciones. Estado vacío,
aviso sin conexión/demo y «Cargar»/reintentar se conservan.

**Pendiente fase 5 (móvil):** `SavedPlacesScreen.kt` en columna, estado a la
derecha o sustituyendo la dirección en móvil, quitar con `bookmark` de 44 px y
pestañas con `aria-pressed`/flechas equivalentes.

### Inicio → `/inicio`

Sin cajas de contadores ni leyenda del semáforo: «Buscamos sitios para …» con
enlaces a perfil y prioridades, tres sitios guardados con la misma fila de
Guardados y lo último contado (tres valoraciones con fecha corta y enlace a
editar), más estado vacío y aviso de demo. El menú lateral usa `home`,
`bookmark_border` y `rate_review` (igual en el sidebar de escritorio). No tiene
equivalente móvil.

### Resto de pantallas

Landing (solo web), Mis valoraciones, Perfil, Prioridades, Ajustes, Acceso y
`legal-nav` aplican paleta morada, textos de 15/17 px, objetivos de 44 px y
menos cajas. La landing usa la imagen estática `public/mapa-ejemplo.webp` en el
hero con atribución de OpenStreetMap y sin cifras ni opiniones inventadas. Perfil usa
casillas, Prioridades tabla de radios (desplegables en móvil), Ajustes filas
enlazadas y Acceso panel de marca en `header`. No cambian textos
legales, consentimientos ni la lógica de los formularios.

### ProfileScreen → `/perfil`

Propósito, necesidades apiladas, check, consentimiento visible, guardar
deshabilitado sin selección, borrar perfil. Mismos textos.

### Drawer → secciones web

La app tenía los accesos sin pantalla. En la web abren (iconos `home`,
`bookmark_border` y `rate_review` también en el sidebar):

- Mapa → `/mapa`.
- Lugares → `/lista`.
- Inicio → `/inicio`.
- Sitios Guardados → `/guardados` (lista + colecciones).
- Mis Valoraciones → `/mis-valoraciones` (historial local).
- Mi perfil de accesibilidad → `/perfil`.
- Configuración → `/ajustes`.

El contenido de estas pantallas usa el mismo lenguaje visual y
cabecera móvil.

## Pendiente fase 5 (móvil)

Resumen de lo que aún no está alineado en `AccessPath_mobile` y se aborda en la
fase 5:

- **Colores:** `ui/theme/Theme.kt` vuelve a la paleta morada de la tabla de
  tokens; revisar `WcagContrastTest.kt`.
- **Marcador:** figura única en `MapView.android.kt` y `MapView.ios.kt`,
  `MARKER_NO_DATA = #757575` y prioridad del resultado de «Apto para mí».
- **Icono de la app:** copiar los recursos de `accesspath-logos/android/res/` y
  el PNG de iOS.
- **Datos y textos:** `shortLabel`, `answer`, `dependsOnCriterionId` opcionales;
  portar `accessibility-summary.ts` a `commonMain`; `con_reservas` pasa a
  «Encaja con salvedades» en `FitComponents.kt`.
- **Ficha:** tarjeta única de accesibilidad y `AccessibilityDetailDialog` a
  pantalla completa con secciones plegables.
- **Fotos:** `PhotoPrivacyNotice` sin la frase de ubicación y metadatos (la web
  ya lo aplicó en la fase 4).
- **Preguntas:** límite de 5 y luego 3 en 3 en `ContributeScreen.kt`, con
  progreso accesible («Pregunta X de Y»).
- **Listas:** `PlaceList.kt` con buscador, selector de tipo, grupos `<details>`
  equivalentes, motivos con `shortLabel` y paginación; `SavedPlacesScreen.kt`
  en una columna con la misma fila, estado a la derecha/sustituyendo dirección
  en móvil, quitar con `bookmark` de 44 px y pestañas.
- **Ficha del mapa:** `PlaceBottomSheet` con marcador + resultado, hasta cuatro
  dimensiones con datos y «Ver el sitio» / «Cómo llegar».
- **Resto:** alinear tamaños (15/17 px), objetivos de 44 px y menos cajas en
  valoraciones, perfil, prioridades, ajustes y acceso (la landing es solo web).
- **Logo:** aplicar la marca y los iconos nuevos de la app.

## Diferencias asumidas

1. **Mapa:** Google Maps (Android) / MapKit (iOS) → Leaflet + OSM. Se mantiene
   la semántica de color y los controles; no se usa API key.
2. **Guardar sitio:** no existe en la app móvil. Se añade en la cabecera del
   detalle y en escritorio para que «Sitios Guardados» sea útil.
3. **Modo demo:** añadido web para revisar la UI sin backend. Usa 14 sitios
   reales de Oviedo (Asturias) extraídos de Overture Maps, se centra en Oviedo,
   se marca siempre y muestra atribución de Overture. Los datos de accesibilidad
   son sintéticos.
4. **«Mis valoraciones»:** historial local porque el backend aún no expone un
   listado de submissions propias (ver plan técnico pendiente).
5. **Login:** la web permite explorar el mapa sin cuenta; las rutas privadas
   siguen protegidas. La app móvil exige sesión desde el arranque.
6. **Escritorio:** barra lateral, columna de lista del mapa y panel de inicio no
   tienen equivalente móvil (guardados y lista sí, con la fila y grupos de la
   fase 4).

Cualquier cambio en una pantalla Compose debe reflejarse aquí y en el
componente Angular correspondiente.
