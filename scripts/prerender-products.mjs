/**
 * Revision History:
 * - Build 1 (2026-12-07): Initial static pre-renderer generating per-product HTML pages
 *   under `dist/products/<CODE>/index.html` with self-referencing canonical URLs,
 *   unique metadata, Product + BreadcrumbList JSON-LD, semantic product HTML inside #root,
 *   and a noindex fallback `dist/404.html`.
 */
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT = path.resolve(__dirname, '..');

const SITE_BASE = 'https://sujanstore.com.np/';
const DIST_DIR = path.join(ROOT, 'dist');
const DIST_INDEX = path.join(DIST_DIR, 'index.html');
const CATALOG_PATH = path.join(ROOT, 'public/data/sujan_catalog.json');

function escapeHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function escapeScriptJson(obj) {
  return JSON.stringify(obj).replace(/<\/script/gi, '<\\/script');
}

function formatPrice(price) {
  return Number(price) > 0 ? `NPR ${Number(price).toLocaleString('en-US')}` : 'Price on Inquiry';
}

function toAbsoluteImageUrl(img) {
  const trimmed = String(img ?? '').trim();
  if (!trimmed) return `${SITE_BASE}preview.png`;
  if (trimmed.startsWith('http://') || trimmed.startsWith('https://')) return trimmed;
  return `${SITE_BASE}${trimmed.replace(/^\/+/, '')}`;
}

function toLocalImageSrc(img) {
  const trimmed = String(img ?? '').trim();
  if (!trimmed) return '/preview.png';
  if (trimmed.startsWith('http://') || trimmed.startsWith('https://')) return trimmed;
  return `/${trimmed.replace(/^\/+/, '')}`;
}

function productUrl(code) {
  return `${SITE_BASE}products/${encodeURIComponent(code)}/`;
}

function replaceMetaByAttr(html, attr, key, value) {
  const escaped = escapeHtml(value);
  const re = new RegExp(`(<meta\\s+[^>]*${attr}=["']${key}["'][^>]*\\scontent=["'])([^"']*)(["'][^>]*>)`, 'i');
  if (re.test(html)) {
    return html.replace(re, `$1${escaped}$3`);
  }
  const reReverse = new RegExp(`(<meta\\s+[^>]*content=["'])([^"']*)(["'][^>]*\\s${attr}=["']${key}["'][^>]*>)`, 'i');
  if (reReverse.test(html)) {
    return html.replace(reReverse, `$1${escaped}$3`);
  }
  return html;
}

function buildProductJsonLd(item, canonicalUrl) {
  const images = Array.isArray(item.images) && item.images.length > 0
    ? item.images.map(toAbsoluteImageUrl)
    : [`${SITE_BASE}preview.png`];

  const section = item.section || 'Ceremonial Essentials';
  const description =
    item.daraz_name ||
    `${item.name} (${item.nepali_name || ''}) — authentic Nepali ${section.toLowerCase()} available at New Sujan Store, Kathmandu.`;

  const graph = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'Product',
        name: item.name,
        alternateName: item.nepali_name || undefined,
        sku: item.code,
        mpn: item.code,
        category: section,
        description,
        image: images,
        url: canonicalUrl,
        brand: {
          '@type': 'Brand',
          name: 'New Sujan Store',
        },
        offers: {
          '@type': 'Offer',
          url: canonicalUrl,
          priceCurrency: 'NPR',
          price: Number(item.price) > 0 ? String(item.price) : undefined,
          availability: 'https://schema.org/InStock',
          itemCondition: 'https://schema.org/NewCondition',
          seller: {
            '@type': 'Organization',
            name: 'New Sujan Store',
            url: SITE_BASE,
          },
        },
      },
      {
        '@type': 'BreadcrumbList',
        itemListElement: [
          {
            '@type': 'ListItem',
            position: 1,
            name: 'Home',
            item: SITE_BASE,
          },
          {
            '@type': 'ListItem',
            position: 2,
            name: section,
            item: SITE_BASE,
          },
          {
            '@type': 'ListItem',
            position: 3,
            name: `${item.name} (${item.code})`,
            item: canonicalUrl,
          },
        ],
      },
    ],
  };

  return `<script id="sujan-product-jsonld" type="application/ld+json">${escapeScriptJson(graph)}</script>`;
}

