/**
 * Revision History:
 * - Build 1: Generated sitemap.xml, llms.txt, llms-full.txt, JSON-LD ItemList, and <noscript>
 *   catalog using query-parameter product URLs (`/?product=CODE`).
 * - Build 2 (2026-12-07): Switched all product URLs to clean pre-rendered `/products/<CODE>/`
 *   canonical URLs across sitemap.xml, llms.txt, llms-full.txt, JSON-LD ItemList, and <noscript>.
 * - Build 3 (2026-12-07): Led all product titles, JSON-LD ItemList Product.name / alternateName /
 *   keywords, <noscript> catalog links, and llms.txt / llms-full.txt entries with the Daraz Name.
 */
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT = path.resolve(__dirname, '..');

const SITE_BASE = 'https://sujanstore.com.np/';
const CATALOG_PATH = path.join(ROOT, 'public/data/sujan_catalog.json');
const INDEX_PATH = path.join(ROOT, 'index.html');
const SITEMAP_PATH = path.join(ROOT, 'public/sitemap.xml');
const LLMS_PATH = path.join(ROOT, 'public/llms.txt');
const LLMS_FULL_PATH = path.join(ROOT, 'public/llms-full.txt');

const FAQ_ENTRIES = [
  {
    q: 'Where is New Sujan Store located in Nepal?',
    a: 'New Sujan Store is located in Chamati, Kathmandu, Bagmati Province, Nepal. Customers can order online via sujanstore.com.np or directly on WhatsApp at +977-9851237839.',
  },
  {
    q: 'What ceremonial and wedding products does New Sujan Store sell?',
    a: 'New Sujan Store offers authentic Nepali ceremonial and wedding products including handcrafted Annaprasan (Pasni) and wedding Jari Malas, embroidered velvet Makhmal potli bags and clutches, red bridal Ghumto veils, Nariwol (coconut & supari) sagun sets, Sindur Chopne, traditional Lachha Dhago, Saptarangi Bhaitika sets, Newari Taral Alta (Ala), Natthi hair accessories, and bridal Makhmal velvet heel shoes.',
  },
  {
    q: 'Does New Sujan Store offer delivery in Kathmandu Valley and outside Kathmandu?',
    a: 'Yes. New Sujan Store provides free delivery inside Kathmandu Valley (Kathmandu, Lalitpur, and Bhaktapur) and nationwide shipping across Nepal.',
  },
  {
    q: 'What payment methods are accepted at New Sujan Store?',
    a: 'New Sujan Store accepts Cash on Delivery (COD), eSewa, Fonepay, and bank transfers.',
  },
  {
    q: 'How do I place an order at New Sujan Store?',
    a: 'Add items to your shopping bag on https://sujanstore.com.np/, enter your delivery details, and send your order directly on WhatsApp (+977-9851237839). You can also shop through our official Daraz Nepal store.',
  },
];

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
  return price > 0 ? `NPR ${Number(price).toLocaleString('en-US')}` : 'Price on Inquiry';
}

function toAbsoluteUrl(img) {
  if (!img) return `${SITE_BASE}preview.png`;
  if (img.startsWith('http://') || img.startsWith('https://')) return img;
  return `${SITE_BASE}${img.replace(/^\/+/, '')}`;
}

// Build canonical product detail page URL under /products/<CODE>/
function productUrl(code) {
  return `${SITE_BASE}products/${encodeURIComponent(code)}/`;
}

function getPrimaryDarazTitle(darazName, fallbackName) {
  const raw = String(darazName ?? '').trim();
  if (!raw) return fallbackName;
  const segs = raw
    .split(/\s*[|/]\s*/)
    .map((s) => s.replace(/^\d+\.\s*/, '').trim())
    .filter(Boolean);
  if (segs.length === 0) return fallbackName;
  if (segs[0].length < 18 && segs[1]) {
    return `${segs[0]} — ${segs[1]}`;
  }
  return segs[0];
}

