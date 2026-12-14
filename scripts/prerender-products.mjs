/**
 * Revision History:
 * - Build 5 (2026-12-14): Pre-rendered dist/return-policy/index.html, added MerchantReturnPolicy
 *   and return policy note on product pages, and added shoe size-exchange FAQ to bridal-shoes.
 * - Build 4 (2026-12-10): Expanded comprehensive English, Romanized Nepali (mala/malla,
 *   nariwol/nariwal, sindur/sindoor, makhmal/makhmali), Devanagari, and Nepal city keywords
 *   across all 71 Product pages, Product/CollectionPage/ItemList JSON-LD schemas, and
 *   collection hub pages (including Dubo Mala/Dubo Malla FAQ).
 * Full-Catalog Static Pre-Renderer for New Sujan Store:
 * - Pre-renders all 71 individual static product pages under `dist/products/<CODE>/index.html`
 *   with high-intent transactional "Buy [Product] Online in Nepal" titles and rich schemas.
 * - Pre-renders 7 dedicated collection hubs + search aliases:
 *   1. `dist/potli-bags/index.html` & `dist/collections/potli-bags/index.html`
 *   2. `dist/jari-malas/index.html` & `dist/annaprasan-mala/index.html`
 *   3. `dist/bridal-sets/index.html`, `dist/bridal-ghumto/index.html` & `dist/nariwol-sets/index.html`
 *   4. `dist/traditional-dhago/index.html` & `dist/lachha-dori/index.html`
 *   5. `dist/ceremonial-essentials/index.html` & `dist/sindur-chopne/index.html`
 *   6. `dist/bridal-shoes/index.html` & `dist/makhmal-shoes/index.html`
 *   7. `dist/traditional-jewelry/index.html`
 * - Generates `dist/404.html` with product fallback redirection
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

function getProductIntentTitle(item) {
  const primaryTitle = getPrimaryDarazTitle(item.daraz_name, item.name);
  const section = item.section || '';
  const isBag = section === 'Bags & Makhmal Clutches';
  const isMala = section === 'Ceremonial Mala & Garlands';
  const isBridal = section === 'Nariwol & Bridal Sets';
  const isDhago = section === 'Traditional Dhago';
  const isShoes = section === 'Footwear';
  const isCeremonial = section === 'Ceremonial Essentials';
  const isJewelry = section === 'Bangles & Traditional Jewelry';

  let qualifier = '';
  if (isBag && !/potli|clutch|bag/i.test(primaryTitle)) qualifier = ' Potli Bag';
  else if (isMala && !/mala/i.test(primaryTitle)) qualifier = ' Jari Mala';
  else if (isBridal && /ghumto/i.test(item.name || primaryTitle) && !/ghumto/i.test(primaryTitle)) qualifier = ' Bridal Ghumto';
  else if (isBridal && /nariwol|nariwal/i.test(item.name || primaryTitle) && !/nariwal|nariwol|sagun/i.test(primaryTitle)) qualifier = ' Sagun Set';
  else if (isDhago && !/dhago|dori|sachika/i.test(primaryTitle)) qualifier = ' Lachha Dori';
  else if (isShoes && !/shoes|jutti/i.test(primaryTitle)) qualifier = ' Bridal Velvet Shoes';
  else if (isCeremonial && /sindur|sindoor/i.test(item.name || primaryTitle) && !/sindur|sindoor/i.test(primaryTitle)) qualifier = ' Sindur Chopne';
  else if (isCeremonial && /alta|ala/i.test(item.name || primaryTitle) && !/alta|ala/i.test(primaryTitle)) qualifier = ' Newari Alta';
  else if (isCeremonial && /tika/i.test(item.name || primaryTitle) && !/tika/i.test(primaryTitle)) qualifier = ' Tika Set';
  else if (isJewelry && !/natthi|naththi/i.test(primaryTitle)) qualifier = ' Traditional Natthi';

  return `Buy ${primaryTitle}${qualifier} Online in Nepal`;
}

function getCollectionHubSlug(section) {
  switch (section) {
    case 'Bags & Makhmal Clutches':
      return 'potli-bags';
    case 'Ceremonial Mala & Garlands':
      return 'jari-malas';
    case 'Nariwol & Bridal Sets':
      return 'bridal-sets';
    case 'Traditional Dhago':
      return 'traditional-dhago';
    case 'Ceremonial Essentials':
      return 'ceremonial-essentials';
    case 'Footwear':
      return 'bridal-shoes';
    case 'Bangles & Traditional Jewelry':
      return 'traditional-jewelry';
    default:
      return '';
  }
}

function buildRichProductKeywords(item) {
  const section = item.section || 'Ceremonial Essentials';
  const name = item.name || '';
  const daraz = item.daraz_name || '';
  const nepali = item.nepali_name || '';
  const primaryTitle = getPrimaryDarazTitle(daraz, name);
  const intentTitle = getProductIntentTitle(item);
  const text = `${name} ${daraz} ${nepali} ${section}`.toLowerCase();

  const terms = [
    `buy ${name.toLowerCase()} online in nepal`,
    intentTitle.toLowerCase(),
    primaryTitle.toLowerCase(),
    ...daraz
      .split(/\s*[|/]\s*/)
      .map((s) => s.trim())
      .filter(Boolean),
    name,
    nepali,
    section,
    item.group || '',
    item.code || '',
  ];

  if (section === 'Bags & Makhmal Clutches' || /potli|bag|clutch/i.test(text)) {
    terms.push(
      'buy potli bag online in nepal',
      'potli bag nepal',
      'velvet potli bags kathmandu',
      'wedding potli bag',
      'bridal potli bag',
      'makhmal bag nepal',
      'makhmali bag',
      'bridal velvet clutch',
      'ethnic party handbag nepal',
      'potli bag price in nepal',
      'मखमली ब्याग',
      'पोटली ब्याग'
    );
  }
  if (section === 'Ceremonial Mala & Garlands' || /\bmala\b|\bmalla\b/i.test(text)) {
    terms.push(
      'buy jari mala online in nepal',
      'jari mala nepal',
      'jari malla nepal',
      'wedding jari mala kathmandu',
      'bridal garland nepal',
      'swayambar mala',
      'marriage mala nepal',
      'जरी माला'
    );
  }
  if (/dubo/i.test(text)) {
    terms.push(
      'buy dubo mala in nepal',
      'buy dubo malla in nepal',
      'dubo mala nepal',
      'dubo malla nepal',
      'dubo jari mala',
      'dubo jari malla',
      'swayambar dubo mala',
      'nepali groom bride dubo garland',
      'दुबोको माला',
      'दुबो जरी माला'
    );
  }
  if (/annaprasan|annaprashan|pasni/i.test(text)) {
    terms.push(
      'annaprasan jari mala',
      'annaprasan jari malla',
      'annaprashan mala nepal',
      'pasni mala nepal',
      'pasni jari mala',
      'baby first rice feeding garland',
      'अन्नप्राशन जरी माला',
      'पास्नी माला'
    );
  }
  if (/ghumto/i.test(text)) {
    terms.push(
      'buy bridal ghumto online in nepal',
      'bridal ghumto nepal',
      'red wedding veil kathmandu',
      'dulahi ghumto',
      'bridal dupatta nepal',
      'nepali marriage veil',
      'ganesh ghumto',
      'दुलही घुम्टो'
    );
  }
  if (/nariwol|nariwal|sagun/i.test(text)) {
    terms.push(
      'buy nariwol set online in nepal',
      'nariwol set nepal',
      'nariwal set kathmandu',
      'nariwal supari sagun set',
      'shubh vivah coconut tray',
      'wedding sagun platter nepal',
      'नरिवल सुपारी सेट'
    );
  }
  if (section === 'Traditional Dhago' || /dhago|dori|sachika/i.test(text)) {
    terms.push(
      'buy lachha dori online in nepal',
      'lachha dori nepal',
      'traditional dhago nepal',
      'lachha dhago',
      'sachika wrist thread',
      'shrawan green dori',
      'sacred hindu thread kathmandu',
      'लच्छा डोरी',
      'धागो'
    );
  }
  if (/sindur|sindoor/i.test(text)) {
    terms.push(
      'buy sindur chopne online in nepal',
      'sindur chopne nepal',
      'sindoor chopne kathmandu',
      'makhmali sindur chopne',
      'nepali bridal sindur cover',
      'सिन्दूर चोप्ने'
    );
  }
  if (/alta|\bala\b/i.test(text)) {
    terms.push(
      'buy taral alta online in nepal',
      'newari alta nepal',
      'ala liquid red color hands feet',
      'bridal alta kathmandu',
      'bhaitika alta',
      'तरल आला'
    );
  }
  if (/tika/i.test(text)) {
    terms.push(
      'buy saptarangi tika online in nepal',
      'saptarangi bhaitika set',
      '11 rangi tika set nepal',
      'tihar bhai tika puja set kathmandu',
      'सप्तरङ्गी टीका'
    );
  }
  if (section === 'Footwear' || /shoes|jutti|heel/i.test(text)) {
    terms.push(
      'buy bridal shoes online in nepal',
      'makhmal shoes nepal',
      'makhmali bridal heels',
      'red velvet wedding shoes kathmandu',
      'bridal jutti nepal',
      'dulahi jutta',
      'मखमली जुत्ता'
    );
  }
  if (section === 'Bangles & Traditional Jewelry' || /natthi|naththi/i.test(text)) {
    terms.push(
      'buy nepali natthi online in nepal',
      'traditional natthi nepal',
      'naththi hair accessory kathmandu',
      'cultural beaded jewelry nepal',
      'नत्थी'
    );
  }

  terms.push(
    'nepali ceremonial wear',
    'nepali wedding items',
    'kathmandu',
    'lalitpur',
    'bhaktapur',
    'pokhara',
    'nepal',
    'free delivery kathmandu',
    'cash on delivery nepal',
    'new sujan store',
    'sujan store'
  );

  return Array.from(new Set(terms.map((t) => String(t || '').trim()).filter(Boolean))).join(', ');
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
  const intentTitle = getProductIntentTitle(item);
  const primaryTitle = getPrimaryDarazTitle(item.daraz_name, item.name);
  const hubSlug = getCollectionHubSlug(section);
  const hubUrl = hubSlug ? `${SITE_BASE}${hubSlug}/` : SITE_BASE;

  const alternateNames = Array.from(
    new Set(
      [intentTitle, item.daraz_name, primaryTitle, item.name, item.nepali_name]
        .map((s) => String(s || '').trim())
        .filter(Boolean)
    )
  );

  const description = `Buy authentic ${primaryTitle} (${item.name}${item.nepali_name ? ` · ${item.nepali_name}` : ''}) online in Nepal at New Sujan Store, Kathmandu. ${section} · ${formatPrice(item.price)}. Free delivery in Kathmandu Valley & Cash on Delivery.`;

  const keywords = buildRichProductKeywords(item);

  const graph = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'Product',
        name: `${intentTitle} (${item.name})`,
        alternateName: alternateNames.length > 0 ? alternateNames : undefined,
        keywords,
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
          hasMerchantReturnPolicy:
            section === 'Footwear'
              ? {
                  '@type': 'MerchantReturnPolicy',
                  applicableCountry: 'NP',
                  returnPolicyCategory: 'https://schema.org/MerchantReturnFiniteReturnWindow',
                  merchantReturnDays: 2,
                  returnMethod: 'https://schema.org/ReturnInStore',
                  itemCondition: 'https://schema.org/NewCondition',
                  merchantReturnLink: `${SITE_BASE}return-policy/`,
                  description:
                    'No returns or refunds. Exchange accepted on shoes only if the size is not correct.',
                }
              : {
                  '@type': 'MerchantReturnPolicy',
                  applicableCountry: 'NP',
                  returnPolicyCategory: 'https://schema.org/MerchantReturnNotPermitted',
                  merchantReturnLink: `${SITE_BASE}return-policy/`,
                },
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
            item: hubUrl,
          },
          {
            '@type': 'ListItem',
            position: 3,
            name: `${primaryTitle} (${item.code})`,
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
  const primaryTitle = getPrimaryDarazTitle(item.daraz_name, item.name);
  const intentTitle = getProductIntentTitle(item);
  const images = Array.isArray(item.images) ? item.images.slice(0, 2) : [];
  const hubSlug = getCollectionHubSlug(section);
  const hubUrl = hubSlug ? `/${hubSlug}/` : '/';

  const description = `Buy authentic ${item.name}${item.nepali_name ? ` (${item.nepali_name})` : ''} online in Nepal at New Sujan Store. ${item.daraz_name ? `${item.daraz_name}. ` : ''}Handcrafted Nepali traditional and ceremonial wear available in Chamati, Kathmandu with Free Delivery inside Kathmandu Valley, Cash on Delivery (COD), and fast nationwide shipping across Nepal.`;

  const waMsg = encodeURIComponent(
    `Namaste New Sujan Store! I want to buy: ${item.name} [${item.code}] (${priceLabel}).`
  );
  const waUrl = `https://wa.me/9779851237839?text=${waMsg}`;

  const imageTags = images
    .map(
      (img, idx) =>
        `<img src="${escapeHtml(toLocalImageSrc(img))}" alt="${escapeHtml(
          idx === 0
            ? `${intentTitle} — ${item.name} (${item.code})`
            : `${primaryTitle} (${item.name}) alternate view`
        )}" style="max-width:320px;width:100%;height:auto;border-radius:12px" />`
    )
    .join('\n          ');

  const relatedLinks = relatedItems
    .map((rel) => {
      const relTitle = getPrimaryDarazTitle(rel.daraz_name, rel.name);
      return `<li><a href="/products/${encodeURIComponent(rel.code)}/">${escapeHtml(
        rel.daraz_name ? `${relTitle} — ${rel.name}` : rel.name
      )} (${escapeHtml(rel.code)}) — ${escapeHtml(formatPrice(rel.price))}</a></li>`;
    })
    .join('\n          ');

  return `<div id="root">
      <main style="max-width:960px;margin:0 auto;padding:24px;font-family:sans-serif;line-height:1.6">
        <nav aria-label="Breadcrumb"><a href="/">New Sujan Store</a> / <a href="${hubUrl}">${escapeHtml(section)}</a> / <span>${escapeHtml(item.code)}</span></nav>
        <h1>${escapeHtml(intentTitle)}</h1>
        <p><strong>${escapeHtml(item.name)}</strong>${item.nepali_name ? ` · ${escapeHtml(item.nepali_name)}` : ''}</p>
        <p><strong>SKU:</strong> ${escapeHtml(item.code)} · <strong>Collection:</strong> <a href="${hubUrl}">${escapeHtml(section)}</a> (${escapeHtml(group)}) · <strong>Price:</strong> ${escapeHtml(priceLabel)}</p>
        <div>
          ${imageTags}
        </div>
        <p>${escapeHtml(description)}</p>
        <p>Available in Chamati, Kathmandu with free Kathmandu Valley delivery, Cash on Delivery (COD), and nationwide shipping across Nepal.</p>
        <p>${
          section === 'Footwear'
            ? '<strong>Exchange Policy:</strong> Size exchange accepted on shoes only if the size is not correct (unworn, original condition). No returns or refunds.'
            : '<strong>Return Policy:</strong> No return or exchange on ceremonial &amp; handcrafted items (size exchange is only accepted on shoes).'
        } <a href="/return-policy/" style="color:#6B182C;font-weight:600">Read Return &amp; Exchange Policy</a></p>
        <p style="margin:20px 0">
          <a href="${waUrl}" style="background:#15803d;color:#fff;padding:10px 18px;border-radius:6px;font-weight:700;text-decoration:none;display:inline-block">Order on WhatsApp (+977 9851237839)</a>
        </p>
        <p><a href="${hubUrl}" style="color:#6B182C;font-weight:700">&larr; Browse All in ${escapeHtml(section)}</a></p>
        ${relatedLinks ? `<section style="margin-top:32px"><h2>More in ${escapeHtml(section)}</h2><ul>\n          ${relatedLinks}\n        </ul></section>` : ''}
      </main>
    </div>`;
}

