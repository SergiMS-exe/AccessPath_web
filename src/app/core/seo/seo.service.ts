import { DOCUMENT } from '@angular/common';
import { Injectable, inject } from '@angular/core';
import { Meta, Title } from '@angular/platform-browser';

import { APP_CONFIG } from '../config/app-config';

export interface SeoData {
  readonly title: string;
  readonly description: string;
  /** Ruta canónica sin dominio, p. ej. `/lugares/12-museo-oviedo`. */
  readonly path: string;
  readonly image?: string;
  readonly type?: 'website' | 'article';
  readonly noindex?: boolean;
  /** Objeto JSON-LD ya validado; se serializa escapando `<`, `>`, `&`. */
  readonly jsonLd?: object | null;
}

const DEFAULT_IMAGE = '/og-default.png';
const JSON_LD_ID = 'ap-jsonld';

/** Escapa JSON para incrustarlo en <script> sin permitir cerrar la etiqueta. */
export function safeJsonLd(data: object): string {
  return JSON.stringify(data)
    .replace(/</g, '\\u003c')
    .replace(/>/g, '\\u003e')
    .replace(/&/g, '\\u0026')
    .replace(new RegExp(String.fromCharCode(0x2028), 'g'), '\\u2028')
    .replace(new RegExp(String.fromCharCode(0x2029), 'g'), '\\u2029');
}

/** Metadatos por página: título, descripción, canonical, Open Graph, Twitter, robots y JSON-LD. */
@Injectable({ providedIn: 'root' })
export class SeoService {
  private readonly title = inject(Title);
  private readonly meta = inject(Meta);
  private readonly doc = inject(DOCUMENT);
  private readonly config = inject(APP_CONFIG);

  private origin(): string {
    return (this.config.siteUrl || this.doc.location?.origin || '').replace(/\/$/, '');
  }

  set(data: SeoData): void {
    const origin = this.origin();
    const url = origin + data.path;
    const image = data.image ?? origin + DEFAULT_IMAGE;
    const description = data.description.slice(0, 300);

    this.title.setTitle(data.title);
    this.meta.updateTag({ name: 'description', content: description });
    this.meta.updateTag({
      name: 'robots',
      content: data.noindex ? 'noindex,nofollow' : 'index,follow,max-image-preview:large',
    });
    this.meta.updateTag({ property: 'og:title', content: data.title });
    this.meta.updateTag({ property: 'og:description', content: description });
    this.meta.updateTag({ property: 'og:type', content: data.type ?? 'website' });
    this.meta.updateTag({ property: 'og:url', content: url });
    this.meta.updateTag({ property: 'og:image', content: image });
    this.meta.updateTag({ name: 'twitter:card', content: 'summary_large_image' });
    this.meta.updateTag({ name: 'twitter:title', content: data.title });
    this.meta.updateTag({ name: 'twitter:description', content: description });
    this.meta.updateTag({ name: 'twitter:image', content: image });
    this.setCanonical(data.noindex ? null : url);
    this.setJsonLd(data.noindex ? null : (data.jsonLd ?? null));
  }

  /** Páginas privadas o sin datos: solo robots + título. */
  setNoindex(title: string, description = 'AccessPath'): void {
    this.set({ title, description, path: this.doc.location?.pathname ?? '/', noindex: true });
  }

  private setCanonical(url: string | null): void {
    const head = this.doc.head;
    let link = head.querySelector<HTMLLinkElement>('link[rel="canonical"]');
    if (!url) {
      link?.remove();
      return;
    }
    if (!link) {
      link = this.doc.createElement('link');
      link.setAttribute('rel', 'canonical');
      head.appendChild(link);
    }
    link.setAttribute('href', url);
  }

  private setJsonLd(data: object | null): void {
    const head = this.doc.head;
    let script = head.querySelector<HTMLScriptElement>(`script#${JSON_LD_ID}`);
    if (!data) {
      script?.remove();
      return;
    }
    if (!script) {
      script = this.doc.createElement('script');
      script.id = JSON_LD_ID;
      script.type = 'application/ld+json';
      head.appendChild(script);
    }
    script.textContent = safeJsonLd(data);
  }
}