function run() {
  const catalog = JSON.parse(fs.readFileSync(CATALOG_PATH, 'utf8'));
  const today = new Date().toISOString().slice(0, 10);

  // Group items by section while preserving catalog order
  const sectionsMap = new Map();
  for (const item of catalog) {
    const sec = item.section || 'Ceremonial Essentials';
    if (!sectionsMap.has(sec)) sectionsMap.set(sec, []);
    sectionsMap.get(sec).push(item);
  }

  // 1. Generate clean 72-URL HTTPS sitemap.xml using static /products/<CODE>/ URLs
  const sitemapUrls = [
    { loc: SITE_BASE, changefreq: 'weekly', priority: '1.0' },
    ...catalog.map((item) => ({
      loc: productUrl(item.code),
      changefreq: 'weekly',
      priority: '0.8',
    })),
  ];

  const sitemapXml = [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
    ...sitemapUrls.map(
      (u) =>
        `  <url><loc>${u.loc}</loc><lastmod>${today}</lastmod><changefreq>${u.changefreq}</changefreq><priority>${u.priority}</priority></url>`
    ),
    '</urlset>',
    '',
  ].join('\n');
  fs.writeFileSync(SITEMAP_PATH, sitemapXml, 'utf8');

  // 2. Generate concise llms.txt (standard overview + categories + top links)
  const llmsSummaryLines = [
    '# New Sujan Store',
    '',
    '> Authentic Nepali ceremonial, wedding, Pasni (Annaprashan), Bratabandha, and festive boutique in Chamati, Kathmandu, Nepal. Free delivery inside Kathmandu Valley and nationwide shipping across Nepal.',
    '',
    '## Store Details',
    '- Website: https://sujanstore.com.np/',
    '- Full Product Catalog (Markdown for LLMs): https://sujanstore.com.np/llms-full.txt',
    '- Sitemap: https://sujanstore.com.np/sitemap.xml',
    '- Address: Chamati, Kathmandu, Bagmati, Nepal',
    '- WhatsApp & Phone: +977-9851237839 (https://wa.me/9779851237839)',
    '- Email: Sujan.store.np@gmail.com',
    '- Delivery: Free Delivery in Kathmandu Valley; Nationwide Shipping across Nepal',
    '- Payment Methods: Cash on Delivery (COD), eSewa, Fonepay, Bank Transfer',
    '- Price Range: NPR 150 – NPR 2,500',
    '',
    '## Official Channels',
    '- Daraz Nepal Store: https://www.daraz.com.np/shop/qph7mfs9',
    '- Instagram: https://instagram.com/store_sujan',
    '- Facebook: https://www.facebook.com/sujanstore.makhan',
    '- TikTok: https://tiktok.com/@sujan_store',
    '- Linktree: https://linktr.ee/SujanStore',
    '',
    `## Collections (${catalog.length} Products)`,
  ];

  for (const [section, items] of sectionsMap.entries()) {
    const prices = items.map((i) => i.price).filter((p) => p > 0);
    const minP = Math.min(...prices);
    const maxP = Math.max(...prices);
    const range = prices.length ? `NPR ${minP.toLocaleString('en-US')}–${maxP.toLocaleString('en-US')}` : 'Price on Inquiry';
    llmsSummaryLines.push(`- **${section}** (${items.length} items, ${range})`);
  }

  llmsSummaryLines.push('', '## Complete Product Index');
  for (const [section, items] of sectionsMap.entries()) {
    llmsSummaryLines.push('', `### ${section}`);
    for (const item of items) {
      const url = productUrl(item.code);
      const primaryTitle = getPrimaryDarazTitle(item.daraz_name, item.name);
      const nep = item.nepali_name ? ` (${item.nepali_name})` : '';
      llmsSummaryLines.push(
        item.daraz_name
          ? `- [${primaryTitle} — ${item.name}${nep} (${formatPrice(item.price)})](${url}) · SKU: ${item.code}`
          : `- [${item.name}${nep} — ${formatPrice(item.price)}](${url}) · SKU: ${item.code}`
      );
    }
  }

  llmsSummaryLines.push('', '## Frequently Asked Questions');
  for (const faq of FAQ_ENTRIES) {
    llmsSummaryLines.push(`- **${faq.q}** ${faq.a}`);
  }
  llmsSummaryLines.push('');
  fs.writeFileSync(LLMS_PATH, llmsSummaryLines.join('\n'), 'utf8');

  // 3. Generate detailed llms-full.txt (includes full descriptions & image URLs)
  const llmsFullLines = [
    '# New Sujan Store — Complete Product Catalog & Store Reference',
    '',
    'Canonical Website: https://sujanstore.com.np/',
    'Store Name: New Sujan Store',
    'Location: Chamati, Kathmandu, Bagmati, Nepal',
    'WhatsApp / Phone: +977-9851237839',
    'Email: Sujan.store.np@gmail.com',
    'Delivery: Free Delivery in Kathmandu Valley, Nationwide Shipping across Nepal',
    'Payments: Cash on Delivery (COD), eSewa, Fonepay, Bank Transfer',
    '',
    '## Frequently Asked Questions',
    ...FAQ_ENTRIES.flatMap((faq) => [`### ${faq.q}`, faq.a, '']),
    `## Full Product Directory (${catalog.length} Items)`,
  ];

  for (const [section, items] of sectionsMap.entries()) {
    llmsFullLines.push('', `### ${section}`);
    for (const item of items) {
      const url = productUrl(item.code);
      const primaryTitle = getPrimaryDarazTitle(item.daraz_name, item.name);
      const img = toAbsoluteUrl((item.images || [])[0]);
      llmsFullLines.push(
        `- **${primaryTitle}**${item.nepali_name ? ` (${item.nepali_name})` : ''}`,
        `  - Catalog Name: ${item.name}`,
        `  - SKU: ${item.code}`,
        `  - Category: ${section} / ${item.group || 'Ceremonial'}`,
        `  - Price: ${formatPrice(item.price)}`,
        `  - Availability: In Stock`,
        `  - URL: ${url}`,
        `  - Image: ${img}`
      );
      if (item.daraz_name) {
        llmsFullLines.push(`  - Daraz Name: ${item.daraz_name}`);
      }
    }
  }
  llmsFullLines.push('');
  fs.writeFileSync(LLMS_FULL_PATH, llmsFullLines.join('\n'), 'utf8');

  // 4. Build static ItemList + FAQPage JSON-LD and semantic <noscript> catalog for index.html
  const itemListGraph = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'ItemList',
        '@id': `${SITE_BASE}#catalog`,
        name: 'New Sujan Store Official Product Catalog',
        numberOfItems: catalog.length,
        itemListElement: catalog.map((item, idx) => {
          const itemCanonicalUrl = productUrl(item.code);
          const primaryTitle = getPrimaryDarazTitle(item.daraz_name, item.name);
          const alternateNames = Array.from(
            new Set(
              [item.daraz_name, primaryTitle, item.name, item.nepali_name]
                .map((s) => String(s || '').trim())
                .filter(Boolean)
            )
          );
          const image = toAbsoluteUrl((item.images || [])[0]);
          return {
            '@type': 'ListItem',
            position: idx + 1,
            url: itemCanonicalUrl,
            item: {
              '@type': 'Product',
              name: item.daraz_name ? `${primaryTitle} (${item.name})` : item.name,
              alternateName: alternateNames.length > 0 ? alternateNames : undefined,
              keywords: item.daraz_name || undefined,
              sku: item.code,
              category: item.section,
              description:
                item.daraz_name ||
                `${item.name} (${item.nepali_name || ''}) — authentic Nepali ${item.section} available at New Sujan Store, Kathmandu.`,
              image,
              url: itemCanonicalUrl,
              brand: {
                '@type': 'Brand',
                name: 'New Sujan Store',
              },
              offers: {
                '@type': 'Offer',
                url: itemCanonicalUrl,
                priceCurrency: 'NPR',
                price: item.price > 0 ? String(item.price) : undefined,
                availability: 'https://schema.org/InStock',
                itemCondition: 'https://schema.org/NewCondition',
              },
            },
          };
        }),
      },
      {
        '@type': 'FAQPage',
        '@id': `${SITE_BASE}#faq`,
        mainEntity: FAQ_ENTRIES.map((faq) => ({
          '@type': 'Question',
          name: faq.q,
          acceptedAnswer: {
            '@type': 'Answer',
            text: faq.a,
          },
        })),
      },
    ],
  };

  const jsonLdBlock = [
    '<!-- AUTO-SEO-JSONLD-START -->',
    `    <script type="application/ld+json">${escapeScriptJson(itemListGraph)}</script>`,
    '    <!-- AUTO-SEO-JSONLD-END -->',
  ].join('\n');

  const noscriptSections = [];
  for (const [section, items] of sectionsMap.entries()) {
    const rows = items
      .map((item) => {
        const url = productUrl(item.code);
        const primaryTitle = getPrimaryDarazTitle(item.daraz_name, item.name);
        const nep = item.nepali_name ? ` (${escapeHtml(item.nepali_name)})` : '';
        const desc = item.daraz_name ? ` — ${escapeHtml(item.daraz_name)}` : '';
        const label = item.daraz_name
          ? `${escapeHtml(primaryTitle)} — ${escapeHtml(item.name)}${nep}`
          : `${escapeHtml(item.name)}${nep}`;
        return `          <li><a href="${url}">${label}</a> · SKU ${escapeHtml(item.code)} · ${escapeHtml(formatPrice(item.price))}${desc}</li>`;
      })
      .join('\n');
    noscriptSections.push(`        <h3>${escapeHtml(section)}</h3>\n        <ul>\n${rows}\n        </ul>`);
  }

  const noscriptFaq = FAQ_ENTRIES.map(
    (faq) => `        <dt>${escapeHtml(faq.q)}</dt>\n        <dd>${escapeHtml(faq.a)}</dd>`
  ).join('\n');

  const noscriptBlock = [
    '<!-- AUTO-NOSCRIPT-CATALOG-START -->',
    '    <noscript>',
    '      <main style="max-width:960px;margin:0 auto;padding:24px;font-family:sans-serif;line-height:1.6">',
    '        <h1>New Sujan Store — Traditional &amp; Ceremonial Boutique (Kathmandu, Nepal)</h1>',
    '        <p>Authentic Nepali ceremonial wear, handcrafted Annaprasan &amp; wedding Jari Malas, Makhmal velvet clutches, bridal Ghumto, Nariwol sets, Sindur Chopne, Dhago, and festive essentials. Located in Chamati, Kathmandu. Free delivery in Kathmandu Valley &amp; nationwide shipping across Nepal. Order on WhatsApp: <a href="https://wa.me/9779851237839">+977 9851237839</a> or email <a href="mailto:Sujan.store.np@gmail.com">Sujan.store.np@gmail.com</a>.</p>',
    `        <h2>Official Product Catalog (${catalog.length} Items)</h2>`,
    ...noscriptSections,
    '        <h2>Frequently Asked Questions</h2>',
    '        <dl>',
    noscriptFaq,
    '        </dl>',
    '      </main>',
    '    </noscript>',
    '    <!-- AUTO-NOSCRIPT-CATALOG-END -->',
  ].join('\n');

  let html = fs.readFileSync(INDEX_PATH, 'utf8');
  html = html.replace(
    /<!-- AUTO-SEO-JSONLD-START -->[\s\S]*?<!-- AUTO-SEO-JSONLD-END -->/,
    jsonLdBlock
  );
  html = html.replace(
    /<!-- AUTO-NOSCRIPT-CATALOG-START -->[\s\S]*?<!-- AUTO-NOSCRIPT-CATALOG-END -->/,
    noscriptBlock
  );
  fs.writeFileSync(INDEX_PATH, html, 'utf8');

  console.log(
    `SEO sync complete: ${sitemapUrls.length} sitemap URLs, ${catalog.length} products in llms.txt, llms-full.txt, JSON-LD ItemList, and <noscript> catalog.`
  );
}

run();
