/**
 * Revision History:
 * - Build 2 (2026-12-14): Added /return-policy/ routing helpers, SEO metadata, and Schema.org
 *   MerchantReturnPolicy (no returns/exchanges; shoe size exchange only on Footwear).
 */
import { STORE_CONFIG } from '../config/store';
import type { Product } from '../types';
import { formatPrice, getPrimaryDarazTitle, toAbsoluteImageUrl } from './catalog';

const PRODUCT_JSONLD_ID = 'sujan-product-jsonld';

const DEFAULT_TITLE = 'New Sujan Store — Buy Ceremonial Wear, Jari Malas & Potli Bags Online in Nepal';
const DEFAULT_DESCRIPTION =
  'Buy authentic handcrafted Potli Bags, velvet Makhmal clutches, bridal Ghumto, Annaprasan & wedding Jari Malas online in Nepal at New Sujan Store, Kathmandu. Free delivery inside Kathmandu Valley & nationwide shipping.';
const DEFAULT_IMAGE = `${STORE_CONFIG.SITE_BASE_URL}preview.png`;
const DEFAULT_KEYWORDS =
  'buy potli bag online in nepal, potli bag nepal, potli bags kathmandu, velvet potli bags kathmandu, wedding potli bag, bridal potli bags nepal, potli bag price in nepal, makhmal bag nepal, makhmali bag, makhmal potli bag, velvet clutch bag nepal, bridal clutch nepal, silk potli bag, pearl potli bag, mirror work potli bag, zardozi potli bag, ethnic handbag for women nepal, party bag kathmandu, wedding return gift bags nepal, jari mala nepal, jari malla nepal, buy jari mala online in nepal, buy dubo mala in nepal, buy dubo malla in nepal, dubo mala nepal, dubo malla nepal, dubo jari mala, dubo jari malla, swayambar mala nepal, swayambar dubo mala, wedding garland nepal, bridal mala kathmandu, groom mala nepal, varamala nepal, annaprasan jari mala, annaprasan jari malla, annaprashan mala nepal, pasni mala nepal, pasni jari mala, pasni jari malla, baby rice feeding ceremony mala, bratabandha mala nepal, gunyo cholo accessories, bridal ghumto nepal, buy bridal ghumto online in nepal, red bridal veil nepal, marriage ghumto kathmandu, ganesh ghumto, dulahi ghumto, bridal dupatta nepal, nariwol set nepal, nariwal set nepal, nariwal supari sagun set, decorative coconut wedding set, shubh vivah sagun tray, supari set for marriage nepal, engagement sagun platter kathmandu, sindur chopne nepal, sindoor chopne nepal, buy sindur chopne online in nepal, makhmali sindur chopne, sindur dan accessories, taral alta nepal, newari alta nepal, ala red liquid color for hands and feet, bridal alta kathmandu, saptarangi tika set nepal, 11 rangi bhaitika set, bhai tika puja सामग्री, tihar bhaitika essentials, lachha dori nepal, buy lachha dori online in nepal, traditional dhago nepal, lachha dhago, shrawan green dori, sachika wrist thread, newari sachika dhago, sacred hindu thread nepal, bridal shoes nepal, makhmal shoes nepal, makhmali bridal shoes, red velvet bridal heels kathmandu, wedding jutti nepal, dulahi jutta, traditional nepali natthi, naththi hair accessory nepal, nepali bridal jewelry, nepali ceremonial wear, nepali wedding items online, nepali marriage essentials kathmandu, newari wedding items kathmandu, hindu puja samagri nepal, pasni accessories kathmandu, wedding shopping kathmandu, chamati kathmandu boutique, free delivery kathmandu valley, lalitpur, bhaktapur, pokhara, chitwan, biratnagar, butwal, dharan, cash on delivery nepal, new sujan store, sujan store nepal, मखमली ब्याग, पोटली ब्याग, जरी माला, दुबोको माला, दुबो जरी माला, अन्नप्राशन जरी माला, पास्नी माला, दुलही घुम्टो, गणेश घुम्टो, नरिवल सुपारी सगुन सेट, सिन्दूर चोप्ने, तरल आला, सप्तरङ्गी टीका, लच्छा डोरी, धागो, मखमली जुत्ता, नत्थी';

