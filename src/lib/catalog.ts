import { GROUP_TO_SECTION, SECTION_ORDER, STORE_CONFIG } from '../config/store';
import type { Product, RawCatalogItem } from '../types';

const DEVANAGARI_DIGITS: Record<string, string> = {
  '0': '०',
  '1': '१',
  '2': '२',
  '3': '३',
  '4': '४',
  '5': '५',
  '6': '६',
  '7': '७',
  '8': '८',
  '9': '९',
};

const NEPALI_NAME_MAP: Record<string, string> = {
  'annaprasan jari malla': 'अन्नप्राशन जरी माला',
  'jari malla with stone': 'पत्थर जडित जरी माला',
  'makhmal shoes with heel': 'मखमली हिल जुत्ता',
  'makhmal shoes with medium heel': 'मखमली मध्यम हिल जुत्ता',
  'makhmal shoes with low heel': 'मखमली कम हिल जुत्ता',
  'makhmal shoes for children': 'बच्चाको मखमली जुत्ता',
  'ganesh ghumto': 'गणेश घुम्टो',
  'saptarangi tika': 'सप्तरङ्गी टीका',
  'sindur chopne': 'सिन्दूर चोप्ने',
  'nariwol set': 'नरिवल सेट',
  'saree pin': 'साडी पिन',
  'hair pin': 'कपालको पिन (हेयर पिन)',
  'nail polish': 'नेल पोलिस',
  'makhmal bag': 'मखमली ब्याग',
  'makhmali bag': 'मखमली ब्याग',
  'simple dhago': 'साधारण धागो',
  'goda dhune stand': 'गोडा धुने स्ट्यान्ड',
  ghumto: 'घुम्टो',
  bangle: 'चुरा',
  blush: 'ब्लस',
  kajal: 'गाजल',
  mascara: 'मस्कारा',
  natthi: 'नत्थी',
  sindur: 'सिन्दूर',
  shoes: 'जुत्ता',
  mala: 'माला',
  pote: 'पोते',
  tika: 'टीका',
  bag: 'ब्याग',
  ala: 'आला',
  set: 'सेट',
};

const SORTED_NEPALI_ENTRIES = Object.entries(NEPALI_NAME_MAP).sort(
  ([a], [b]) => b.length - a.length
);

