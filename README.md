# AccessPath · web

Web de **AccessPath** para consultar la accesibilidad de lugares, guardar sitios
y aportar valoraciones. Construida con **Angular 21 LTS** (standalone, signals),
**Tailwind CSS 4**, **Leaflet** y **Vitest**, con la misma estructura de proyecto
que `tiko/frontend`.

La experiencia **móvil es 1:1 con `AccessPath_mobile`** (Compose Multiplatform):
mismo mapa, buscador, filtros, drawer, ficha inferior, detalle, flujo de
valoración y perfil de accesibilidad. La versión de escritorio añade sidebar,
lista lateral del mapa, panel de inicio y gestión de sitios guardados.

## Requisitos

- Node.js 24
- npm 11+

Con Nix:

```bash
nix develop
```

## Arrancar

```bash
npm install
npm start
```

La app queda en <http://localhost:4200/mapa> y la landing publica del proyecto
en <http://localhost:4200/>. El dev server proxya `/api` hacia el backend Go en
<http://localhost:8080> (`proxy.conf.json`).

La landing presenta el proyecto con una única llamada a la acción principal
(«Explorar el mapa»), explica el semáforo por dimensiones y las tres formas
opcionales de aportar (aspectos, comentario y foto), y enlaza con la web app y
el modo demo.

### Modo demo

El botón **«Explorar en modo demo, sin cuenta»** de la pantalla de acceso entra
sin backend. El mapa usa un catálogo de ejemplo con sitios reales de Oviedo
(Asturias) extraídos de Overture Maps
(`features/places/data-access/demo-places.ts`; atribución © Overture Maps
Foundation, CDLA-Permissive 2.0), los sitios guardados se persisten en
`localStorage` y el flujo de valoración funciona con preguntas de demostración.

Además, si el backend no responde, el mapa cae automáticamente en esos datos y
avisa con un snackbar. Nunca se mezclan datos reales y de ejemplo sin indicarlo.

## SSR, SEO y despliegue

- Fichas `/lugares/:id-slug`: SSR por petición (301 desde `/lugares/123` o un slug incorrecto,
  404 real si no existe, 5xx si la API falla; nunca contenido de demostración).
- Portada, textos legales y `/eliminar-cuenta`: prerenderizados en el build.
- Resto de rutas (mapa, sesión, ajustes…): cliente, con `X-Robots-Tag: noindex` en nginx.
- `/robots.txt` y `/sitemap.xml` los genera el servidor SSR (solo lugares verificados con datos). El sitemap es un índice de ficheros `/sitemap-N.xml` y se recalcula como mucho una vez por hora.
- Variables del servidor SSR: `API_ORIGIN`, `SITE_URL`, `SSR_ALLOWED_HOSTS`, `BUY_ME_A_COFFEE_URL`, `PORT`.
- nginx (`nginx/default.conf.template`): `SSR_UPSTREAM`, `API_UPSTREAM`, `PHOTOS_ORIGIN` (dominio
  de las fotos para la CSP), compresión gzip y caché; las fichas se cachean 5 min solo para
  peticiones sin `Authorization` ni cookies.
- Ver `docker-compose.yml` (servicios `ssr` y `web`).

## Build y tests

```bash
npm run build
npm test
```

## Rutas

| Ruta                   | Descripción                                    | Acceso          |
| ---------------------- | ---------------------------------------------- | --------------- |
| `/`                    | Landing pública del proyecto                   | Público         |
| `/auth`                | Acceso y registro                              | Público         |
| `/mapa`                | Mapa (1:1 móvil) + lista lateral en escritorio | Público         |
| `/lista`               | Lista de lugares con filtros de servidor y «Apto para mí» | Público |
| `/inicio`              | Panel personal de escritorio                   | Público         |
| `/guardados`           | Sitios guardados y colecciones                 | Requiere sesión |
| `/mis-valoraciones`    | Historial de sitios valorados                  | Requiere sesión |
| `/lugares/:id`         | Detalle de lugar                               | Público         |
| `/lugares/:id/experiencia` | Flujo unificado: preguntas, comentario y fotos | Requiere sesión |
| `/lugares/:id/experiencia?seccion=comentario` | Salta al bloque de comentario | Requiere sesión |
| `/lugares/:id/experiencia?seccion=foto` | Salta al bloque de fotos | Requiere sesión |
| `/lugares/:id/valorar` | Redirección compatible a la experiencia | Requiere sesión |
| `/perfil`              | Perfil funcional opt-in                        | Requiere sesión |
| `/ajustes`             | Apariencia, cuenta y privacidad                | Público         |

