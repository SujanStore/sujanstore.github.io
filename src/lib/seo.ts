import { STORE_CONFIG } from '../config/store';
import type { Product } from '../types';
import { formatPrice, getPrimaryDarazTitle, toAbsoluteImageUrl } from './catalog';

const PRODUCT_JSONLD_ID = 'sujan-product-jsonld';

const DEFAULT_TITLE = 'New Sujan Store — Traditional & Ceremonial Boutique';
const DEFAULT_DESCRIPTION =
  'Shop authentic Nepali ceremonial wear at New Sujan Store, Kathmandu: handcrafted Annaprasan Jari Malas, Makhmal bags, bridal Ghumto, Nariwol sets, and festive essentials.';
const DEFAULT_IMAGE = `${STORE_CONFIG.SITE_BASE_URL}preview.png`;

/**
 * Reads product code from `/products/CODE/`, canonical `?product=CODE`, or legacy
 * `?item=CODE` (e.g., `/?item=SS25-239`) for full backward compatibility.
 */
export function readProductCodeFromUrl(): string | null {
  try {
    const pathMatch = /^\/products\/([^/]+)\/?$/i.exec(window.location.pathname);
    if (pathMatch?.[1]) {
      const pathCode = decodeURIComponent(pathMatch[1]).trim();
      if (pathCode) return pathCode;
    }
    const params = new URLSearchParams(window.location.search);
    const code = (params.get('product') || params.get('item') || '').trim();
    return code || null;
  } catch {
    return null;
  }
}

export function readSearchQueryFromUrl(): string {
  try {
    const params = new URLSearchParams(window.location.search);
    return (params.get('q') || '').trim();
  } catch {
    return '';
  }
}

/**
 * Normalizes the browser URL to `/products/CODE/` (or `/` when closed) and strips
 * legacy `?product=` / `?item=` parameters while preserving history when `push` is requested.
 */
export function syncUrlToProduct(code: string | null, push = false): void {
  try {
    const url = new URL(window.location.href);
    const hadLegacyQuery = url.searchParams.has('product') || url.searchParams.has('item');

    url.searchParams.delete('product');
    url.searchParams.delete('item');
    url.pathname = code ? `/products/${encodeURIComponent(code)}/` : '/';

    const currentUrl = window.location.pathname + window.location.search + window.location.hash;
    const nextUrl = url.pathname + url.search + url.hash;
    if (currentUrl === nextUrl) return;

    if (push && !hadLegacyQuery) {
      window.history.pushState({ product: code }, '', nextUrl);
    } else {
      window.history.replaceState({ product: code }, '', nextUrl);
    }
  } catch {
    // Ignore history API errors in restricted iframe environments
  }
}

export function getCanonicalProductUrl(code: string): string {
  return `${STORE_CONFIG.SITE_BASE_URL}products/${encodeURIComponent(code)}/`;
}

function upsertMeta(attr: 'name' | 'property', key: string, content: string): void {
  let el = document.querySelector<HTMLMetaElement>(`meta[${attr}="${key}"]`);
  if (!el) {
    el = document.createElement('meta');
    el.setAttribute(attr, key);
    document.head.appendChild(el);
  }
  el.setAttribute('content', content);
}

function upsertCanonical(href: string): void {
  let link = document.querySelector<HTMLLinkElement>('link[rel="canonical"]');
  if (!link) {
    link = document.createElement('link');
    link.setAttribute('rel', 'canonical');
    document.head.appendChild(link);
  }
  link.setAttribute('href', href);
}

function removeProductJsonLd(): void {
  const existing = document.getElementById(PRODUCT_JSONLD_ID);
  if (existing) existing.remove();
}

