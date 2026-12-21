# Paridad con AccessPath Mobile

Referencia: `AccessPath_mobile/composeApp/src/commonMain/kotlin/org/s3m4su/accesspath/`.
La regla es: **en móvil (< 1024 px) la web se comporta y se ve como la app**; en
escritorio se amplía sin alterar esa base.

## Tokens

| Token Compose                                                   | Web                                            |
| --------------------------------------------------------------- | ---------------------------------------------- |
| `AppColors.Light.surface` `#FFFFFF`                             | `--ap-surface`                                 |
| `surfaceVariant` `#ECEFF4`                                      | `--ap-surface-variant`                         |
| `background` `#F5F7FA`                                          | `--ap-background`                              |
| `textPrimary` `#111827` / dark `#EEF0F5`                        | `--ap-ink`                                     |
| `textSecondary` `#4B5565` / dark `#A3A9B8`                      | `--ap-ink-2`                                   |
| `textTertiary` `#5C687C` / dark `#838CA4`                       | `--ap-ink-3`                                   |
| `primary` `#1D4ED8` / dark `#7EA2FF`                            | `--ap-primary`                                 |
| `primaryVariant` `#1E40AF` / dark `#5B82F0`                     | `--ap-primary-variant`                         |
| `success` `#157347` / dark `#5FD39A`                            | `--ap-success`                                 |
| `warning` `#A34600` / dark `#E8B15C`                            | `--ap-warning`                                 |
| `secondary` `#0F766E` / dark `#5EC8BD`                          | `--ap-secondary`                               |
| `AccessibilityColors.*` (semáforo)                              | `--ap-access-*`                                |
| Radio tarjetas 12–16, sheet 16–20                               | `rounded-xl` / `rounded-2xl`                   |
| Altura botones 40–44, acciones táctiles 48                      | `h-10` / `h-12`                                |
| Tipografía sans del sistema (400/500/600)                       | Instrument Sans + Geist Mono                   |
| Iconos vectoriales Material 3                                   | Lucide (mismo trazo 1.5) vía `<app-icon>`      |

Los valores de `textSecondary`, `textTertiary` y de los estados incluyen las
correcciones WCAG AA (auditoría móvil + revisión de colorimetría del
2026-12-18) y la dirección visual «mapa y señalética» del 2026-12-21 (rampa fría
tipo tinta + azul señal). La tabla completa y las reglas de contraste están en
[`../../docs/REGLAS_UI.md`](../../docs/REGLAS_UI.md).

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
| Tabs en `surfaceVariant`, seleccionado `primary`  | Igual, `role="tablist"`.                |
| Card `surface`, radio 24, sombra                  | Igual.                                  |
| `OutlinedTextField` con label flotante e icono    | `app-text-field`, misma silueta.        |
| Ojo de contraseña                                 | Botón con `aria-label` Mostrar/Ocultar. |
| Botón principal fuera de la card                  | Igual (form + botón debajo).            |
| Error en superficie `error/10`                    | Igual con `role="alert"`.               |

Añadido web: enlace «Explorar en modo demo, sin cuenta» y panel de marca solo
en escritorio.

### LandingScreen → `/`

| Compose                                                                          | Web                                                                       |
| -------------------------------------------------------------------------------- | ------------------------------------------------------------------------- |
| Mapa a pantalla completa                                                         | Leaflet a pantalla completa; teselas OSM.                                 |
| Marcadores Google Maps verde/naranja/rojo/azul                                   | `divIcon` SVG con los mismos colores.                                     |
| `TopSearchBar` con menú, label, limpiar, filtros                                 | `app-search-bar` 1:1.                                                     |
| Dropdown de resultados local (máx. 5)                                            | Igual.                                                                    |
| «Buscar … en el catálogo» + modo catálogo                                        | Igual, con debounce 300 ms.                                               |
| Panel de filtros por categoría y semáforo                                        | Igual; chips con texto y `aria-pressed`.                                  |
| Aviso de ubicación desactivada + recargar                                        | Igual.                                                                    |
| «Buscar en esta zona» (≥30 % de movimiento)                                      | Misma fórmula en `ExploreStore.showSearchArea`.                           |
| FAB mi ubicación + grupo zoom 56 px                                              | `app-map-controls`.                                                       |
| `PlaceBottomSheet` con handle, nombre, categoría, dirección, chip y dos acciones | `app-place-sheet` (máx. 576 px, botón cerrar, swipe-to-dismiss, Esc); «Ir ahora» abre Google Maps. |
| Clic/toque en el mapa cierra la ficha; arrastrar/zoom no                          | Igual: `mapClick` de Leaflet + `bubblingMouseEvents: false` en marcadores. |
| Entrada/salida de la ficha con `AnimatedContent`                                 | `animate.enter` / `animate.leave` con `sheet-enter` / `sheet-leave`.      |
| Drawer 300 px, radio derecho 24, perfil, 5 accesos, toggle oscuro, logout        | `app-mobile-drawer` 1:1; seleccionado `primary` + `onPrimary`.            |

Añadidos web en escritorio (ocultos en móvil): lista lateral de lugares (380 px),
leyenda, badge «Demo · Oviedo», atribución de Overture y topbar. En móvil se
añade solo un icono de guardado en la cabecera del detalle (no existe en la
app) para poder usar «Sitios guardados».

### PlaceDetailScreen → `/lugares/:id`

| Compose                                                | Web                                        |
| ------------------------------------------------------ | ------------------------------------------ |
| Cabecera con volver + nombre                           | Igual + bookmark (añadido web).            |
| PhotoGallery 210 px + tira 84 px + contador            | Igual.                                     |
| AddressCard copiable + snackbar                        | Igual con Clipboard API.                   |
| MiniSemaforoCard, colapso >4, «Ver detalle»            | Igual.                                     |
| DescriptionCard                                        | Igual.                                     |
| Badge «Tu valoración» / acciones                       | Igual, más botón de guardar en escritorio. |
| «Qué cuenta la gente» + submissions                    | Igual.                                     |
| Dialog de accesibilidad con «Para ti» / «Ver el resto» | `app-accessibility-detail-modal`.          |
| Dialog de mi submission                                | Igual.                                     |
| PhotoLightbox                                          | Igual + flechas de teclado.                |

### ContributeScreen → `/lugares/:id/valorar`

Una pregunta a la vez, opciones apiladas ≥56 px, «No lo sé» desde catálogo,
semáforo en vivo + Deshacer, comentario opcional, salida sin culpa y
«Prefiero solo dejar un comentario». En demo las preguntas se generan del
catálogo local y no se envían.

### ProfileScreen → `/perfil`

Propósito, necesidades apiladas, check, consentimiento visible, guardar
deshabilitado sin selección, borrar perfil. Mismos textos.

### Drawer → secciones web

La app tenía los accesos sin pantalla. En la web abren:

- Inicio → `/` (mapa).
- Sitios Guardados → `/guardados` (lista + colecciones).
- Mis Valoraciones → `/mis-valoraciones` (historial local).
- Mi perfil de accesibilidad → `/perfil`.
- Configuración → `/ajustes`.

El contenido de estas tres pantallas nuevas usa el mismo lenguaje visual y
cabecera móvil.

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
6. **Escritorio:** sidebar, topbar, lista lateral del mapa, panel de inicio y
   rejilla de guardados no tienen equivalente móvil.

Cualquier cambio en una pantalla Compose debe reflejarse aquí y en el
componente Angular correspondiente.
