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

app.get('/sitemap.xml', async (_req, res) => {
  if (!SITE_URL) {
    res.status(503).type('text/plain').send('SITE_URL no configurada');
    return;
  }
  try {
    const urls: string[] = [`<url><loc>${xmlEscape(SITE_URL + '/')}</loc></url>`];
    for (const slug of [
      'privacidad',
      'terminos',
      'aviso-legal',
      'normas-contenido',
      'accesibilidad',
      'atribuciones',
      'almacenamiento-local',
    ]) {
      urls.push(`<url><loc>${xmlEscape(`${SITE_URL}/legal/${slug}`)}</loc></url>`);
    }
    const pageSize = 1000;
    for (let offset = 0; ; offset += pageSize) {
      const r = await fetch(
        `${API_ORIGIN}/api/v1/places/sitemap?limit=${pageSize}&offset=${offset}`,
        {
          signal: AbortSignal.timeout(10000),
        },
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
        const seg = s ? `${p.id}-${s}` : String(p.id);
        const lastmod = p.updated_at
          ? `<lastmod>${xmlEscape(p.updated_at.slice(0, 10))}</lastmod>`
          : '';
        urls.push(`<url><loc>${xmlEscape(`${SITE_URL}/lugares/${seg}`)}</loc>${lastmod}</url>`);
      }
      if (rows.length < pageSize) {
        break;
      }
    }
    res
      .type('application/xml; charset=utf-8')
      .set('Cache-Control', 'public, max-age=3600')
      .send(
        `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.join('\n')}\n</urlset>\n`,
      );
  } catch {
    // Si la API falla no se publica un sitemap parcial.
    res.status(503).type('text/plain').set('Retry-After', '300').send('Sitemap no disponible');
  }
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