function buildProductRootHtml(item, relatedItems) {
  const section = item.section || 'Ceremonial Essentials';
  const group = item.group || 'Ceremonial';
  const priceLabel = formatPrice(item.price);
  const images = Array.isArray(item.images) ? item.images.slice(0, 2) : [];
  const description =
    item.daraz_name ||
    `Buy ${item.name}${item.nepali_name ? ` (${item.nepali_name})` : ''} in Kathmandu at New Sujan Store. Authentic Nepali ${section.toLowerCase()} with free Kathmandu Valley delivery.`;
  const waMsg = encodeURIComponent(
    `Namaste New Sujan Store! I would like to inquire about ${item.name} [${item.code}] (${priceLabel}).`
  );
  const waUrl = `https://wa.me/9779851237839?text=${waMsg}`;

  const imageTags = images
    .map(
      (img, idx) =>
        `<img src="${escapeHtml(toLocalImageSrc(img))}" alt="${escapeHtml(
          idx === 0 ? `${item.name} — ${section} (${item.code})` : `${item.name} alternate view`
        )}" style="max-width:320px;width:100%;height:auto;border-radius:12px" />`
    )
    .join('\n          ');

  const relatedLinks = relatedItems
    .map(
      (rel) =>
        `<li><a href="/products/${encodeURIComponent(rel.code)}/">${escapeHtml(rel.name)} (${escapeHtml(
          rel.code
        )}) — ${escapeHtml(formatPrice(rel.price))}</a></li>`
    )
    .join('\n          ');

  return `<div id="root">
      <main style="max-width:960px;margin:0 auto;padding:24px;font-family:sans-serif;line-height:1.6">
        <nav aria-label="Breadcrumb"><a href="/">New Sujan Store</a> / <span>${escapeHtml(section)}</span> / <span>${escapeHtml(item.code)}</span></nav>
        <h1>${escapeHtml(item.name)}</h1>
        ${item.nepali_name ? `<p>${escapeHtml(item.nepali_name)}</p>` : ''}
        <p><strong>SKU:</strong> ${escapeHtml(item.code)} · <strong>Collection:</strong> ${escapeHtml(section)} (${escapeHtml(group)}) · <strong>Price:</strong> ${escapeHtml(priceLabel)}</p>
        <div>
          ${imageTags}
        </div>
        <p>${escapeHtml(description)}</p>
        <p>Available in Chamati, Kathmandu with free Kathmandu Valley delivery and nationwide shipping across Nepal.</p>
        <p><a href="${waUrl}">Order or Inquire on WhatsApp (+977 9851237839)</a></p>
        ${relatedLinks ? `<section><h2>More in ${escapeHtml(section)}</h2><ul>\n          ${relatedLinks}\n        </ul></section>` : ''}
      </main>
    </div>`;
}

function build404Html() {
  return `<!doctype html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <meta name="robots" content="noindex, nofollow" />
    <title>Page Not Found | New Sujan Store</title>
    <script>
      (function () {
        try {
          var match = /^\\/products\\/([^/]+)\\/?$/i.exec(window.location.pathname);
          if (match && match[1]) {
            window.location.replace('/?product=' + encodeURIComponent(decodeURIComponent(match[1])));
          }
        } catch (e) {}
      })();
    </script>
  </head>
  <body style="font-family:sans-serif;background:#FAF8F5;color:#181314;padding:40px 20px;text-align:center">
    <main style="max-width:520px;margin:0 auto">
      <h1 style="font-size:24px;margin-bottom:12px">Page Not Found</h1>
      <p style="margin-bottom:20px">The page you requested could not be found at New Sujan Store.</p>
      <p><a href="/" style="color:#6B182C;font-weight:600">Return to New Sujan Store Catalog</a></p>
    </main>
  </body>
</html>
`;
}