function upsertProductJsonLd(product: Product): void {
  const canonicalUrl = getCanonicalProductUrl(product.code);
  const primaryTitle = getPrimaryDarazTitle(product.darazName, product.name);
  const alternateNames = Array.from(
    new Set(
      [product.darazName, primaryTitle, product.name, product.nepaliName]
        .map((s) => (s || '').trim())
        .filter(Boolean)
    )
  );
  const imageUrls =
    product.images.length > 0
      ? product.images.map(toAbsoluteImageUrl)
      : [DEFAULT_IMAGE];

  const description =
    product.darazName ||
    `${product.name} (${product.nepaliName}) — authentic Nepali ${product.section.toLowerCase()} available at New Sujan Store, Kathmandu.`;

  const payload: Record<string, unknown> = {
    '@context': 'https://schema.org',
    '@type': 'Product',
    name: product.darazName ? `${primaryTitle} (${product.name})` : product.name,
    alternateName: alternateNames.length > 0 ? alternateNames : undefined,
    keywords: product.darazName || undefined,
    sku: product.code,
    mpn: product.code,
    category: product.section,
    description,
    image: imageUrls,
    url: canonicalUrl,
    brand: {
      '@type': 'Brand',
      name: STORE_CONFIG.STORE_NAME,
    },
    offers: {
      '@type': 'Offer',
      url: canonicalUrl,
      priceCurrency: 'NPR',
      price: product.price > 0 ? String(product.price) : undefined,
      availability: 'https://schema.org/InStock',
      itemCondition: 'https://schema.org/NewCondition',
      seller: {
        '@type': 'Organization',
        name: STORE_CONFIG.STORE_NAME,
        url: STORE_CONFIG.SITE_BASE_URL,
      },
    },
  };

  let script = document.getElementById(PRODUCT_JSONLD_ID) as HTMLScriptElement | null;
  if (!script) {
    script = document.createElement('script');
    script.id = PRODUCT_JSONLD_ID;
    script.type = 'application/ld+json';
    document.head.appendChild(script);
  }
  script.textContent = JSON.stringify(payload);
}

/**
 * Dynamically synchronizes page title, description, canonical URL, OpenGraph,
 * Twitter Card metadata, and Product JSON-LD structured data.
 */
export function applyPageSeo(product?: Product): void {
  if (!product) {
    document.title = DEFAULT_TITLE;
    upsertCanonical(STORE_CONFIG.SITE_BASE_URL);
    upsertMeta('name', 'description', DEFAULT_DESCRIPTION);
    upsertMeta('property', 'og:type', 'website');
    upsertMeta('property', 'og:url', STORE_CONFIG.SITE_BASE_URL);
    upsertMeta('property', 'og:title', DEFAULT_TITLE);
    upsertMeta('property', 'og:description', DEFAULT_DESCRIPTION);
    upsertMeta('property', 'og:image', DEFAULT_IMAGE);
    upsertMeta('name', 'twitter:title', DEFAULT_TITLE);
    upsertMeta('name', 'twitter:description', DEFAULT_DESCRIPTION);
    upsertMeta('name', 'twitter:image', DEFAULT_IMAGE);
    removeProductJsonLd();
    return;
  }

  const canonicalUrl = getCanonicalProductUrl(product.code);
  const priceLabel = formatPrice(product.price);
  const primaryTitle = getPrimaryDarazTitle(product.darazName, product.name);
  const title = product.darazName
    ? `${primaryTitle} — ${product.name} (${product.code}) | ${priceLabel} | New Sujan Store`
    : `${product.name} (${product.code}) — ${priceLabel} | New Sujan Store`;
  const description = (
    product.darazName ||
    `Buy ${product.name} (${product.nepaliName}) in Kathmandu at New Sujan Store. ${product.section} · ${priceLabel}. Free Kathmandu Valley delivery.`
  ).slice(0, 160);
  const primaryImage = toAbsoluteImageUrl(product.images[0] ?? '');

  document.title = title;
  upsertCanonical(canonicalUrl);
  upsertMeta('name', 'description', description);
  upsertMeta('property', 'og:type', 'product');
  upsertMeta('property', 'og:url', canonicalUrl);
  upsertMeta('property', 'og:title', title);
  upsertMeta('property', 'og:description', description);
  upsertMeta('property', 'og:image', primaryImage);
  upsertMeta('name', 'twitter:title', title);
  upsertMeta('name', 'twitter:description', description);
  upsertMeta('name', 'twitter:image', primaryImage);

  upsertProductJsonLd(product);
}
