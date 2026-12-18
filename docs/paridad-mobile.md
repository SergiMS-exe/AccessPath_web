# Paridad con AccessPath Mobile

Referencia: `AccessPath_mobile/composeApp/src/commonMain/kotlin/org/s3m4su/accesspath/`.
La regla es: **en móvil (< 1024 px) la web se comporta y se ve como la app**; en
escritorio se amplía sin alterar esa base.

## Tokens

| Token Compose                         | Web                                          |
| ------------------------------------- | -------------------------------------------- |
| `AppColors.Light.surface` `#FFFFFF`   | `--ap-surface`                               |
| `surfaceVariant` `#F5F5F5`            | `--ap-surface-variant`                       |
| `background` `#FAFAFA`                | `--ap-background`                            |
| `textPrimary` `#1F1F1F`               | `--ap-ink`                                   |
| `textSecondary` `#757575`             | `--ap-ink-2`                                 |
| `textTertiary` `#6E6E6E`              | `--ap-ink-3`                                 |
| `primary` `#6200EE` / dark `#BB86FC`  | `--ap-primary`                               |
| `AccessibilityColors.*`               | `--ap-access-*`                              |
| Radio tarjetas 16, sheet 24, ficha 24 | `rounded-2xl` / `rounded-3xl`                |
| Altura botones 52/56, opciones 56     | `min-h-12` / `min-h-14`                      |
| Tipografía Roboto                     | `@fontsource/roboto`                         |
| Iconos Material                       | `material-icons` (misma familia que Compose) |

Los valores de `textTertiary` y de los estados ya incluyen las correcciones
WCAG de la auditoría móvil.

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
| `PlaceBottomSheet` con handle, nombre, categoría, dirección, chip y dos acciones | `app-place-sheet`; además swipe-to-dismiss y «Ir ahora» abre Google Maps. |
| Drawer 300 px, radio derecho 24, perfil, 5 accesos, toggle oscuro, logout        | `app-mobile-drawer` 1:1.                                                  |

Añadidos web en escritorio (ocultos en móvil): lista lateral de lugares,
leyenda, chip «Demo» y topbar. En móvil se añade solo un icono de guardado en
la cabecera del detalle (no existe en la app) para poder usar «Sitios
guardados».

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
3. **Modo demo:** añadido web para revisar la UI sin backend. Se marca siempre.
4. **«Mis valoraciones»:** historial local porque el backend aún no expone un
   listado de submissions propias (ver plan técnico pendiente).
5. **Login:** la web permite explorar el mapa sin cuenta; las rutas privadas
   siguen protegidas. La app móvil exige sesión desde el arranque.
6. **Escritorio:** sidebar, topbar, lista lateral del mapa, panel de inicio y
   rejilla de guardados no tienen equivalente móvil.

Cualquier cambio en una pantalla Compose debe reflejarse aquí y en el
componente Angular correspondiente.
