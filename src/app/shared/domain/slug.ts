/** Convierte un texto en un slug ASCII en minúsculas ("Museo de Bellas Artes" → "museo-de-bellas-artes"). */
export function slugify(text: string, maxLength = 60): string {
  const slug = text
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
  if (slug.length <= maxLength) {
    return slug;
  }
  return (
    slug
      .slice(0, maxLength)
      .replace(/-[^-]*$/, '')
      .replace(/-+$/, '') || slug.slice(0, maxLength)
  );
}

/** Ciudad aproximada: último tramo de la dirección sin código postal. */
export function cityFromAddress(address: string | null | undefined): string {
  if (!address) {
    return '';
  }
  const parts = address
    .split(',')
    .map((p) => p.trim())
    .filter(Boolean);
  const last = parts[parts.length - 1] ?? '';
  return last.replace(/\b\d{4,5}\b/g, '').trim();
}

/** Segmento canónico `123-museo-bellas-artes-oviedo` para /lugares/:idSlug. */
export function placeSlugSegment(
  id: number | string,
  name: string,
  address?: string | null,
): string {
  const slug = slugify(`${name} ${cityFromAddress(address)}`.trim());
  return slug ? `${id}-${slug}` : String(id);
}

/** Extrae el id numérico de `123` o `123-lo-que-sea`; null si no es válido. */
export function parsePlaceId(segment: string | null | undefined): string | null {
  const match = /^(\d{1,12})(?:-.*)?$/.exec(segment ?? '');
  return match ? match[1] : null;
}