function escapeRegex(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

export function deriveNepaliName(name: string, group = ''): string {
  const trimmed = name.trim();
  if (!trimmed) return '';

  const match = /^(.*?)(?:\s+(\d+))?$/.exec(trimmed);
  const base = (match?.[1] ?? '').trim();
  const num = match?.[2] ?? null;

  let localized: string;
  if (group.trim() === 'Crown' && base.toLowerCase().startsWith('simple dhago')) {
    localized = 'दुलही मुकुट (क्राउन)';
  } else if (NEPALI_NAME_MAP[base.toLowerCase()]) {
    localized = NEPALI_NAME_MAP[base.toLowerCase()];
  } else {
    let working = base;
    for (const [key, val] of SORTED_NEPALI_ENTRIES) {
      working = working.replace(new RegExp(`\\b${escapeRegex(key)}\\b`, 'gi'), val);
    }
    localized = working;
  }

  if (num) {
    const devNum = num
      .split('')
      .map((digit) => DEVANAGARI_DIGITS[digit] ?? digit)
      .join('');
    return `${localized} ${devNum}`;
  }
  return localized;
}

export function extractDriveFileId(url: string): string | null {
  const trimmed = url.trim();
  if (!trimmed.includes('drive.google.com') && !trimmed.includes('drive.usercontent.google.com')) {
    const lh3 = /lh3\.googleusercontent\.com\/d\/([a-zA-Z0-9_-]{15,})/.exec(trimmed);
    return lh3?.[1] ?? null;
  }
  const byQuery = /[?&]id=([a-zA-Z0-9_-]{15,})/.exec(trimmed);
  if (byQuery?.[1]) return byQuery[1];
  const byPath = /\/file\/d\/([a-zA-Z0-9_-]{15,})/.exec(trimmed);
  return byPath?.[1] ?? null;
}

export function normalizeImagePath(src: string): string {
  const trimmed = src.trim();
  if (!trimmed) return '';
  if (trimmed.startsWith('http://') || trimmed.startsWith('https://')) {
    const driveId = extractDriveFileId(trimmed);
    if (driveId) {
      return `https://drive.google.com/thumbnail?id=${encodeURIComponent(driveId)}&sz=w1000`;
    }
    return trimmed;
  }
  return `/${trimmed.replace(/^\/+/, '')}`;
}

export function toAbsoluteImageUrl(src: string): string {
  const trimmed = src.trim();
  if (!trimmed) return `${STORE_CONFIG.SITE_BASE_URL}preview.png`;
  if (trimmed.startsWith('http://') || trimmed.startsWith('https://')) {
    return trimmed;
  }
  return `${STORE_CONFIG.SITE_BASE_URL}${trimmed.replace(/^\/+/, '')}`;
}

export function getPrimaryDarazTitle(darazName: string, fallbackName: string): string {
  const raw = (darazName || '').trim();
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

export function formatPrice(price: number): string {
  if (price <= 0) return 'Price on Inquiry';
  return `NPR ${price.toLocaleString('en-US')}`;
}

export function formatNpr(amount: number): string {
  return `NPR ${Math.max(0, amount).toLocaleString('en-US')}`;
}

export function parseProductHighlights(darazName: string): string[] {
  if (!darazName.trim()) return [];
  const rawParts = darazName
    .split(/\s*[|/]\s*|\s+–\s+/)
    .map((part) => part.replace(/^\d+\.\s*/, '').trim())
    .filter((part) => part.length > 3);

  const seen = new Set<string>();
  const unique: string[] = [];
  for (const part of rawParts) {
    const key = part.toLowerCase();
    if (!seen.has(key)) {
      seen.add(key);
      unique.push(part);
    }
  }
  return unique.slice(0, 6);
}

function sectionRank(section: string): number {
  const idx = SECTION_ORDER.indexOf(section);
  return idx >= 0 ? idx : 999;
}

export function sortCatalog(products: Product[]): Product[] {
  return [...products].sort((a, b) => {
    const diff = sectionRank(a.section) - sectionRank(b.section);
    return diff !== 0 ? diff : a.code.localeCompare(b.code);
  });
}

const GROUP_TO_SECTION_LOWER: Record<string, string> = Object.fromEntries(
  Object.entries(GROUP_TO_SECTION).map(([k, v]) => [k.toLowerCase(), v])
);

function resolveSectionForGroup(group: string, fallback = 'Ceremonial Essentials'): string {
  return GROUP_TO_SECTION[group] ?? GROUP_TO_SECTION_LOWER[group.toLowerCase()] ?? fallback;
}

export function normalizeCatalogItems(rawItems: RawCatalogItem[]): Product[] {
  const normalized: Product[] = rawItems
    .filter((item) => item && typeof item.code === 'string' && item.code.trim().length > 0)
    .map((item) => {
      const code = item.code.trim();
      const name = (item.name ?? code).trim();
      const group = (item.group ?? 'Other').trim();
      const section = (item.section ?? resolveSectionForGroup(group)).trim();
      const images = Array.isArray(item.images)
        ? item.images.map(normalizeImagePath).filter(Boolean)
        : [];
      return {
        code,
        name,
        nepaliName: (item.nepali_name ?? '').trim() || deriveNepaliName(name, group),
        darazName: (item.daraz_name ?? '').trim(),
        group,
        section,
        price: typeof item.price === 'number' && Number.isFinite(item.price) ? Math.floor(item.price) : 0,
        highlight: Boolean(item.highlight),
        images,
        isNew: Boolean(item.is_new),
      };
    });

  return sortCatalog(normalized);
}

function parseCsvRows(csvText: string): Record<string, string>[] {
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = '';
  let inQuotes = false;

  for (let i = 0; i < csvText.length; i++) {
    const ch = csvText[i];
    if (inQuotes) {
      if (ch === '"' && i + 1 < csvText.length && csvText[i + 1] === '"') {
        cell += '"';
        i++;
      } else if (ch === '"') {
        inQuotes = false;
      } else {
        cell += ch;
      }
    } else if (ch === '"') {
      inQuotes = true;
    } else if (ch === ',') {
      row.push(cell);
      cell = '';
    } else if (ch === '\r') {
      continue;
    } else if (ch === '\n') {
      row.push(cell);
      rows.push(row);
      row = [];
      cell = '';
    } else {
      cell += ch;
    }
  }

  if (cell.length > 0 || row.length > 0) {
    row.push(cell);
    rows.push(row);
  }

  if (rows.length < 2) return [];
  const headers = rows[0].map((h) => h.trim().replace(/^\uFEFF/, ''));
  return rows.slice(1).map((cols) => {
    const record: Record<string, string> = {};
    headers.forEach((header, idx) => {
      record[header] = (cols[idx] ?? '').trim();
    });
    return record;
  });
}

function isAvailableStatus(status?: string): boolean {
  const normalized = (status ?? '').toLowerCase();
  return !(
    normalized.includes('not av') ||
    normalized.includes('unavailable') ||
    normalized.includes('out of stock')
  );
}

export function mergeLiveSheetCsv(csvText: string, existing: Product[]): Product[] {
  const rows = parseCsvRows(csvText);
  if (rows.length === 0) return existing;

  const existingByCode = new Map(existing.map((p) => [p.code.toUpperCase(), p]));
  const merged: Product[] = [];

  for (const row of rows) {
    const code = (row['Pdt Code'] ?? '').trim();
    if (!code || !isAvailableStatus(row['Status'])) continue;

    const name = (row['Product Name'] ?? '').trim() || code;
    const darazName = (row['Daraz Name'] ?? '').trim();
    const group = (row['Product Group'] ?? '').trim() || 'Other';
    const section = resolveSectionForGroup(group, 'Other Products');
    const parsedPrice = Number.parseFloat((row['Daraz SP'] ?? '').replace(/,/g, '').trim());
    const price = Number.isFinite(parsedPrice) ? Math.floor(parsedPrice) : 0;
    const sheetImage = normalizeImagePath(row['Image'] ?? '');
    const rawHighlight = (row['Highlight'] ?? '').trim().toUpperCase();

    const prev = existingByCode.get(code.toUpperCase());
    if (prev) {
      const images = prev.images.length > 0 ? prev.images : sheetImage ? [sheetImage] : [];
      const highlight =
        rawHighlight === 'TRUE'
          ? true
          : rawHighlight === 'FALSE'
            ? false
            : prev.highlight;
      merged.push({
        ...prev,
        name,
        nepaliName: prev.nepaliName || deriveNepaliName(name, group),
        darazName: darazName || prev.darazName,
        group,
        section,
        price: price > 0 ? price : prev.price,
        highlight,
        images,
      });
    } else if (sheetImage) {
      merged.push({
        code,
        name,
        nepaliName: deriveNepaliName(name, group),
        darazName,
        group,
        section,
        price,
        images: [sheetImage],
        highlight: rawHighlight === 'TRUE',
        isNew: true,
      });
    }
  }

  return merged.length > 0 ? sortCatalog(merged) : existing;
}

export async function loadLocalCatalog(): Promise<Product[]> {
  const res = await fetch('/data/sujan_catalog.json');
  if (!res.ok) {
    throw new Error(`Unable to load store catalog (${res.status})`);
  }
  const raw = (await res.json()) as RawCatalogItem[];
  return normalizeCatalogItems(raw);
}

export async function fetchLiveCatalogSheet(current: Product[]): Promise<Product[]> {
  const controller = new AbortController();
  const timeout = window.setTimeout(() => controller.abort(), 8000);
  try {
    const res = await fetch(`${STORE_CONFIG.LIVE_SHEET_CSV_URL}&_t=${Date.now()}`, {
      signal: controller.signal,
    });
    if (!res.ok) throw new Error('Live sheet unavailable');
    const csv = await res.text();
    return mergeLiveSheetCsv(csv, current);
  } finally {
    window.clearTimeout(timeout);
  }
}