export function buildRichProductKeywords(product: Product): string {
  const section = product.section || 'Ceremonial Essentials';
  const name = product.name || '';
  const daraz = product.darazName || '';
  const nepali = product.nepaliName || '';
  const primaryTitle = getPrimaryDarazTitle(daraz, name);
  const intentTitle = getProductIntentTitle(product);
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
    product.group || '',
    product.code || '',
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
      'potli bag price in nepal'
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
      'marriage mala nepal'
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
      'swayambar dubo mala'
    );
  }
  if (/annaprasan|annaprashan|pasni/i.test(text)) {
    terms.push(
      'annaprasan jari mala',
      'annaprasan jari malla',
      'annaprashan mala nepal',
      'pasni mala nepal',
      'pasni jari mala'
    );
  }
  if (/ghumto/i.test(text)) {
    terms.push('buy bridal ghumto online in nepal', 'bridal ghumto nepal', 'red wedding veil kathmandu', 'dulahi ghumto');
  }
  if (/nariwol|nariwal|sagun/i.test(text)) {
    terms.push('buy nariwol set online in nepal', 'nariwol set nepal', 'nariwal set kathmandu', 'nariwal supari sagun set');
  }
  if (section === 'Traditional Dhago' || /dhago|dori|sachika/i.test(text)) {
    terms.push('buy lachha dori online in nepal', 'lachha dori nepal', 'traditional dhago nepal', 'lachha dhago');
  }
  if (/sindur|sindoor/i.test(text)) {
    terms.push('buy sindur chopne online in nepal', 'sindur chopne nepal', 'sindoor chopne kathmandu', 'makhmali sindur chopne');
  }
  if (/alta|\bala\b/i.test(text)) {
    terms.push('buy taral alta online in nepal', 'newari alta nepal', 'ala liquid red color hands feet');
  }
  if (/tika/i.test(text)) {
    terms.push('buy saptarangi tika online in nepal', 'saptarangi bhaitika set', '11 rangi tika set nepal');
  }
  if (section === 'Footwear' || /shoes|jutti|heel/i.test(text)) {
    terms.push('buy bridal shoes online in nepal', 'makhmal shoes nepal', 'makhmali bridal heels', 'red velvet wedding shoes kathmandu');
  }
  if (section === 'Bangles & Traditional Jewelry' || /natthi|naththi/i.test(text)) {
    terms.push('buy nepali natthi online in nepal', 'traditional natthi nepal', 'naththi hair accessory kathmandu');
  }

  terms.push('nepali ceremonial wear', 'kathmandu', 'nepal', 'new sujan store');
  return Array.from(new Set(terms.map((t) => String(t || '').trim()).filter(Boolean))).join(', ');
}

export function getProductIntentTitle(product: {
  darazName?: string;
  name: string;
  section?: string;
}): string {
  const primaryTitle = getPrimaryDarazTitle(product.darazName || '', product.name);
  const section = product.section || '';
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
  else if (isBridal && /ghumto/i.test(product.name || primaryTitle) && !/ghumto/i.test(primaryTitle))
    qualifier = ' Bridal Ghumto';
  else if (
    isBridal &&
    /nariwol|nariwal/i.test(product.name || primaryTitle) &&
    !/nariwal|nariwol|sagun/i.test(primaryTitle)
  )
    qualifier = ' Sagun Set';
  else if (isDhago && !/dhago|dori|sachika/i.test(primaryTitle)) qualifier = ' Lachha Dori';
  else if (isShoes && !/shoes|jutti/i.test(primaryTitle)) qualifier = ' Bridal Velvet Shoes';
  else if (
    isCeremonial &&
    /sindur|sindoor/i.test(product.name || primaryTitle) &&
    !/sindur|sindoor/i.test(primaryTitle)
  )
    qualifier = ' Sindur Chopne';
  else if (
    isCeremonial &&
    /alta|ala/i.test(product.name || primaryTitle) &&
    !/alta|ala/i.test(primaryTitle)
  )
    qualifier = ' Newari Alta';
  else if (
    isCeremonial &&
    /tika/i.test(product.name || primaryTitle) &&
    !/tika/i.test(primaryTitle)
  )
    qualifier = ' Tika Set';
  else if (isJewelry && !/natthi|naththi/i.test(primaryTitle)) qualifier = ' Traditional Natthi';

  return `Buy ${primaryTitle}${qualifier} Online in Nepal`;
}