function buildCollectionLandingHtml(config, catalog, templateHtml) {
  const items = catalog.filter(config.filter);
  const canonicalUrl = `${SITE_BASE}${config.slug}/`;
  const primaryImage = toAbsoluteImageUrl(items[0]?.images?.[0] || 'preview.png');

  const graph = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'CollectionPage',
        '@id': `${canonicalUrl}#page`,
        name: config.title,
        description: config.description,
        keywords: config.keywords,
        url: canonicalUrl,
        publisher: {
          '@type': 'Store',
          name: 'New Sujan Store',
          url: SITE_BASE,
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
            name: config.sectionName,
            item: canonicalUrl,
          },
        ],
      },
      {
        '@type': 'ItemList',
        '@id': `${canonicalUrl}#catalog`,
        name: config.title,
        numberOfItems: items.length,
        itemListElement: items.map((item, idx) => {
          const itemUrl = productUrl(item.code);
          const intentTitle = getProductIntentTitle(item);
          const primaryTitle = getPrimaryDarazTitle(item.daraz_name, item.name);
          return {
            '@type': 'ListItem',
            position: idx + 1,
            url: itemUrl,
            item: {
              '@type': 'Product',
              name: `${intentTitle} (${item.name})`,
              alternateName: [intentTitle, item.daraz_name, primaryTitle, item.name, item.nepali_name].filter(Boolean),
              keywords: buildRichProductKeywords(item),
              sku: item.code,
              category: config.sectionName,
              description: `Buy authentic ${primaryTitle} online in Nepal at New Sujan Store. ${formatPrice(item.price)}. Free delivery in Kathmandu.`,
              image: toAbsoluteImageUrl(item.images?.[0]),
              url: itemUrl,
              brand: {
                '@type': 'Brand',
                name: 'New Sujan Store',
              },
              offers: {
                '@type': 'Offer',
                url: itemUrl,
                priceCurrency: 'NPR',
                price: Number(item.price) > 0 ? String(item.price) : undefined,
                availability: 'https://schema.org/InStock',
                itemCondition: 'https://schema.org/NewCondition',
              },
            },
          };
        }),
      },
      {
        '@type': 'FAQPage',
        '@id': `${canonicalUrl}#faq`,
        mainEntity: config.faqList.map((f) => ({
          '@type': 'Question',
          name: f.q,
          acceptedAnswer: {
            '@type': 'Answer',
            text: f.a,
          },
        })),
      },
    ],
  };

  const productCardsHtml = items
    .map((item) => {
      const primaryTitle = getPrimaryDarazTitle(item.daraz_name, item.name);
      const intentTitle = getProductIntentTitle(item);
      const itemUrl = `/products/${encodeURIComponent(item.code)}/`;
      const priceLabel = formatPrice(item.price);
      const imgSrc = toLocalImageSrc(item.images?.[0]);
      const waMsg = encodeURIComponent(
        `Namaste New Sujan Store! I want to buy: ${item.name} [${item.code}] (${priceLabel}).`
      );
      const waUrl = `https://wa.me/9779851237839?text=${waMsg}`;
      return `
        <article style="background:#fff;border:1px solid #e7ded5;border-radius:12px;padding:16px;display:flex;flex-direction:column;justify-content:space-between">
          <div>
            <a href="${itemUrl}">
              <img src="${escapeHtml(imgSrc)}" alt="${escapeHtml(intentTitle)} (${escapeHtml(item.code)})" style="width:100%;height:240px;object-fit:cover;border-radius:8px;margin-bottom:12px" loading="lazy" />
            </a>
            <div style="font-size:12px;font-weight:600;color:#872038;text-transform:uppercase;letter-spacing:0.5px">SKU: ${escapeHtml(item.code)} · In Stock</div>
            <h3 style="font-size:16px;line-height:1.4;margin:6px 0 4px">
              <a href="${itemUrl}" style="color:#181314;text-decoration:none">${escapeHtml(intentTitle)}</a>
            </h3>
            <p style="font-size:13px;color:#6b625b;margin:0 0 10px">${escapeHtml(item.name)}${item.nepali_name ? ` · ${escapeHtml(item.nepali_name)}` : ''}</p>
          </div>
          <div>
            <div style="font-size:18px;font-weight:700;color:#6B182C;margin-bottom:12px">${escapeHtml(priceLabel)}</div>
            <div style="display:flex;gap:8px">
              <a href="${waUrl}" style="flex:1;text-align:center;background:#15803d;color:#fff;padding:8px 12px;border-radius:6px;font-size:13px;font-weight:600;text-decoration:none">Buy on WhatsApp</a>
              <a href="${itemUrl}" style="text-align:center;background:#f5f0eb;color:#181314;padding:8px 12px;border-radius:6px;font-size:13px;font-weight:600;text-decoration:none">Details</a>
            </div>
          </div>
        </article>`;
    })
    .join('\n');

  const faqItemsHtml = config.faqList
    .map(
      (f) => `
        <dt style="font-weight:700;font-size:16px;color:#181314;margin-top:16px">${escapeHtml(f.q)}</dt>
        <dd style="margin:6px 0 16px 0;color:#4a423d;line-height:1.6">${escapeHtml(f.a)}</dd>`
    )
    .join('');

  const badgeHtml = config.badges
    .map(
      (b) =>
        `<span style="background:#fdf2f4;color:#872038;border:1px solid #f8d7dc;padding:6px 12px;border-radius:999px;font-size:13px;font-weight:600">✓ ${escapeHtml(b)}</span>`
    )
    .join('\n            ');

  const bodyContent = `
    <div id="root">
      <main style="max-width:1120px;margin:0 auto;padding:24px 16px;font-family:system-ui,-apple-system,sans-serif;color:#181314;line-height:1.6">
        <nav aria-label="Breadcrumb" style="font-size:14px;margin-bottom:16px;color:#6b625b">
          <a href="/" style="color:#6B182C;text-decoration:none">Home</a> &gt; <span>${escapeHtml(config.sectionName)}</span>
        </nav>

        <header style="margin-bottom:32px;border-bottom:1px solid #ebdcd0;padding-bottom:24px">
          <h1 style="font-size:32px;font-weight:800;color:#6B182C;margin:0 0 12px">${escapeHtml(config.h1)}</h1>
          <p style="font-size:16px;color:#4a423d;max-width:860px;margin:0 0 16px">
            ${escapeHtml(config.lead)}
          </p>
          <div style="display:flex;flex-wrap:wrap;gap:12px;margin-top:16px">
            ${badgeHtml}
          </div>
        </header>

        <section style="margin-bottom:48px">
          <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:20px">
            <h2 style="font-size:22px;font-weight:700;color:#181314;margin:0">${escapeHtml(config.sectionName)} (${items.length} Products)</h2>
            <a href="https://wa.me/9779851237839?text=Namaste!%20I%20want%20to%20order%20from%20${encodeURIComponent(config.sectionName)}" style="background:#6B182C;color:#fff;padding:8px 16px;border-radius:6px;font-size:13px;font-weight:600;text-decoration:none">WhatsApp Inquiry</a>
          </div>
          <div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(240px,1fr));gap:20px">
            ${productCardsHtml}
          </div>
        </section>

        <section style="background:#FAF8F5;border:1px solid #e7ded5;border-radius:12px;padding:28px 24px;margin-bottom:40px">
          <h2 style="font-size:22px;font-weight:700;color:#6B182C;margin:0 0 16px">Frequently Asked Questions</h2>
          <dl>
            ${faqItemsHtml}
          </dl>
        </section>

        <section style="padding:20px;background:#fff;border:1px solid #e7ded5;border-radius:8px">
          <h3 style="font-size:16px;font-weight:700;margin:0 0 8px">Browse All Collections at New Sujan Store:</h3>
          <p style="margin:0;font-size:14px">
            <a href="/potli-bags/" style="color:#6B182C;font-weight:600;text-decoration:underline">Potli Bags &amp; Clutches</a> · 
            <a href="/jari-malas/" style="color:#6B182C;font-weight:600;text-decoration:underline">Annaprasan &amp; Wedding Jari Malas</a> · 
            <a href="/bridal-sets/" style="color:#6B182C;font-weight:600;text-decoration:underline">Bridal Ghumto &amp; Sagun Sets</a> · 
            <a href="/traditional-dhago/" style="color:#6B182C;font-weight:600;text-decoration:underline">Traditional Lachha Dori</a> · 
            <a href="/ceremonial-essentials/" style="color:#6B182C;font-weight:600;text-decoration:underline">Sindur Chopne &amp; Alta</a> · 
            <a href="/bridal-shoes/" style="color:#6B182C;font-weight:600;text-decoration:underline">Red Velvet Bridal Shoes</a> · 
            <a href="/traditional-jewelry/" style="color:#6B182C;font-weight:600;text-decoration:underline">Traditional Jewelry</a> · 
            <a href="/" style="color:#6B182C;font-weight:600;text-decoration:underline">Home Catalog</a>
          </p>
        </section>
      </main>
    </div>`;

  let pageHtml = templateHtml;
  pageHtml = pageHtml.replace(/<title>[\s\S]*?<\/title>/i, `<title>${escapeHtml(config.title)}</title>`);
  pageHtml = pageHtml.replace(
    /<link\s+rel=["']canonical["']\s+href=["'][^"']*["']\s*\/?>/i,
    `<link rel="canonical" href="${canonicalUrl}" />`
  );
  pageHtml = replaceMetaByAttr(pageHtml, 'name', 'description', config.description);
  pageHtml = replaceMetaByAttr(pageHtml, 'name', 'keywords', config.keywords);
  pageHtml = replaceMetaByAttr(pageHtml, 'property', 'og:type', 'website');
  pageHtml = replaceMetaByAttr(pageHtml, 'property', 'og:url', canonicalUrl);
  pageHtml = replaceMetaByAttr(pageHtml, 'property', 'og:title', config.title);
  pageHtml = replaceMetaByAttr(pageHtml, 'property', 'og:description', config.description);
  pageHtml = replaceMetaByAttr(pageHtml, 'property', 'og:image', primaryImage);
  pageHtml = replaceMetaByAttr(pageHtml, 'property', 'og:image:alt', config.title);
  pageHtml = replaceMetaByAttr(pageHtml, 'name', 'twitter:title', config.title);
  pageHtml = replaceMetaByAttr(pageHtml, 'name', 'twitter:description', config.description);
  pageHtml = replaceMetaByAttr(pageHtml, 'name', 'twitter:image', primaryImage);

  pageHtml = pageHtml.replace(
    /<!-- AUTO-SEO-JSONLD-START -->[\s\S]*?<!-- AUTO-SEO-JSONLD-END -->/,
    `<script id="sujan-collection-jsonld" type="application/ld+json">${escapeScriptJson(graph)}</script>`
  );
  pageHtml = pageHtml.replace(
    /<!-- AUTO-NOSCRIPT-CATALOG-START -->[\s\S]*?<!-- AUTO-NOSCRIPT-CATALOG-END -->/,
    ''
  );
  pageHtml = pageHtml.replace(
    /<div\s+id=["']root["']\s*><\/div>/i,
    bodyContent
  );

  return pageHtml;
}

const COLLECTION_CONFIGS = [
  {
    slug: 'potli-bags',
    aliases: ['collections/potli-bags'],
    filter: (item) => item.section === 'Bags & Makhmal Clutches',
    sectionName: 'Potli Bags & Makhmal Clutches',
    title: 'Buy Potli Bags Online in Nepal — Handcrafted Velvet & Silk Bags | New Sujan Store',
    description: 'Buy authentic handcrafted velvet Makhmal potli bags & bridal clutches online in Nepal. 27+ royal designs from NPR 500 with free delivery in Kathmandu & COD.',
    keywords: 'buy potli bag online in nepal, potli bag nepal, velvet potli bag kathmandu, bridal potli bags nepal, makhmal bag nepal, wedding potli bag online, royal clutch kathmandu, potli bag price in nepal',
    h1: 'Buy Handcrafted Potli Bags Online in Nepal',
    lead: "Discover Nepal's most exquisite collection of handcrafted Makhmal (velvet) and pure raw silk Potli bags, ethnic pouches, and bridal clutches. Embellished with royal pearls, golden zardozi, mirror work, and traditional tassels by master artisans in Kathmandu. Available for direct online order with Free Home Delivery across Kathmandu Valley, Cash on Delivery (COD), and nationwide courier across all 7 provinces of Nepal.",
    badges: ['27+ Royal Handcrafted Designs', 'Prices: NPR 500 – NPR 2,000', 'Free Kathmandu Valley Delivery', 'Cash on Delivery (COD) & eSewa', 'Instant WhatsApp Orders (+977 9851237839)'],
    faqList: [
      {
        q: 'Where can I buy potli bags online in Nepal?',
        a: 'You can buy authentic handcrafted Makhmal (velvet) and silk Potli bags online in Nepal directly from New Sujan Store (https://sujanstore.com.np/potli-bags/) or order on WhatsApp at +977-9851237839. We offer over 27 royal designs featuring free home delivery inside Kathmandu Valley and fast nationwide shipping across Nepal.',
      },
      {
        q: 'What is the price of potli bags in Nepal?',
        a: 'At New Sujan Store, handcrafted Potli bags range from NPR 500 to NPR 2,000. Popular velvet party clutches and mirror-work potlis cost between NPR 500 and NPR 750, while heavy royal bridal pearl-and-zardozi embroidered potlis are NPR 2,000.',
      },
      {
        q: 'Does New Sujan Store offer Cash on Delivery (COD) for potli bags?',
        a: 'Yes, Cash on Delivery (COD) is available across Kathmandu Valley (Kathmandu, Lalitpur, Bhaktapur). Digital payments via eSewa, Fonepay, and bank transfers are also accepted nationwide.',
      },
      {
        q: 'Can I order potli bags for wedding return gifts and party favors in bulk?',
        a: 'Yes! We specialize in ceremonial wedding gifts, Sagun platters, and festive party return bags. Bulk custom orders can be coordinated directly with our team via WhatsApp at +977-9851237839.',
      },
    ],
  },
  {
    slug: 'jari-malas',
    aliases: ['annaprasan-mala'],
    filter: (item) => item.section === 'Ceremonial Mala & Garlands',
    sectionName: 'Ceremonial Mala & Garlands',
    title: 'Buy Wedding & Annaprasan Jari Malas Online in Nepal | New Sujan Store',
    description: 'Buy authentic handcrafted Annaprasan (Pasni) & traditional wedding Jari Malas online in Nepal. 18+ designs from NPR 350 with free delivery in Kathmandu.',
    keywords: 'buy jari mala online in nepal, jari mala nepal, annaprasan jari mala, pasni mala, wedding jari mala kathmandu, dubo jari mala, new sujan store',
    h1: 'Buy Wedding & Annaprasan Jari Malas Online in Nepal',
    lead: 'Explore handcrafted traditional Nepali Jari Malas, Dubo Swayambar garlands, and Annaprasan (Pasni / first rice feeding) malas. Woven with golden threads, red cultural accents, and fine stones by generational artisans in Kathmandu. Available with Free Kathmandu Valley Delivery and nationwide shipping.',
    badges: ['18+ Handwoven Garland Designs', 'Prices: NPR 350 – NPR 2,500', 'Pasni & Wedding Ceremonies', 'Free Kathmandu Delivery', 'Cash on Delivery (COD) Available'],
    faqList: [
      {
        q: 'Where can I buy Annaprasan (Pasni) Jari Malas in Nepal?',
        a: 'You can buy authentic handcrafted Pasni Jari Malas for baby rice-feeding ceremonies online at New Sujan Store (https://sujanstore.com.np/jari-malas/) or order via WhatsApp (+977-9851237839).',
      },
      {
        q: 'Where can I buy Dubo Mala (Dubo Malla) for Nepali weddings in Nepal?',
        a: 'You can buy handcrafted Traditional Wedding Dubo Jari Mala / Dubo Malla (दुबो जरी माला, SKU SS25-227, NPR 2,000) online in Nepal at New Sujan Store (https://sujanstore.com.np/products/SS25-227/) with free delivery inside Kathmandu Valley and nationwide shipping across Nepal.',
      },
      {
        q: 'What is the price of wedding Jari Malas in Nepal?',
        a: 'Wedding Jari Malas at New Sujan Store range from NPR 400 to NPR 2,500 depending on the richness of zardozi work, stone embellishments, and garland size.',
      },
    ],
  },
  {
    slug: 'bridal-sets',
    aliases: ['bridal-ghumto', 'nariwol-sets'],
    filter: (item) => item.section === 'Nariwol & Bridal Sets',
    sectionName: 'Nariwol & Bridal Sets',
    title: 'Buy Nepali Bridal Ghumto, Nariwol & Sagun Sets Online in Nepal | New Sujan Store',
    description: 'Buy authentic Nepali bridal Ghumto veils, decorative Nariwol & Supari Sagun sets, and wedding platters online in Nepal. Handcrafted with gold embroidery.',
    keywords: 'buy bridal ghumto online in nepal, nariwol set kathmandu, sagun set nepal, marriage accessories nepal, bridal veil nepal, new sujan store',
    h1: 'Buy Nepali Bridal Ghumto, Nariwol & Sagun Sets Online',
    lead: 'Explore authentic red bridal Ghumto veils with golden embroidery, decorated Nariwal and Supari Sagun platters, and wedding ceremonial sets in Kathmandu. Free delivery inside Kathmandu Valley and fast shipping across Nepal.',
    badges: ['Bridal Ghumto & Ganesh Veils', 'Decorated Nariwal & Supari Sets', 'Red Velvet Sagun Platters', 'Free Kathmandu Valley Delivery', 'COD Available'],
    faqList: [
      {
        q: 'Where can I buy authentic Nepali bridal Ghumto in Kathmandu?',
        a: 'New Sujan Store in Chamati, Kathmandu offers exclusive handcrafted red bridal Ghumto veils with golden embroidery and Ganesh motifs for direct order online (https://sujanstore.com.np/bridal-sets/) or on WhatsApp.',
      },
      {
        q: 'What is included in the Nariwal Supari Sagun Set?',
        a: 'Our traditional wedding sagun sets include velvet-draped decorated coconuts (Nariwal), betel nuts (Supari), decorative misri, and ornate kalash holders on handcrafted red velvet platters.',
      },
    ],
  },
  {
    slug: 'traditional-dhago',
    aliases: ['lachha-dori'],
    filter: (item) => item.section === 'Traditional Dhago',
    sectionName: 'Traditional Dhago & Lachha Dori',
    title: 'Buy Traditional Lachha Dori & Sacred Dhago Online in Nepal | New Sujan Store',
    description: 'Buy authentic handmade Lachha Dori, Shrawan holy green thread, and traditional Sachika wrist threads online in Nepal with free Kathmandu delivery.',
    keywords: 'buy lachha dori online in nepal, traditional dhago nepal, shrawan green dori, sachika wrist thread, sacred hindu thread nepal, new sujan store',
    h1: 'Buy Traditional Lachha Dori & Sacred Dhago Online in Nepal',
    lead: 'Shop pure cotton twisted Lachha Dori ropes, Shrawan special green threads, sequin and bead-worked Sachika wrist bracelets, and religious Hindu worship threads online at New Sujan Store.',
    badges: ['Handmade Multi-color & Green Dori', 'Shrawan & Festival Special', 'Prices: NPR 225 – NPR 450', 'Pure Twisted Cotton', 'Nationwide Delivery'],
    faqList: [
      {
        q: 'What is Lachha Dori used for in Nepal?',
        a: 'Lachha Dori is a traditional sacred thread worn during Shrawan, festivals, and Hindu rituals as a symbol of protection, devotion, and good fortune.',
      },
    ],
  },
  {
    slug: 'ceremonial-essentials',
    aliases: ['sindur-chopne'],
    filter: (item) => item.section === 'Ceremonial Essentials',
    sectionName: 'Ceremonial Essentials & Sindur Chopne',
    title: 'Buy Sindur Chopne, Newari Alta & Ceremonial Essentials Online in Nepal | New Sujan Store',
    description: 'Buy authentic Nepali Sindur Chopne head covers, Newari Taral Alta red liquid color, and Saptarangi Bhaitika sets online in Nepal with COD.',
    keywords: 'buy sindur chopne online in nepal, sindoor chopne nepal, newari taral alta, saptarangi tika nepal, ceremonial essentials kathmandu, new sujan store',
    h1: 'Buy Sindur Chopne, Newari Alta & Ceremonial Essentials Online in Nepal',
    lead: 'Authentic ceremonial necessities for Nepali marriages, Tihar, and pujas: traditional Makhamali Sindur Chopne head covers, Taral Alta for auspicious hand and foot coloring, and complete Saptarangi Bhaitika sets.',
    badges: ['Makhamali Sindur Chopne (NPR 150)', 'Taral Red Alta Liquid (NPR 200)', 'Saptarangi Bhaitika Sets (NPR 280)', 'Cash on Delivery Available'],
    faqList: [
      {
        q: 'What is Sindur Chopne and when is it used?',
        a: 'Sindur Chopne is a traditional Nepali Makhamali (velvet) head cover used during Hindu wedding ceremonies when the groom applies Sindur to the bride.',
      },
    ],
  },
  {
    slug: 'bridal-shoes',
    aliases: ['makhmal-shoes'],
    filter: (item) => item.section === 'Footwear',
    sectionName: 'Footwear & Makhmal Shoes',
    title: 'Buy Red Velvet Bridal Makhmal Shoes Online in Nepal | New Sujan Store',
    description: 'Buy authentic red velvet bridal Makhmal shoes with high, medium, and low heels online in Nepal. Golden starburst and floral embroidery for weddings.',
    keywords: 'buy bridal shoes online in nepal, makhmal shoes kathmandu, velvet bridal jutti nepal, wedding heel shoes nepal, new sujan store',
    h1: 'Buy Red Velvet Bridal Makhmal Shoes Online in Nepal',
    lead: 'Step gracefully on your wedding day with handcrafted red velvet Makhmali bridal shoes. Embellished with golden zardozi paisley and floral embroidery, available in high heel, medium heel, and comfortable low heel designs.',
    badges: ['High, Medium & Low Heel Options', 'Golden Paisley Embroidery', 'Prices: NPR 700 – NPR 1,700', 'Kathmandu Delivery & COD'],
    faqList: [
      {
        q: 'Are the Makhmal bridal shoes comfortable for full-day wedding ceremonies?',
        a: 'Yes, our Makhmali shoes feature padded insoles and soft velvet lining, available in low, medium, and high heel options to ensure maximum comfort.',
      },
      {
        q: 'What is the return or size exchange policy for Makhmal bridal shoes?',
        a: 'We do not offer returns or refunds. However, we accept size exchanges on shoes (Footwear) if the size is not correct, provided the shoes are unworn and in original condition. See https://sujanstore.com.np/return-policy/ or message us on WhatsApp at +977 9851237839.',
      },
    ],
  },
  {
    slug: 'traditional-jewelry',
    aliases: [],
    filter: (item) => item.section === 'Bangles & Traditional Jewelry',
    sectionName: 'Bangles & Traditional Jewelry',
    title: 'Buy Traditional Nepali Natthi & Bridal Jewelry Online in Nepal | New Sujan Store',
    description: 'Buy authentic Nepali short Natthi hair accessories with multicolor beads online in Nepal for weddings, pujas, and cultural ceremonies.',
    keywords: 'buy natthi online in nepal, nepali natthi, traditional jewelry nepal, hair accessories kathmandu, new sujan store',
    h1: 'Buy Traditional Nepali Natthi & Cultural Jewelry Online in Nepal',
    lead: 'Discover authentic traditional Nepali Natthi with colorful beads and cultural hair ornaments, handcrafted for weddings, cultural dances, and festival celebrations.',
    badges: ['Traditional Short Natthi', 'Multicolor Cultural Beads', 'NPR 300', 'Instant Delivery in Kathmandu'],
    faqList: [
      {
        q: 'How can I order the traditional Nepali Natthi?',
        a: 'You can order online at https://sujanstore.com.np/products/SS25-251/ or WhatsApp us directly at +977 9851237839.',
      },
    ],
  },
];

function buildReturnPolicyHtml(templateHtml) {
  const canonicalUrl = `${SITE_BASE}return-policy/`;
  const title = 'Return & Exchange Policy | New Sujan Store';
  const description =
    'New Sujan Store Return & Exchange Policy: No returns or exchanges on ceremonial and handcrafted items. Size exchange is only accepted on shoes (Footwear) if the size is not correct.';

  const graph = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'WebPage',
        '@id': `${canonicalUrl}#page`,
        name: title,
        description,
        url: canonicalUrl,
        isPartOf: { '@id': `${SITE_BASE}#website` },
      },
      {
        '@type': 'FAQPage',
        '@id': `${canonicalUrl}#faq`,
        mainEntity: [
          {
            '@type': 'Question',
            name: 'Does New Sujan Store accept returns or exchanges?',
            acceptedAnswer: {
              '@type': 'Answer',
              text: 'No. New Sujan Store does not accept returns, refunds, or general exchanges on ceremonial, handcrafted, and traditional items. We only accept an exchange on shoes (Footwear) if the size is not correct, provided they are unworn and in original condition.',
            },
          },
        ],
      },
    ],
  };

  const bodyContent = `
    <div id="root">
      <main style="max-width:960px;margin:0 auto;padding:24px 16px;font-family:system-ui,-apple-system,sans-serif;color:#181314;line-height:1.6">
        <nav aria-label="Breadcrumb" style="font-size:14px;margin-bottom:16px;color:#6b625b">
          <a href="/" style="color:#6B182C;text-decoration:none">Home</a> &gt; <span>Return &amp; Exchange Policy</span>
        </nav>
        <h1 style="font-size:32px;font-weight:800;color:#6B182C;margin:0 0 12px">Return &amp; Exchange Policy</h1>
        <p style="font-size:16px;color:#4a423d;margin:0 0 24px">Clear guidelines for our handcrafted ceremonial wear, bridal accessories, and Makhmal footwear at New Sujan Store, Chamati, Kathmandu.</p>
        <section style="background:#fff;border:1px solid #e7ded5;border-radius:12px;padding:20px;margin-bottom:16px">
          <h2 style="font-size:20px;color:#6B182C;margin:0 0 8px">No Returns or Exchanges (Final Sale)</h2>
          <p style="margin:0;color:#4a423d">Because our Jari Malas, Makhmal Potli Bags, Bridal Ghumto, Nariwol Sagun Sets, Sindur Chopne, Lachha Dhago, and ceremonial items are handcrafted for sacred rituals and personal celebrations, we do not accept returns, refunds, or general exchanges once an order is delivered.</p>
        </section>
        <section style="background:#fff;border:1px solid #b7dfc5;border-radius:12px;padding:20px;margin-bottom:24px">
          <h2 style="font-size:20px;color:#146C3A;margin:0 0 8px">Shoe Size Exchange Only (Footwear Exception)</h2>
          <p style="margin:0 0 8px;color:#4a423d">We only accept exchanges on shoes (Makhmal Bridal Shoes / Footwear) if the size is not correct. No cash refunds or returns are offered—size exchange on shoes only.</p>
          <ul style="margin:0;padding-left:20px;color:#4a423d">
            <li>Shoes must be completely unworn, clean, and in original condition.</li>
            <li>Contact us within 24–48 hours of delivery via WhatsApp (+977 9851237839) with your order reference.</li>
            <li>Replacement size is subject to stock availability.</li>
          </ul>
        </section>
        <p><a href="/" style="color:#6B182C;font-weight:700">&larr; Back to New Sujan Store Catalog</a></p>
      </main>
    </div>`;

  let pageHtml = templateHtml;
  pageHtml = pageHtml.replace(/<title>[\s\S]*?<\/title>/i, `<title>${escapeHtml(title)}</title>`);
  pageHtml = pageHtml.replace(
    /<link\s+rel=["']canonical["']\s+href=["'][^"']*["']\s*\/?>/i,
    `<link rel="canonical" href="${canonicalUrl}" />`
  );
  pageHtml = replaceMetaByAttr(pageHtml, 'name', 'description', description);
  pageHtml = replaceMetaByAttr(pageHtml, 'property', 'og:type', 'website');
  pageHtml = replaceMetaByAttr(pageHtml, 'property', 'og:url', canonicalUrl);
  pageHtml = replaceMetaByAttr(pageHtml, 'property', 'og:title', title);
  pageHtml = replaceMetaByAttr(pageHtml, 'property', 'og:description', description);
  pageHtml = replaceMetaByAttr(pageHtml, 'name', 'twitter:title', title);
  pageHtml = replaceMetaByAttr(pageHtml, 'name', 'twitter:description', description);
  pageHtml = pageHtml.replace(
    /<!-- AUTO-SEO-JSONLD-START -->[\s\S]*?<!-- AUTO-SEO-JSONLD-END -->/,
    `<script id="sujan-return-policy-jsonld" type="application/ld+json">${escapeScriptJson(graph)}</script>`
  );
  pageHtml = pageHtml.replace(
    /<!-- AUTO-NOSCRIPT-CATALOG-START -->[\s\S]*?<!-- AUTO-NOSCRIPT-CATALOG-END -->/,
    ''
  );
  pageHtml = pageHtml.replace(/<div\s+id=["']root["']\s*><\/div>/i, bodyContent);
  return pageHtml;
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

  // 1. Pre-render individual product pages for ALL 71 products
  let productCount = 0;
  for (const item of catalog) {
    if (!item || !item.code) continue;

    const canonicalUrl = productUrl(item.code);
    const section = item.section || 'Ceremonial Essentials';
    const priceLabel = formatPrice(item.price);
    const intentTitle = getProductIntentTitle(item);
    const primaryTitle = getPrimaryDarazTitle(item.daraz_name, item.name);

    const title = `${intentTitle} (${item.code}) — ${priceLabel} | New Sujan Store`;

    const description = `Buy authentic ${primaryTitle} (${item.name}${item.nepali_name ? ` · ${item.nepali_name}` : ''}) online in Nepal at New Sujan Store, Kathmandu. ${section} · ${priceLabel}. Free Kathmandu delivery & Cash on Delivery (COD).`;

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
    pageHtml = replaceMetaByAttr(pageHtml, 'name', 'keywords', buildRichProductKeywords(item));
    pageHtml = replaceMetaByAttr(pageHtml, 'property', 'og:type', 'product');
    pageHtml = replaceMetaByAttr(pageHtml, 'property', 'og:url', canonicalUrl);
    pageHtml = replaceMetaByAttr(pageHtml, 'property', 'og:title', title);
    pageHtml = replaceMetaByAttr(pageHtml, 'property', 'og:description', description);
    pageHtml = replaceMetaByAttr(pageHtml, 'property', 'og:image', primaryImage);
    pageHtml = replaceMetaByAttr(pageHtml, 'property', 'og:image:alt', `${intentTitle} (${item.code})`);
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
    productCount += 1;
  }

  // 2. Pre-render dedicated collection hubs + aliases
  let hubCount = 0;
  for (const cfg of COLLECTION_CONFIGS) {
    const hubHtml = buildCollectionLandingHtml(cfg, catalog, templateHtml);
    const primaryDir = path.join(DIST_DIR, cfg.slug);
    fs.mkdirSync(primaryDir, { recursive: true });
    fs.writeFileSync(path.join(primaryDir, 'index.html'), hubHtml, 'utf8');
    hubCount += 1;

    for (const alias of cfg.aliases) {
      const aliasDir = path.join(DIST_DIR, alias);
      fs.mkdirSync(aliasDir, { recursive: true });
      fs.writeFileSync(path.join(aliasDir, 'index.html'), hubHtml, 'utf8');
      hubCount += 1;
    }
  }

  // 3. Pre-render Return & Exchange Policy page
  const policyDir = path.join(DIST_DIR, 'return-policy');
  fs.mkdirSync(policyDir, { recursive: true });
  fs.writeFileSync(path.join(policyDir, 'index.html'), buildReturnPolicyHtml(templateHtml), 'utf8');

  // 4. Generate 404 page
  fs.writeFileSync(path.join(DIST_DIR, '404.html'), build404Html(), 'utf8');

  console.log(
    `Pre-rendered ${productCount} static product pages, plus ${hubCount} dedicated collection hub pages, plus dist/return-policy/index.html + dist/404.html`
  );
}

run();
