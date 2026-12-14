/**
 * Revision History:
 * - Build 5 (2026-12-14): Added /return-policy/ to sitemap.xml, llms.txt, llms-full.txt,
 *   FAQ_ENTRIES, <noscript> nav, and MerchantReturnPolicy on ItemList Product offers.
 * - Build 4 (2026-12-10): Expanded comprehensive English, Romanized Nepali, Devanagari, and Nepal
 *   city keywords in ItemList Product.keywords and added Dubo Mala (Dubo Malla) FAQ entry.
 * Full-Catalog Search Engine Optimization (SEO) & LLM Index Synchronizer:
 * - Generates high-priority sitemap.xml with apex domain, 7 dedicated collection hubs, and all 71 static product URLs
 * - Builds comprehensive llms.txt & llms-full.txt catalogs targeting transactional "Buy ... Online in Nepal" queries
 * - Builds static ItemList with intent-rich Product schemas and extensive FAQPage JSON-LD schemas
 * - Builds semantic noscript catalog with direct crawlable links for search engines without JavaScript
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
    q: 'Where can I buy Potli bags online in Nepal?',
    a: 'You can buy authentic handcrafted Makhmal (velvet) and silk Potli bags online in Nepal directly from New Sujan Store (https://sujanstore.com.np/potli-bags/) or on WhatsApp at +977-9851237839. We offer over 27 royal designs with pearl work, mirror embroidery, and golden zardozi, featuring Free Delivery inside Kathmandu Valley and fast nationwide shipping across Nepal.',
  },
  {
    q: 'Where can I buy Dubo Mala (Dubo Malla) for Nepali weddings and Swayambar in Nepal?',
    a: 'You can buy handcrafted Traditional Wedding Dubo Jari Mala / Dubo Malla (दुबो जरी माला, SKU SS25-227, NPR 2,000) online in Nepal at New Sujan Store (https://sujanstore.com.np/products/SS25-227/) or on WhatsApp at +977-9851237839, with free delivery inside Kathmandu Valley and nationwide delivery across Nepal.',
  },
  {
    q: 'Where can I buy Annaprasan (Pasni) and Wedding Jari Malas online in Nepal?',
    a: 'New Sujan Store (https://sujanstore.com.np/jari-malas/) offers 18+ handcrafted Annaprasan (Pasni / first rice feeding) and traditional marriage Jari Malas, Dubo garlands, and festive Malas made with premium zari thread and stone embellishments from NPR 350.',
  },
  {
    q: 'Where can I buy Nepali bridal Ghumto and Nariwol Sagun sets online in Nepal?',
    a: 'You can buy authentic red embroidered bridal Ghumto veils, decorated Nariwal Supari Sagun platters, and Shubh Vivah trays online at New Sujan Store (https://sujanstore.com.np/bridal-sets/) with free Kathmandu Valley delivery.',
  },
  {
    q: 'Where can I buy Sindur Chopne and Newari Taral Alta online in Nepal?',
    a: 'New Sujan Store (https://sujanstore.com.np/ceremonial-essentials/) offers traditional Makhmali Sindur Chopne head covers for brides, authentic Newari Taral Alta (Ala) red liquid color for hands and feet, and Saptarangi Tika sets with Cash on Delivery across Nepal.',
  },
  {
    q: 'Where can I buy traditional Lachha Dori and sacred thread in Nepal?',
    a: 'Authentic handmade twisted cotton Lachha Dori, Shrawan holy green thread, and traditional Sachika wrist threads are available online at New Sujan Store (https://sujanstore.com.np/traditional-dhago/) starting from NPR 225.',
  },
  {
    q: 'Where can I buy red velvet bridal shoes (Makhmal heel jutti) in Nepal?',
    a: 'New Sujan Store (https://sujanstore.com.np/bridal-shoes/) offers handcrafted red velvet Makhmal bridal shoes with high, medium, and low heels featuring golden starburst and floral embroidery from NPR 700 to NPR 1,700.',
  },
  {
    q: 'Where is New Sujan Store located in Nepal?',
    a: 'New Sujan Store is located in Chamati, Kathmandu, Bagmati Province, Nepal. Customers can order online via sujanstore.com.np or directly on WhatsApp at +977-9851237839.',
  },
  {
    q: 'Does New Sujan Store offer delivery in Kathmandu Valley and outside Kathmandu?',
    a: 'Yes. New Sujan Store provides free home delivery inside Kathmandu Valley (Kathmandu, Lalitpur, and Bhaktapur) and fast courier delivery across all 7 provinces of Nepal.',
  },
  {
    q: 'What payment methods are accepted at New Sujan Store?',
    a: 'New Sujan Store accepts Cash on Delivery (COD), eSewa, Fonepay QR, and direct bank transfers.',
  },
  {
    q: 'How do I place an order at New Sujan Store?',
    a: 'Add items to your bag on https://sujanstore.com.np/, enter your delivery address, and submit your order directly on WhatsApp (+977-9851237839). You can also shop via our official Daraz Nepal store.',
  },
  {
    q: 'What is New Sujan Store’s return and exchange policy?',
    a: 'New Sujan Store does not offer returns, refunds, or exchanges on ceremonial, handcrafted, and traditional items. We only accept an exchange on shoes (Footwear) if the size is not correct, provided the shoes are unworn and in original condition. See https://sujanstore.com.np/return-policy/ or contact us on WhatsApp at +977-9851237839.',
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

  // 1. Generate clean HTTPS sitemap.xml with high-priority dedicated collection landing hubs
  const collectionHubs = [
    { loc: `${SITE_BASE}potli-bags/`, changefreq: 'daily', priority: '0.9' },
    { loc: `${SITE_BASE}jari-malas/`, changefreq: 'daily', priority: '0.9' },
    { loc: `${SITE_BASE}annaprasan-mala/`, changefreq: 'daily', priority: '0.9' },
    { loc: `${SITE_BASE}bridal-sets/`, changefreq: 'daily', priority: '0.9' },
    { loc: `${SITE_BASE}bridal-ghumto/`, changefreq: 'daily', priority: '0.9' },
    { loc: `${SITE_BASE}nariwol-sets/`, changefreq: 'daily', priority: '0.9' },
    { loc: `${SITE_BASE}traditional-dhago/`, changefreq: 'daily', priority: '0.9' },
    { loc: `${SITE_BASE}ceremonial-essentials/`, changefreq: 'daily', priority: '0.9' },
    { loc: `${SITE_BASE}sindur-chopne/`, changefreq: 'daily', priority: '0.9' },
    { loc: `${SITE_BASE}bridal-shoes/`, changefreq: 'daily', priority: '0.9' },
    { loc: `${SITE_BASE}traditional-jewelry/`, changefreq: 'daily', priority: '0.9' },
  ];

  const sitemapUrls = [
    { loc: SITE_BASE, changefreq: 'weekly', priority: '1.0' },
    { loc: `${SITE_BASE}return-policy/`, changefreq: 'monthly', priority: '0.7' },
    ...collectionHubs,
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
    '- Buy Potli Bags Online in Nepal: https://sujanstore.com.np/potli-bags/',
    '- Buy Wedding & Annaprasan Jari Malas Online in Nepal: https://sujanstore.com.np/jari-malas/',
    '- Buy Bridal Ghumto & Nariwol Sets: https://sujanstore.com.np/bridal-sets/',
    '- Buy Traditional Lachha Dori & Dhago: https://sujanstore.com.np/traditional-dhago/',
    '- Buy Sindur Chopne & Ceremonial Essentials: https://sujanstore.com.np/ceremonial-essentials/',
    '- Buy Red Velvet Bridal Shoes: https://sujanstore.com.np/bridal-shoes/',
    '- Buy Traditional Jewelry & Natthi: https://sujanstore.com.np/traditional-jewelry/',
    '- Full Product Catalog (Markdown for LLMs): https://sujanstore.com.np/llms-full.txt',
    '- Sitemap: https://sujanstore.com.np/sitemap.xml',
    '- Address: Chamati, Kathmandu, Bagmati, Nepal',
    '- WhatsApp & Phone: +977-9851237839 (https://wa.me/9779851237839)',
    '- Email: Sujan.store.np@gmail.com',
    '- Delivery: Free Delivery in Kathmandu Valley; Nationwide Shipping across Nepal',
    '- Return & Exchange Policy: No returns or exchanges on items; size exchange is only accepted on shoes (Footwear) if the size is not correct (https://sujanstore.com.np/return-policy/)',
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
      const intentTitle = getProductIntentTitle(item);
      const nep = item.nepali_name ? ` (${item.nepali_name})` : '';
      llmsSummaryLines.push(
        `- [${intentTitle} — ${item.name}${nep} (${formatPrice(item.price)})](${url}) · SKU: ${item.code}`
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
    'Return & Exchange Policy: No returns or exchanges; shoe size exchange only on Footwear (https://sujanstore.com.np/return-policy/)',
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
      const intentTitle = getProductIntentTitle(item);
      const img = toAbsoluteUrl((item.images || [])[0]);
      llmsFullLines.push(
        `- **${intentTitle}**${item.nepali_name ? ` (${item.nepali_name})` : ''}`,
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
          const intentTitle = getProductIntentTitle(item);
          const primaryTitle = getPrimaryDarazTitle(item.daraz_name, item.name);
          const alternateNames = Array.from(
            new Set(
              [intentTitle, item.daraz_name, primaryTitle, item.name, item.nepali_name]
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
              name: `${intentTitle} (${item.name})`,
              alternateName: alternateNames.length > 0 ? alternateNames : undefined,
              keywords: buildRichProductKeywords(item),
              sku: item.code,
              category: item.section,
              description: `Buy authentic ${primaryTitle} (${item.name}${item.nepali_name ? ` · ${item.nepali_name}` : ''}) online in Nepal at New Sujan Store, Kathmandu. ${item.section} · ${formatPrice(item.price)}. Free Kathmandu delivery & Cash on Delivery.`,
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
                hasMerchantReturnPolicy:
                  item.section === 'Footwear'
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
        const intentTitle = getProductIntentTitle(item);
        const nep = item.nepali_name ? ` (${escapeHtml(item.nepali_name)})` : '';
        const desc = item.daraz_name ? ` — ${escapeHtml(item.daraz_name)}` : '';
        const label = `${escapeHtml(intentTitle)} — ${escapeHtml(item.name)}${nep}`;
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
    '        <h1>New Sujan Store — Buy Ceremonial Wear, Jari Malas &amp; Potli Bags Online in Nepal</h1>',
    '        <p>Buy authentic handcrafted Potli bags, Makhmal velvet clutches, Annaprasan &amp; wedding Jari Malas, bridal Ghumto, Nariwol sets, Sindur Chopne, Dhago, and festive essentials online in Nepal. Located in Chamati, Kathmandu. Free delivery in Kathmandu Valley &amp; nationwide shipping across Nepal. Order on WhatsApp: <a href="https://wa.me/9779851237839">+977 9851237839</a> or email <a href="mailto:Sujan.store.np@gmail.com">Sujan.store.np@gmail.com</a>.</p>',
    '        <nav style="margin:16px 0;padding:14px;background:#fbf6ed;border:1px solid #d4af37;border-radius:8px;line-height:1.8">',
    '          <strong>Browse Dedicated Collections Online in Nepal:</strong><br />',
    '          <a href="https://sujanstore.com.np/potli-bags/" style="color:#6B182C;font-weight:700">Buy Potli Bags Online in Nepal (27+ Designs)</a> · ',
    '          <a href="https://sujanstore.com.np/jari-malas/" style="color:#6B182C;font-weight:700">Wedding &amp; Annaprasan Jari Malas (18 Designs)</a> · ',
    '          <a href="https://sujanstore.com.np/bridal-sets/" style="color:#6B182C;font-weight:700">Bridal Ghumto &amp; Nariwol Sagun Sets</a> · ',
    '          <a href="https://sujanstore.com.np/traditional-dhago/" style="color:#6B182C;font-weight:700">Traditional Lachha Dori &amp; Dhago</a> · ',
    '          <a href="https://sujanstore.com.np/ceremonial-essentials/" style="color:#6B182C;font-weight:700">Sindur Chopne &amp; Newari Alta</a> · ',
    '          <a href="https://sujanstore.com.np/bridal-shoes/" style="color:#6B182C;font-weight:700">Red Velvet Bridal Makhmal Shoes</a> · ',
    '          <a href="https://sujanstore.com.np/traditional-jewelry/" style="color:#6B182C;font-weight:700">Traditional Natthi Jewelry</a> · ',
    '          <a href="https://sujanstore.com.np/return-policy/" style="color:#6B182C;font-weight:700">Return &amp; Exchange Policy</a>',
    '        </nav>',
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