export function isReturnPolicyPath(): boolean {
  try {
    return window.location.pathname.toLowerCase().startsWith('/return-policy');
  } catch {
    return false;
  }
}

export function syncUrlToReturnPolicy(push = false): void {
  try {
    const url = new URL(window.location.href);
    url.searchParams.delete('product');
    url.searchParams.delete('item');
    url.pathname = '/return-policy/';
    const currentUrl = window.location.pathname + window.location.search + window.location.hash;
    const nextUrl = url.pathname + url.search + url.hash;
    if (currentUrl === nextUrl) return;
    if (push) {
      window.history.pushState({ view: 'return-policy' }, '', nextUrl);
    } else {
      window.history.replaceState({ view: 'return-policy' }, '', nextUrl);
    }
  } catch {
    // Ignore history API errors in restricted iframe environments
  }
}

export function readCollectionSlugFromUrl(): string | null {
  try {
    const path = window.location.pathname.toLowerCase();
    if (path.startsWith('/potli-bags') || path.startsWith('/collections/potli-bags')) {
      return 'potli-bags';
    }
    if (path.startsWith('/jari-malas') || path.startsWith('/annaprasan-mala')) {
      return 'jari-malas';
    }
    if (
      path.startsWith('/bridal-sets') ||
      path.startsWith('/bridal-ghumto') ||
      path.startsWith('/nariwol-sets')
    ) {
      return 'bridal-sets';
    }
    if (path.startsWith('/traditional-dhago') || path.startsWith('/lachha-dori')) {
      return 'traditional-dhago';
    }
    if (path.startsWith('/ceremonial-essentials') || path.startsWith('/sindur-chopne')) {
      return 'ceremonial-essentials';
    }
    if (path.startsWith('/bridal-shoes') || path.startsWith('/makhmal-shoes')) {
      return 'bridal-shoes';
    }
    if (path.startsWith('/traditional-jewelry')) {
      return 'traditional-jewelry';
    }
    return null;
  } catch {
    return null;
  }
}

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
export function syncUrlToProduct(
  code: string | null,
  push = false,
  fallbackCollection?: string | null
): void {
  try {
    const url = new URL(window.location.href);
    const hadLegacyQuery = url.searchParams.has('product') || url.searchParams.has('item');

    url.searchParams.delete('product');
    url.searchParams.delete('item');

    if (code) {
      url.pathname = `/products/${encodeURIComponent(code)}/`;
    } else if (fallbackCollection) {
      url.pathname = `/${fallbackCollection}/`;
    } else {
      const currentCollection = readCollectionSlugFromUrl();
      if (currentCollection) {
        url.pathname = `/${currentCollection}/`;
      } else if (isReturnPolicyPath()) {
        url.pathname = '/return-policy/';
      } else {
        url.pathname = '/';
      }
    }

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
  const intentTitle = getProductIntentTitle(product);
  const primaryTitle = getPrimaryDarazTitle(product.darazName, product.name);
  const alternateNames = Array.from(
    new Set(
      [intentTitle, product.darazName, primaryTitle, product.name, product.nepaliName]
        .map((s) => (s || '').trim())
        .filter(Boolean)
    )
  );
  const imageUrls =
    product.images.length > 0
      ? product.images.map(toAbsoluteImageUrl)
      : [DEFAULT_IMAGE];

  const description = `Buy authentic ${primaryTitle} (${product.name}${product.nepaliName ? ` · ${product.nepaliName}` : ''}) online in Nepal at New Sujan Store, Kathmandu. ${product.section} · ${formatPrice(product.price)}. Free delivery in Kathmandu Valley & Cash on Delivery.`;

  const keywords = buildRichProductKeywords(product);

  const payload: Record<string, unknown> = {
    '@context': 'https://schema.org',
    '@type': 'Product',
    name: `${intentTitle} (${product.name})`,
    alternateName: alternateNames.length > 0 ? alternateNames : undefined,
    keywords,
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
      hasMerchantReturnPolicy:
        product.section === 'Footwear'
          ? {
              '@type': 'MerchantReturnPolicy',
              applicableCountry: 'NP',
              returnPolicyCategory: 'https://schema.org/MerchantReturnFiniteReturnWindow',
              merchantReturnDays: 2,
              returnMethod: 'https://schema.org/ReturnInStore',
              itemCondition: 'https://schema.org/NewCondition',
              merchantReturnLink: `${STORE_CONFIG.SITE_BASE_URL}return-policy/`,
              description:
                'No returns or refunds. Exchange accepted on shoes only if the size is not correct.',
            }
          : {
              '@type': 'MerchantReturnPolicy',
              applicableCountry: 'NP',
              returnPolicyCategory: 'https://schema.org/MerchantReturnNotPermitted',
              merchantReturnLink: `${STORE_CONFIG.SITE_BASE_URL}return-policy/`,
            },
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
export function applyPageSeo(product?: Product, collectionSlug?: string | null): void {
  if (!product) {
    if (collectionSlug === 'return-policy' || (!collectionSlug && isReturnPolicyPath())) {
      const policyTitle = 'Return & Exchange Policy | New Sujan Store';
      const policyDesc =
        'New Sujan Store Return & Exchange Policy: No returns or exchanges on ceremonial and handcrafted items. Size exchange is only accepted on shoes (Footwear) if the size is not correct.';
      const policyUrl = `${STORE_CONFIG.SITE_BASE_URL}return-policy/`;
      document.title = policyTitle;
      upsertCanonical(policyUrl);
      upsertMeta('name', 'description', policyDesc);
      upsertMeta('property', 'og:type', 'website');
      upsertMeta('property', 'og:url', policyUrl);
      upsertMeta('property', 'og:title', policyTitle);
      upsertMeta('property', 'og:description', policyDesc);
      upsertMeta('property', 'og:image', DEFAULT_IMAGE);
      upsertMeta('name', 'twitter:title', policyTitle);
      upsertMeta('name', 'twitter:description', policyDesc);
      upsertMeta('name', 'twitter:image', DEFAULT_IMAGE);
      removeProductJsonLd();
      return;
    }

    const activeCollection = collectionSlug ?? readCollectionSlugFromUrl();
    if (activeCollection === 'potli-bags') {
      const potliTitle = 'Buy Potli Bags Online in Nepal — Handcrafted Velvet & Silk Collection | New Sujan Store';
      const potliDesc =
        'Buy authentic handcrafted velvet Makhmal potli bags & bridal clutches online in Nepal. 27+ royal designs from NPR 500 with free delivery in Kathmandu & COD.';
      const potliUrl = `${STORE_CONFIG.SITE_BASE_URL}potli-bags/`;
      document.title = potliTitle;
      upsertCanonical(potliUrl);
      upsertMeta('name', 'description', potliDesc);
      upsertMeta('property', 'og:type', 'website');
      upsertMeta('property', 'og:url', potliUrl);
      upsertMeta('property', 'og:title', potliTitle);
      upsertMeta('property', 'og:description', potliDesc);
      upsertMeta('property', 'og:image', `${STORE_CONFIG.SITE_BASE_URL}images/SS25-025_1.jpg`);
      upsertMeta('name', 'twitter:title', potliTitle);
      upsertMeta('name', 'twitter:description', potliDesc);
      upsertMeta('name', 'twitter:image', `${STORE_CONFIG.SITE_BASE_URL}images/SS25-025_1.jpg`);
      removeProductJsonLd();
      return;
    }

    if (activeCollection === 'jari-malas') {
      const jariTitle = 'Buy Wedding & Annaprasan Jari Malas Online in Nepal | New Sujan Store';
      const jariDesc =
        'Buy authentic handcrafted Annaprasan (Pasni) & traditional wedding Jari Malas online in Nepal. 18+ designs from NPR 350 with free delivery in Kathmandu.';
      const jariUrl = `${STORE_CONFIG.SITE_BASE_URL}jari-malas/`;
      document.title = jariTitle;
      upsertCanonical(jariUrl);
      upsertMeta('name', 'description', jariDesc);
      upsertMeta('property', 'og:type', 'website');
      upsertMeta('property', 'og:url', jariUrl);
      upsertMeta('property', 'og:title', jariTitle);
      upsertMeta('property', 'og:description', jariDesc);
      upsertMeta('name', 'twitter:title', jariTitle);
      upsertMeta('name', 'twitter:description', jariDesc);
      removeProductJsonLd();
      return;
    }

    if (activeCollection === 'bridal-sets') {
      const bridalTitle = 'Buy Nepali Bridal Ghumto, Nariwol & Sagun Sets Online in Nepal | New Sujan Store';
      const bridalDesc =
        'Buy authentic Nepali bridal Ghumto veils, decorative Nariwol & Supari Sagun sets, and wedding platters online in Nepal with free Kathmandu delivery.';
      const bridalUrl = `${STORE_CONFIG.SITE_BASE_URL}bridal-sets/`;
      document.title = bridalTitle;
      upsertCanonical(bridalUrl);
      upsertMeta('name', 'description', bridalDesc);
      upsertMeta('property', 'og:type', 'website');
      upsertMeta('property', 'og:url', bridalUrl);
      upsertMeta('property', 'og:title', bridalTitle);
      upsertMeta('property', 'og:description', bridalDesc);
      upsertMeta('name', 'twitter:title', bridalTitle);
      upsertMeta('name', 'twitter:description', bridalDesc);
      removeProductJsonLd();
      return;
    }

    if (activeCollection === 'traditional-dhago') {
      const dhagoTitle = 'Buy Traditional Lachha Dori & Sacred Dhago Online in Nepal | New Sujan Store';
      const dhagoDesc =
        'Buy authentic handmade Lachha Dori, Shrawan holy green thread, and traditional Sachika wrist threads online in Nepal with free Kathmandu delivery.';
      const dhagoUrl = `${STORE_CONFIG.SITE_BASE_URL}traditional-dhago/`;
      document.title = dhagoTitle;
      upsertCanonical(dhagoUrl);
      upsertMeta('name', 'description', dhagoDesc);
      upsertMeta('property', 'og:type', 'website');
      upsertMeta('property', 'og:url', dhagoUrl);
      upsertMeta('property', 'og:title', dhagoTitle);
      upsertMeta('property', 'og:description', dhagoDesc);
      upsertMeta('name', 'twitter:title', dhagoTitle);
      upsertMeta('name', 'twitter:description', dhagoDesc);
      removeProductJsonLd();
      return;
    }

    if (activeCollection === 'ceremonial-essentials') {
      const ceremonialTitle =
        'Buy Sindur Chopne, Newari Alta & Ceremonial Essentials Online in Nepal | New Sujan Store';
      const ceremonialDesc =
        'Buy authentic Nepali Sindur Chopne head covers, Newari Taral Alta red liquid color, and Saptarangi Bhaitika sets online in Nepal with COD.';
      const ceremonialUrl = `${STORE_CONFIG.SITE_BASE_URL}ceremonial-essentials/`;
      document.title = ceremonialTitle;
      upsertCanonical(ceremonialUrl);
      upsertMeta('name', 'description', ceremonialDesc);
      upsertMeta('property', 'og:type', 'website');
      upsertMeta('property', 'og:url', ceremonialUrl);
      upsertMeta('property', 'og:title', ceremonialTitle);
      upsertMeta('property', 'og:description', ceremonialDesc);
      upsertMeta('name', 'twitter:title', ceremonialTitle);
      upsertMeta('name', 'twitter:description', ceremonialDesc);
      removeProductJsonLd();
      return;
    }

    if (activeCollection === 'bridal-shoes') {
      const shoesTitle = 'Buy Red Velvet Bridal Makhmal Shoes Online in Nepal | New Sujan Store';
      const shoesDesc =
        'Buy authentic red velvet bridal Makhmal shoes with high, medium, and low heels online in Nepal. Golden starburst and floral embroidery for weddings.';
      const shoesUrl = `${STORE_CONFIG.SITE_BASE_URL}bridal-shoes/`;
      document.title = shoesTitle;
      upsertCanonical(shoesUrl);
      upsertMeta('name', 'description', shoesDesc);
      upsertMeta('property', 'og:type', 'website');
      upsertMeta('property', 'og:url', shoesUrl);
      upsertMeta('property', 'og:title', shoesTitle);
      upsertMeta('property', 'og:description', shoesDesc);
      upsertMeta('name', 'twitter:title', shoesTitle);
      upsertMeta('name', 'twitter:description', shoesDesc);
      removeProductJsonLd();
      return;
    }

    if (activeCollection === 'traditional-jewelry') {
      const jewelryTitle =
        'Buy Traditional Nepali Natthi & Bridal Jewelry Online in Nepal | New Sujan Store';
      const jewelryDesc =
        'Buy authentic Nepali short Natthi hair accessories with multicolor beads online in Nepal for weddings, pujas, and cultural ceremonies.';
      const jewelryUrl = `${STORE_CONFIG.SITE_BASE_URL}traditional-jewelry/`;
      document.title = jewelryTitle;
      upsertCanonical(jewelryUrl);
      upsertMeta('name', 'description', jewelryDesc);
      upsertMeta('property', 'og:type', 'website');
      upsertMeta('property', 'og:url', jewelryUrl);
      upsertMeta('property', 'og:title', jewelryTitle);
      upsertMeta('property', 'og:description', jewelryDesc);
      upsertMeta('name', 'twitter:title', jewelryTitle);
      upsertMeta('name', 'twitter:description', jewelryDesc);
      removeProductJsonLd();
      return;
    }

    document.title = DEFAULT_TITLE;
    upsertCanonical(STORE_CONFIG.SITE_BASE_URL);
    upsertMeta('name', 'description', DEFAULT_DESCRIPTION);
    upsertMeta('name', 'keywords', DEFAULT_KEYWORDS);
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
  const intentTitle = getProductIntentTitle(product);
  const primaryTitle = getPrimaryDarazTitle(product.darazName, product.name);

  const title = `${intentTitle} (${product.code}) — ${priceLabel} | New Sujan Store`;

  const description = `Buy authentic ${primaryTitle} (${product.name}${product.nepaliName ? ` · ${product.nepaliName}` : ''}) online in Nepal at New Sujan Store, Kathmandu. ${product.section} · ${priceLabel}. Free Kathmandu delivery & Cash on Delivery (COD).`;

  const primaryImage = toAbsoluteImageUrl(product.images[0] ?? '');

  document.title = title;
  upsertCanonical(canonicalUrl);
  upsertMeta('name', 'description', description);
  upsertMeta('name', 'keywords', buildRichProductKeywords(product));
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