## Estructura

Réplica de la arquitectura de `tiko/frontend`:

```text
src/app/
├── core/
│   ├── auth/                   # sesión, guards, refresh de token
│   ├── config/                 # APP_CONFIG y tema
│   ├── http/                   # interceptor Bearer + errores normalizados
│   ├── layout/                 # shell, sidebar, drawer y cabecera móvil
│   └── ui/                     # snackbar global
├── shared/
│   ├── domain/                 # formateadores puros
│   └── ui/                     # button, text-field, modal, switch, icon, ...
├── features/
│   ├── auth/
│   ├── explore/                # mapa + búsqueda + filtros
│   ├── places/                 # dominio, detalle, contribución, fotos
│   ├── saved/                  # sitios guardados y colecciones
│   ├── reviews/                # mis valoraciones
│   ├── profile/                # perfil funcional
│   ├── settings/
│   └── home/
├── app.ts
├── app.html
├── app.config.ts
└── app.routes.ts
```

Cada feature expone su API pública en `index.ts` y no se importa por dentro
desde otras features. El detalle completo está en
[`docs/arquitectura.md`](docs/arquitectura.md).

## Paridad con la app móvil

- Paleta, tipografía, radios, alturas y textos portados desde
  `ui/theme/Theme.kt` y las pantallas Compose.
- Los marcadores usan los colores de Google Maps de la app (verde, naranja,
  rojo; azul para «sin datos»).
- El semáforo nunca se colapsa en una media: estado por dimensión + peor
  resultado con datos.
- El drawer móvil mide 300 px, el bottom sheet 24 px de radio y las acciones
  miden 48/56 px, igual que en Compose.
- El modo oscuro respeta el sistema y se puede forzar; el mapa usa teselas
  oscuras reales.

Las diferencias intencionadas (web-only) están documentadas en
[`docs/paridad-mobile.md`](docs/paridad-mobile.md).

## API

Se consumen los mismos endpoints que la app móvil (`/api/v1`):

- `POST /auth/login`, `POST /auth/register`, `POST /auth/refresh`
- `GET /places/map`, `GET /places/:id`, `GET /places/search`
- `POST /places/from-catalog`, `POST /places/community`
- `GET /places/:id/next-question`, `POST /contributions`, `DELETE /contributions/:id`
- `PUT /submissions`
- `GET|PUT|DELETE /me/profile`
- `GET /users/:id/collections`, `GET|POST /collections`,
  `POST|DELETE /collections/:id/places/:placeId`

Los DTOs se mapean a dominio en `features/places/data-access/mappers.ts`; la UI
nunca ve snake_case.

## Documentación

- [`docs/arquitectura.md`](docs/arquitectura.md) — decisiones, capas y reglas.
- [`docs/paridad-mobile.md`](docs/paridad-mobile.md) — pantalla a pantalla,
  tokens y diferencias asumidas.
- [`../docs/REGLAS_UI.md`](../docs/REGLAS_UI.md) — reglas de UI, colorimetría
  WCAG AA, componentes, animaciones, accesibilidad y modo demo (web + móvil).
- [`../docs/AUDITORIA_ACCESIBILIDAD.md`](../docs/AUDITORIA_ACCESIBILIDAD.md) —
  resultados de la auditoría WCAG del 2026-12-18 y hallazgos corregidos.
- [`../docs/PLAN_TECNICO_PENDIENTE.md`](../docs/PLAN_TECNICO_PENDIENTE.md) —
  plan de observabilidad, auditoría, seguridad y operación del proyecto.