function run() {
  if (!fs.existsSync(DIST_INDEX)) {
    throw new Error('dist/index.html not found. Run vite build first.');
  }

  const templateHtml = fs.readFileSync(DIST_INDEX, 'utf8');
  const catalog = JSON.parse(fs.readFileSync(CATALOG_PATH, 'utf8'));

  let count = 0;
  for (const item of catalog) {
    if (!item || !item.code) continue;

    const canonicalUrl = productUrl(item.code);
    const section = item.section || 'Ceremonial Essentials';
    const priceLabel = formatPrice(item.price);
    const title = `${item.name} (${item.code}) — ${priceLabel} | New Sujan Store`;
    const description = (
      item.daraz_name ||
      `Buy ${item.name} (${item.nepali_name || ''}) in Kathmandu at New Sujan Store. ${section} · ${priceLabel}. Free Kathmandu Valley delivery.`
    ).slice(0, 160);
    const primaryImage = toAbsoluteImageUrl((item.images || [])[0]);

    const relatedItems = catalog
      .filter((other) => other.section === section && other.code !== item.code)
      .slice(0, 4);

    let pageHtml = templateHtml;
    pageHtml = pageHtml.replace(/<title>[\s\S]*?<\/title>/i, `<title>${escapeHtml(title)}</title>`);
    pageHtml = pageHtml.replace(
      /<link\s+rel=["']canonical["']\s+href=["'][^"']*["']\s*\/?>/i,
      `<link rel="canonical" href="${canonicalUrl}" />`
    );

    pageHtml = replaceMetaByAttr(pageHtml, 'name', 'description', description);
    pageHtml = replaceMetaByAttr(pageHtml, 'property', 'og:type', 'product');
    pageHtml = replaceMetaByAttr(pageHtml, 'property', 'og:url', canonicalUrl);
    pageHtml = replaceMetaByAttr(pageHtml, 'property', 'og:title', title);
    pageHtml = replaceMetaByAttr(pageHtml, 'property', 'og:description', description);
    pageHtml = replaceMetaByAttr(pageHtml, 'property', 'og:image', primaryImage);
    pageHtml = replaceMetaByAttr(pageHtml, 'property', 'og:image:alt', `${item.name} — ${section}`);
    pageHtml = replaceMetaByAttr(pageHtml, 'name', 'twitter:title', title);
    pageHtml = replaceMetaByAttr(pageHtml, 'name', 'twitter:description', description);
    pageHtml = replaceMetaByAttr(pageHtml, 'name', 'twitter:image', primaryImage);

    pageHtml = pageHtml.replace(
      /<!-- AUTO-SEO-JSONLD-START -->[\s\S]*?<!-- AUTO-SEO-JSONLD-END -->/,
      buildProductJsonLd(item, canonicalUrl)
    );
    pageHtml = pageHtml.replace(
      /<!-- AUTO-NOSCRIPT-CATALOG-START -->[\s\S]*?<!-- AUTO-NOSCRIPT-CATALOG-END -->/,
      ''
    );
    pageHtml = pageHtml.replace(
      /<div\s+id=["']root["']\s*><\/div>/i,
      buildProductRootHtml(item, relatedItems)
    );

    const outDir = path.join(DIST_DIR, 'products', item.code);
    fs.mkdirSync(outDir, { recursive: true });
    fs.writeFileSync(path.join(outDir, 'index.html'), pageHtml, 'utf8');
    count += 1;
  }

  fs.writeFileSync(path.join(DIST_DIR, '404.html'), build404Html(), 'utf8');
  console.log(`Pre-rendered ${count} static product pages into dist/products/<CODE>/index.html + dist/404.html`);
}

run();
