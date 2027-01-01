import {
  AngularNodeAppEngine,
  createNodeRequestHandler,
  isMainModule,
  writeResponseToNodeResponse,
} from '@angular/ssr/node';
import express from 'express';
import { join } from 'node:path';

/**
 * Servidor SSR de AccessPath (Express).
 *
 * Variables de entorno:
 *  - PORT                 puerto (4000)
 *  - API_ORIGIN           origen del backend, p. ej. http://api:8080
 *  - SITE_URL             dominio público (canonical, robots y sitemap), p. ej. https://accesspath.example
 *  - SSR_ALLOWED_HOSTS    hosts permitidos separados por comas (por defecto, el host de SITE_URL y localhost)
 */
const browserDistFolder = join(import.meta.dirname, '../browser');
const API_ORIGIN = (process.env['API_ORIGIN'] ?? 'http://localhost:8080').replace(/\/$/, '');
const SITE_URL = (process.env['SITE_URL'] ?? '').replace(/\/$/, '');

function allowedHosts(): string[] {
  const fromEnv = (process.env['SSR_ALLOWED_HOSTS'] ?? '')
    .split(',')
    .map((h) => h.trim())
    .filter(Boolean);
  if (fromEnv.length > 0) {
    return fromEnv;
  }
  const hosts = ['localhost', '127.0.0.1'];
  try {
    if (SITE_URL) {
      hosts.push(new URL(SITE_URL).hostname);
    }
  } catch {
    // SITE_URL inválida: solo localhost.
  }
  return hosts;
}

const app = express();
app.disable('x-powered-by');

// Configuración de tiempo de ejecución que lee el navegador (ver app-config.ts).
// El nombre evita el patrón de assets con hash de nginx (runtime-*.js).
app.get('/ap-config.js', (_req, res) => {
  const buyMeACoffeeUrl = (process.env['BUY_ME_A_COFFEE_URL'] ?? '').trim();
  res
    .type('application/javascript; charset=utf-8')
    .set('Cache-Control', 'no-store')
    .send(`window.__AP_CONFIG__=${JSON.stringify({ buyMeACoffeeUrl })};`);
});

const angularApp = new AngularNodeAppEngine({ allowedHosts: allowedHosts() });

function xmlEscape(s: string): string {
  return s
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function cityFromAddress(address: string | null | undefined): string {
  if (!address) {
    return '';
  }
  const parts = address
    .split(',')
    .map((p) => p.trim())
    .filter(Boolean);
  return (parts[parts.length - 1] ?? '').replace(/\b\d{4,5}\b/g, '').trim();
}

// Misma lógica que la web (shared/domain/slug.ts); duplicada para no importar código Angular aquí.
function slugify(text: string, maxLength = 60): string {
  const slug = text
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
  return slug.length <= maxLength
    ? slug
    : slug
        .slice(0, maxLength)
        .replace(/-[^-]*$/, '')
        .replace(/-+$/, '') || slug.slice(0, maxLength);
}

app.get('/robots.txt', (_req, res) => {
  const lines = [
    'User-agent: *',
    'Disallow: /api/',
    'Disallow: /auth',
    'Disallow: /perfil',
    'Disallow: /ajustes',
    'Disallow: /guardados',
    'Disallow: /mis-valoraciones',
    'Disallow: /moderacion',
    'Disallow: /recuperar-contrasena',
    'Disallow: /restablecer-contrasena',
    'Disallow: /verificar-email',
    'Disallow: /lugares/*/valorar',
    'Disallow: /lugares/*/experiencia',
    'Allow: /',
  ];
  if (SITE_URL) {
    lines.push('', `Sitemap: ${SITE_URL}/sitemap.xml`);
  }
  res
    .type('text/plain; charset=utf-8')
    .set('Cache-Control', 'public, max-age=3600')
    .send(lines.join('\n') + '\n');
});

/** Límite de URLs por fichero (el protocolo admite 50.000). */
const SITEMAP_CHUNK = 10_000;
const SITEMAP_TTL_MS = 3_600_000;
const SITEMAP_RETRY_MS = 60_000;

const urlEntry = (path: string, updatedAt?: string): string => {
  const lastmod = updatedAt ? `<lastmod>${xmlEscape(updatedAt.slice(0, 10))}</lastmod>` : '';
  return `<url><loc>${xmlEscape(SITE_URL + path)}</loc>${lastmod}</url>`;
};

async function buildSitemapUrls(): Promise<readonly string[]> {
  const urls = [
    urlEntry('/'),
    ...[
      'privacidad',
      'terminos',
      'aviso-legal',
      'normas-contenido',
      'accesibilidad',
      'atribuciones',
      'almacenamiento-local',
    ].map((slug) => urlEntry(`/legal/${slug}`)),
  ];
  const pageSize = 5000;
  for (let afterId = 0; ;) {
    const r = await fetch(
      `${API_ORIGIN}/api/v1/places/sitemap?limit=${pageSize}&after_id=${afterId}`,
      { signal: AbortSignal.timeout(10000) },
    );
    if (!r.ok) {
      throw new Error(`api ${r.status}`);
    }
    const body = (await r.json()) as {
      data?: { id: number; name: string; address?: string | null; updated_at: string }[];
    };
    const rows = body.data ?? [];
    for (const p of rows) {
      // Mismo segmento canónico que la web (nombre + ciudad) para evitar redirecciones 301.
      const s = slugify(`${p.name} ${cityFromAddress(p.address)}`.trim());
      urls.push(urlEntry(`/lugares/${s ? `${p.id}-${s}` : p.id}`, p.updated_at));
    }
    const lastId = rows.at(-1)?.id ?? 0;
    if (rows.length < pageSize) {
      return urls;
    }
    if (lastId <= afterId) {
      // Un backend sin after_id repetiría la primera página para siempre.
      throw new Error('la API no avanza de página');
    }
    afterId = lastId;
  }
}

let sitemap: { urls: readonly string[]; expires: number } | null = null;
let sitemapBuild: Promise<readonly string[]> | null = null;

/** URLs del sitemap, recalculadas como mucho una vez por hora y sin repetir trabajo. */
function sitemapUrls(): Promise<readonly string[]> {
  if (sitemap && sitemap.expires > Date.now()) {
    return Promise.resolve(sitemap.urls);
  }
  sitemapBuild ??= buildSitemapUrls()
    .then((urls) => {
      sitemap = { urls, expires: Date.now() + SITEMAP_TTL_MS };
      return urls;
    })
    .catch((error: unknown) => {
      if (!sitemap) {
        throw error;
      }
      // Mejor el sitemap anterior, completo, que ninguno.
      sitemap = { ...sitemap, expires: Date.now() + SITEMAP_RETRY_MS };
      return sitemap.urls;
    })
    .finally(() => {
      sitemapBuild = null;
    });
  return sitemapBuild;
}

// /sitemap.xml es el índice; /sitemap-1.xml, /sitemap-2.xml... llevan las URLs.
app.get(['/sitemap.xml', '/sitemap-:n.xml'], async (req, res) => {
  if (!SITE_URL) {
    res.status(503).type('text/plain').send('SITE_URL no configurada');
    return;
  }
  let urls: readonly string[];
  try {
    urls = await sitemapUrls();
  } catch {
    // Si la API falla no se publica un sitemap parcial.
    res.status(503).type('text/plain').set('Retry-After', '300').send('Sitemap no disponible');
    return;
  }
  const files = Math.ceil(urls.length / SITEMAP_CHUNK);
  const ns = 'xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"';
  let xml: string;
  if (req.params['n'] === undefined) {
    const list = Array.from(
      { length: files },
      (_, i) => `<sitemap><loc>${xmlEscape(`${SITE_URL}/sitemap-${i + 1}.xml`)}</loc></sitemap>`,
    );
    xml = `<sitemapindex ${ns}>\n${list.join('\n')}\n</sitemapindex>`;
  } else {
    const n = Number(req.params['n']);
    if (!Number.isInteger(n) || n < 1 || n > files) {
      res.status(404).type('text/plain').send('No encontrado');
      return;
    }
    xml = `<urlset ${ns}>\n${urls.slice((n - 1) * SITEMAP_CHUNK, n * SITEMAP_CHUNK).join('\n')}\n</urlset>`;
  }
  res
    .type('application/xml; charset=utf-8')
    .set('Cache-Control', 'public, max-age=3600')
    .send(`<?xml version="1.0" encoding="UTF-8"?>\n${xml}\n`);
});

app.use(
  express.static(browserDistFolder, {
    maxAge: '1y',
    index: false,
    redirect: false,
    setHeaders: (res, path) => {
      if (path.endsWith('.html')) {
        res.setHeader('Cache-Control', 'no-cache');
      }
    },
  }),
);

app.use((req, res, next) => {
  angularApp
    .handle(req)
    .then((response) => (response ? writeResponseToNodeResponse(response, res) : next()))
    .catch(next);
});

if (isMainModule(import.meta.url) || process.env['pm_id']) {
  const port = Number(process.env['PORT'] ?? 4000);
  app.listen(port, (error?: Error) => {
    if (error) {
      throw error;
    }
    console.log(`SSR AccessPath escuchando en el puerto ${port}`);
  });
}

export const reqHandler = createNodeRequestHandler(app);
