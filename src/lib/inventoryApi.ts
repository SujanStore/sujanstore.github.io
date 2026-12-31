export const STORAGE_KEYS = {
  GAS_URL: 'sujan_gas_url',
  GAS_PIN: 'sujan_gas_pin',
  QR_LINKS: 'sujan_qr_links',
  QR_DARAZ: 'sujan_qr_daraz',
} as const;

export const DEFAULT_QR_LINKS = 'https://sujanstore.com.np/';
export const DEFAULT_QR_DARAZ = 'https://www.daraz.com.np/shop/qph7mfs9';

export const SHEET_ID = '1Oghzph9BTPKGlJ-YbD9wvcZWHJtdoj4fU5Rlc9QTsio';
export const INV_GID = '0';
export const SOLD_GID = '1604418372';
export const JOURNAL_GID = '965671531';

export const DRIVE_ROOT_URL =
  'https://drive.google.com/drive/folders/1-4hk_FmRbfv6MCCA2LWbcdBhT7dkduq8';
export const SHEET_BASE_URL = `https://docs.google.com/spreadsheets/d/${SHEET_ID}/edit`;

export interface GasConfig {
  url: string;
  pin: string;
  qrLinks: string;
  qrDaraz: string;
}

export interface InvProduct {
  row: number;
  sn: string;
  code: string;
  cost: string;
  daraz_sp: string;
  net_profit: string;
  group: string;
  name: string;
  price: string;
  status: string;
  in_drive: boolean;
  image_url: string;
  daraz_name: string;
  highlight: boolean;
  catalog_images?: string;
  imgs: string[];
  fullImgs: string[];
  fallbackImgs: string[];
  imgDriveIds: string[];
  driveFolderUrl: string;
}

export function parseCatalogImageIds(raw?: string): string[] {
  const out: string[] = [];
  const seen = new Set<string>();
  for (const part of String(raw || '').split(',')) {
    const id = part.trim();
    if (id && !seen.has(id) && out.length < 4) {
      seen.add(id);
      out.push(id);
    }
  }
  return out;
}

export type PaymentMode = 'Cash' | 'Bank' | 'Receivable';

export interface SaleRecord {
  row: number;
  bill_no: number | string;
  code: string;
  name: string;
  qty: number;
  daraz: number;
  cp: number;
  es_prof: number;
  sp: number;
  profit: number;
  sold_date: string;
  platform: string;
  daraz_code: string;
  customer_name: string;
  customer_address: string;
  pan_vat: string;
  mobile_no: string;
  settle_date: string;
  payment_mode: string;
  party_details: string;
}

export interface SaleLineDraft {
  code: string;
  name: string;
  shortName: string;
  qty: number;
  unitPrice: number;
  cp: number;
  sp: number;
}

export type AccountGroup = 'Asset' | 'Liability' | 'Equity' | 'Income' | 'Expense';

export interface JournalEntry {
  row: number;
  jv_no: number | string;
  date: string;
  account: string;
  account_type: string;
  debit: number;
  credit: number;
  narration: string;
  ref_no: string;
  remarks: string;
  created_at: string;
}

export interface JournalLineDraft {
  account: string;
  account_type: AccountGroup;
  debit: string;
  credit: string;
  remarks: string;
}

export const ACCOUNT_GROUP_MAP: Record<string, AccountGroup> = {
  'Cash in Hand': 'Asset',
  'Bank Account': 'Asset',
  'Accounts Receivable': 'Asset',
  'Cash / Bank (Settled Sales)': 'Asset',
  'Accounts Receivable (Unsettled Sales)': 'Asset',
  'Inventory Purchase': 'Asset',
  'Cost Payable (CP — Sold)': 'Liability',
  'Sales Profit': 'Income',
  'Other Income': 'Income',
  'Delivery Expense': 'Expense',
  'Packaging Expense': 'Expense',
  'Marketing & Ads Expense': 'Expense',
  'Daraz Commission / Fee': 'Expense',
  'Rent & Utilities Expense': 'Expense',
  'Owner Drawings': 'Equity',
  'Owner Capital': 'Equity',
};

export const GROUP_ORDER: Record<string, number> = {
  Asset: 1,
  Liability: 2,
  Equity: 3,
  Income: 4,
  Expense: 5,
};

export const ACCOUNT_SUGGESTIONS: string[] = [
  'Cost Payable (CP — Sold)',
  'Cash in Hand',
  'Bank Account',
  'Accounts Receivable',
  'Sales Profit',
  'Delivery Expense',
  'Packaging Expense',
  'Marketing & Ads Expense',
  'Daraz Commission / Fee',
  'Rent & Utilities Expense',
  'Owner Drawings',
  'Owner Capital',
  'Other Income',
  'Inventory Purchase',
];

export function getGasConfig(): GasConfig {
  try {
    return {
      url: (window.localStorage.getItem(STORAGE_KEYS.GAS_URL) || '').trim(),
      pin: (window.localStorage.getItem(STORAGE_KEYS.GAS_PIN) || '').trim(),
      qrLinks:
        (window.localStorage.getItem(STORAGE_KEYS.QR_LINKS) || '').trim() ||
        DEFAULT_QR_LINKS,
      qrDaraz:
        (window.localStorage.getItem(STORAGE_KEYS.QR_DARAZ) || '').trim() ||
        DEFAULT_QR_DARAZ,
    };
  } catch {
    return {
      url: '',
      pin: '',
      qrLinks: DEFAULT_QR_LINKS,
      qrDaraz: DEFAULT_QR_DARAZ,
    };
  }
}

export function saveGasConfig(cfg: Partial<GasConfig>): void {
  if (cfg.url !== undefined) {
    window.localStorage.setItem(STORAGE_KEYS.GAS_URL, cfg.url.trim());
  }
  if (cfg.pin !== undefined) {
    window.localStorage.setItem(STORAGE_KEYS.GAS_PIN, cfg.pin.trim());
  }
  if (cfg.qrLinks !== undefined) {
    window.localStorage.setItem(
      STORAGE_KEYS.QR_LINKS,
      cfg.qrLinks.trim() || DEFAULT_QR_LINKS
    );
  }
  if (cfg.qrDaraz !== undefined) {
    window.localStorage.setItem(
      STORAGE_KEYS.QR_DARAZ,
      cfg.qrDaraz.trim() || DEFAULT_QR_DARAZ
    );
  }
}

export function clearGasConfig(): void {
  window.localStorage.removeItem(STORAGE_KEYS.GAS_URL);
  window.localStorage.removeItem(STORAGE_KEYS.GAS_PIN);
}

export function driveThumb(id: string, size = 600): string {
  return `https://drive.google.com/thumbnail?id=${encodeURIComponent(id)}&sz=w${size}`;
}

export function driveDirect(id: string): string {
  return `https://lh3.googleusercontent.com/d/${encodeURIComponent(id)}=w1200`;
}

export function driveFallbackUrl(url: string): string {
  const m = /thumbnail\?id=([^&]+)/.exec(String(url || ''));
  return m?.[1] ? driveDirect(m[1]) : '';
}

interface InvMapsCache {
  imagesMap: Record<string, string[]>;
  driveFoldersMap: Record<string, string>;
  localImagesMap: Record<string, string[]>;
}

let cachedMaps: InvMapsCache | null = null;

export async function loadInvMaps(): Promise<InvMapsCache> {
  if (cachedMaps) return cachedMaps;
  const [imgsRes, foldersRes, catRes] = await Promise.allSettled([
    fetch('/data/inv_images.json'),
    fetch('/data/inv_drive_folders.json'),
    fetch('/data/sujan_catalog.json'),
  ]);

  let imagesMap: Record<string, string[]> = {};
  if (imgsRes.status === 'fulfilled' && imgsRes.value.ok) {
    try {
      imagesMap = (await imgsRes.value.json()) as Record<string, string[]>;
    } catch {
      imagesMap = {};
    }
  }

  let driveFoldersMap: Record<string, string> = {};
  if (foldersRes.status === 'fulfilled' && foldersRes.value.ok) {
    try {
      driveFoldersMap = (await foldersRes.value.json()) as Record<string, string>;
    } catch {
      driveFoldersMap = {};
    }
  }

  const localImagesMap: Record<string, string[]> = {};
  if (catRes.status === 'fulfilled' && catRes.value.ok) {
    try {
      const cat = (await catRes.value.json()) as Array<{
        code?: string;
        images?: string[];
      }>;
      for (const item of cat) {
        if (!item?.code || !Array.isArray(item.images)) continue;
        localImagesMap[item.code.trim()] = item.images.map((p) => {
          const s = String(p || '').trim();
          if (s.startsWith('http://') || s.startsWith('https://')) return s;
          return `/${s.replace(/^\/+/, '')}`;
        });
      }
    } catch {
      // ignore catalog cache miss
    }
  }

  cachedMaps = { imagesMap, driveFoldersMap, localImagesMap };
  return cachedMaps;
}

export function getDriveFolderUrl(
  code: string,
  driveFoldersMap: Record<string, string>
): string {
  const fid = driveFoldersMap[code];
  return fid
    ? `https://drive.google.com/drive/folders/${encodeURIComponent(fid)}`
    : DRIVE_ROOT_URL;
}

function hydrateProductImages(
  raw: Omit<InvProduct, 'imgs' | 'fullImgs' | 'fallbackImgs' | 'imgDriveIds' | 'driveFolderUrl'>,
  maps: InvMapsCache
): InvProduct {
  const imgs: string[] = [];
  const fullImgs: string[] = [];
  const fallbackImgs: string[] = [];
  const imgDriveIds: string[] = [];
  const seen = new Set<string>();

  const pushUnique = (thumb: string, full: string, fb: string, driveId = '') => {
    if (!thumb || seen.has(thumb)) return;
    seen.add(thumb);
    imgs.push(thumb);
    fullImgs.push(full);
    fallbackImgs.push(fb);
    imgDriveIds.push(driveId);
  };

  // Prefer fast CDN local images when they cover the full Drive folder;
  // when Drive has more photos than the 4-image web catalog, show all Drive
  // images in Admin Inventory without duplicating the local copies.
  const localImgs = maps.localImagesMap[raw.code] || [];
  const rawDriveIds = (maps.imagesMap[raw.code] || []).filter(
    (id) => Boolean(id) && !id.startsWith('thumbs/')
  );

  if (rawDriveIds.length > localImgs.length) {
    for (let i = 0; i < rawDriveIds.length; i++) {
      const id = rawDriveIds[i];
      if (id.startsWith('http')) {
        pushUnique(id, id, driveFallbackUrl(id) || id, '');
      } else {
        const fb = i === 0 && localImgs[0] ? localImgs[0] : driveDirect(id);
        pushUnique(driveThumb(id, 600), driveThumb(id, 1200), fb, id);
      }
    }
  } else {
    const firstDriveFb =
      rawDriveIds[0] && !rawDriveIds[0].startsWith('http')
        ? driveThumb(rawDriveIds[0], 600)
        : '';

    for (let i = 0; i < localImgs.length; i++) {
      const loc = localImgs[i];
      const matchedId = rawDriveIds[i] && !rawDriveIds[i].startsWith('http') ? rawDriveIds[i] : '';
      pushUnique(loc, loc, firstDriveFb || raw.image_url || '', matchedId);
    }

    if (localImgs.length === 0) {
      for (const id of rawDriveIds) {
        if (id.startsWith('http')) {
          pushUnique(id, id, driveFallbackUrl(id) || id, '');
        } else {
          pushUnique(driveThumb(id, 600), driveThumb(id, 1200), driveDirect(id), id);
        }
      }
    }
  }

  if (imgs.length === 0 && raw.image_url) {
    const m = /thumbnail\?id=([^&]+)/.exec(raw.image_url);
    pushUnique(
      raw.image_url,
      raw.image_url,
      driveFallbackUrl(raw.image_url) || raw.image_url,
      m?.[1] || ''
    );
  }

  return {
    ...raw,
    catalog_images: String(raw.catalog_images || '').trim(),
    imgs,
    fullImgs,
    fallbackImgs,
    imgDriveIds,
    driveFolderUrl: getDriveFolderUrl(raw.code, maps.driveFoldersMap),
  };
}

function parseCsvRows(text: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let cur = '';
  let inQuotes = false;

  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (inQuotes) {
      if (ch === '"' && text[i + 1] === '"') {
        cur += '"';
        i++;
      } else if (ch === '"') {
        inQuotes = false;
      } else {
        cur += ch;
      }
    } else if (ch === '"') {
      inQuotes = true;
    } else if (ch === ',') {
      row.push(cur);
      cur = '';
    } else if (ch === '\n') {
      row.push(cur);
      rows.push(row);
      row = [];
      cur = '';
    } else if (ch !== '\r') {
      cur += ch;
    }
  }

  if (cur.length || row.length) {
    row.push(cur);
    rows.push(row);
  }
  return rows;
}

async function fetchSheetCsvFallback(gid: string): Promise<string[][]> {
  const url = `https://docs.google.com/spreadsheets/d/${SHEET_ID}/gviz/tq?tqx=out:csv&gid=${gid}&t=${Date.now()}`;
  const res = await fetch(url);
  if (!res.ok) throw new Error(`CSV fetch failed (${res.status})`);
  const txt = await res.text();
  return parseCsvRows(txt);
}

function normalizeSheetStatus(raw: string): string {
  const trimmed = String(raw || '').trim();
  const low = trimmed.toLowerCase();
  if (['not avilable', 'not available', 'unavailable', 'no'].includes(low)) {
    return 'Not Available';
  }
  if (['available', 'avilable', 'yes'].includes(low)) {
    return 'Available';
  }
  return trimmed;
}

export async function fetchInventoryProducts(): Promise<{
  products: InvProduct[];
  fromGas: boolean;
}> {
  const maps = await loadInvMaps();
  const cfg = getGasConfig();

  if (cfg.url) {
    try {
      const u = new URL(cfg.url);
      if (cfg.pin) u.searchParams.set('pin', cfg.pin);
      const res = await fetch(u.toString());
      const data = (await res.json()) as {
        ok?: boolean;
        error?: string;
        products?: Array<
          Omit<InvProduct, 'imgs' | 'fullImgs' | 'fallbackImgs' | 'imgDriveIds' | 'driveFolderUrl'>
        >;
      };
      if (!data.ok) throw new Error(data.error || 'Apps Script error');
      const rawList = Array.isArray(data.products) ? data.products : [];
      return {
        products: rawList.map((p) => hydrateProductImages(p, maps)),
        fromGas: true,
      };
    } catch (err) {
      if (err instanceof Error && err.message === 'Invalid PIN') throw err;
      // fall through to read-only CSV fallback
    }
  }

  const rows = await fetchSheetCsvFallback(INV_GID);
  const out: InvProduct[] = [];
  for (let i = 1; i < rows.length; i++) {
    const r = rows[i];
    const code = String(r[1] || '').trim();
    if (!code) continue;
    const rawItem = {
      row: i + 1,
      sn: String(r[0] || '').trim(),
      code,
      cost: String(r[2] || '').trim(),
      daraz_sp: String(r[3] || '').trim(),
      net_profit: String(r[7] || '').trim(),
      group: String(r[8] || '').trim(),
      name: String(r[9] || '').trim(),
      price: String(r[10] || '').trim(),
      status: normalizeSheetStatus(r[11] || ''),
      in_drive: String(r[12] || '').toUpperCase() === 'TRUE',
      image_url: String(r[13] || '').trim(),
      daraz_name: String(r[14] || '').trim(),
      highlight: String(r[15] || '').toUpperCase() === 'TRUE',
      catalog_images: String(r[16] || '').trim(),
    };
    out.push(hydrateProductImages(rawItem, maps));
  }
  return { products: out, fromGas: false };
}

export function normalizeDateStr(raw: unknown): string {
  const s = String(raw || '').trim();
  if (!s) return '';
  if (/^\d{4}-\d{2}-\d{2}$/.test(s)) return s;
  const mdy = /^(\d{1,2})\/(\d{1,2})\/(\d{4})$/.exec(s);
  if (mdy) {
    return `${mdy[3]}-${mdy[1].padStart(2, '0')}-${mdy[2].padStart(2, '0')}`;
  }
  const d = new Date(s);
  if (!Number.isNaN(d.getTime())) {
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(
      d.getDate()
    ).padStart(2, '0')}`;
  }
  return '';
}

function parseSoldCsvRows(rows: string[][]): {
  sales: SaleRecord[];
  next_bill_no: number;
} {
  if (!rows || rows.length < 2) return { sales: [], next_bill_no: 1 };
  const out: SaleRecord[] = [];
  let maxBill = 0;

  for (let i = 1; i < rows.length; i++) {
    const r = rows[i];
    const code = String(r[1] || '').trim();
    const name = String(r[2] || '').trim();
    if (!code && !name) continue;
    const billNum = Number(r[0]) || 0;
    if (billNum > maxBill) maxBill = billNum;

    out.push({
      row: i + 1,
      bill_no: billNum || String(r[0] || '').trim(),
      code,
      name,
      qty: Number(String(r[3] || '1').replace(/,/g, '')) || 1,
      daraz: Number(String(r[4] || '0').replace(/,/g, '')) || 0,
      cp: Number(String(r[5] || '0').replace(/,/g, '')) || 0,
      es_prof: Number(String(r[6] || '0').replace(/,/g, '')) || 0,
      sp: Number(String(r[7] || '0').replace(/,/g, '')) || 0,
      profit: Number(String(r[8] || '0').replace(/,/g, '')) || 0,
      sold_date: normalizeDateStr(r[9]),
      platform: String(r[10] || '').trim(),
      daraz_code: String(r[11] || '').trim(),
      customer_name: String(r[12] || '').trim(),
      customer_address: String(r[13] || '').trim(),
      pan_vat: String(r[14] || '').trim(),
      mobile_no: String(r[15] || '').trim(),
      settle_date: normalizeDateStr(r[16]),
      payment_mode: String(r[17] || '').trim(),
      party_details: String(r[18] || '').trim(),
    });
  }
  return { sales: out.reverse(), next_bill_no: maxBill + 1 };
}

function parseJournalCsvRows(rows: string[][]): {
  journals: JournalEntry[];
  next_jv_no: number;
} {
  if (!rows || rows.length < 2) return { journals: [], next_jv_no: 1 };
  const journals: JournalEntry[] = [];
  let maxJv = 0;

  for (let i = 1; i < rows.length; i++) {
    const r = rows[i];
    const jvNo = Number(r[0]) || 0;
    const account = String(r[2] || '').trim();
    if (!jvNo && !account) continue;
    if (jvNo > maxJv) maxJv = jvNo;

    journals.push({
      row: i + 1,
      jv_no: jvNo || String(r[0] || '').trim(),
      date: normalizeDateStr(r[1]),
      account,
      account_type: String(r[3] || 'Expense').trim() || 'Expense',
      debit: Number(String(r[4] || '0').replace(/,/g, '')) || 0,
      credit: Number(String(r[5] || '0').replace(/,/g, '')) || 0,
      narration: String(r[6] || '').trim(),
      ref_no: String(r[7] || '').trim(),
      remarks: String(r[8] || '').trim(),
      created_at: String(r[9] || '').trim(),
    });
  }
  return { journals, next_jv_no: maxJv + 1 };
}

export async function fetchSalesData(): Promise<{
  sales: SaleRecord[];
  next_bill_no: number;
  fromGas: boolean;
}> {
  const cfg = getGasConfig();
  if (cfg.url) {
    try {
      const u = new URL(cfg.url);
      u.searchParams.set('mode', 'sales');
      if (cfg.pin) u.searchParams.set('pin', cfg.pin);
      const res = await fetch(u.toString());
      const data = (await res.json()) as {
        ok?: boolean;
        error?: string;
        sales?: SaleRecord[];
        next_bill_no?: number;
      };
      if (data.ok && Array.isArray(data.sales)) {
        return {
          sales: data.sales,
          next_bill_no: Number(data.next_bill_no) || 1,
          fromGas: true,
        };
      }
    } catch {
      // fall through to CSV fallback
    }
  }

  const rows = await fetchSheetCsvFallback(SOLD_GID);
  const parsed = parseSoldCsvRows(rows);
  return { ...parsed, fromGas: false };
}

export async function fetchReportData(): Promise<{
  sales: SaleRecord[];
  journals: JournalEntry[];
  next_bill_no: number;
  next_jv_no: number;
  fromGas: boolean;
}> {
  const cfg = getGasConfig();
  if (cfg.url) {
    try {
      const u = new URL(cfg.url);
      u.searchParams.set('mode', 'report_data');
      if (cfg.pin) u.searchParams.set('pin', cfg.pin);
      const res = await fetch(u.toString());
      const data = (await res.json()) as {
        ok?: boolean;
        sales?: SaleRecord[];
        journals?: JournalEntry[];
        next_bill_no?: number;
        next_jv_no?: number;
      };
      if (data.ok && Array.isArray(data.sales) && Array.isArray(data.journals)) {
        return {
          sales: data.sales,
          journals: data.journals,
          next_bill_no: Number(data.next_bill_no) || 1,
          next_jv_no: Number(data.next_jv_no) || 1,
          fromGas: true,
        };
      }
    } catch {
      // fall through to CSV fallback
    }
  }

  const [soldRows, journalRows] = await Promise.all([
    fetchSheetCsvFallback(SOLD_GID),
    fetchSheetCsvFallback(JOURNAL_GID),
  ]);
  const sParsed = parseSoldCsvRows(soldRows);
  const jParsed = parseJournalCsvRows(journalRows);
  return {
    sales: sParsed.sales,
    journals: jParsed.journals,
    next_bill_no: sParsed.next_bill_no,
    next_jv_no: jParsed.next_jv_no,
    fromGas: false,
  };
}

export async function postGasAction<T extends Record<string, unknown>>(
  bodyObj: Record<string, unknown>
): Promise<{ ok?: boolean; error?: string } & T> {
  const cfg = getGasConfig();
  if (!cfg.url) {
    throw new Error('Apps Script Web App URL is not configured. Open ⚙ Sheet Setup first.');
  }
  const res = await fetch(cfg.url, {
    method: 'POST',
    headers: { 'Content-Type': 'text/plain' },
    body: JSON.stringify({ ...bodyObj, pin: cfg.pin }),
  });
  return (await res.json()) as { ok?: boolean; error?: string } & T;
}

export function getNextPdtCode(products: InvProduct[]): string {
  let maxNum = 0;
  let prefix = 'SS25-';
  for (const p of products) {
    const m = /^(.*?)(\d+)$/.exec(String(p.code || ''));
    if (m) {
      const n = Number.parseInt(m[2], 10);
      if (n > maxNum) {
        maxNum = n;
        prefix = m[1];
      }
    }
  }
  const nextNum = maxNum > 0 ? maxNum + 2 : 1;
  return prefix + String(nextNum).padStart(3, '0');
}

export function numberToWords(numInput: number): string {
  let num = Math.round(Number(numInput) || 0);
  if (num === 0) return 'Zero Only';
  const a = [
    '',
    'One',
    'Two',
    'Three',
    'Four',
    'Five',
    'Six',
    'Seven',
    'Eight',
    'Nine',
    'Ten',
    'Eleven',
    'Twelve',
    'Thirteen',
    'Fourteen',
    'Fifteen',
    'Sixteen',
    'Seventeen',
    'Eighteen',
    'Nineteen',
  ];
  const b = [
    '',
    '',
    'Twenty',
    'Thirty',
    'Forty',
    'Fifty',
    'Sixty',
    'Seventy',
    'Eighty',
    'Ninety',
  ];
  const two = (n: number) =>
    n < 20 ? a[n] : b[Math.floor(n / 10)] + (n % 10 ? ` ${a[n % 10]}` : '');
  const three = (n: number) => {
    const h = Math.floor(n / 100);
    const rem = n % 100;
    return (h ? `${a[h]} Hundred${rem ? ' ' : ''}` : '') + (rem ? two(rem) : '');
  };
  let res = '';
  const crore = Math.floor(num / 10000000);
  num %= 10000000;
  const lakh = Math.floor(num / 100000);
  num %= 100000;
  const thou = Math.floor(num / 1000);
  num %= 1000;
  if (crore) res += `${two(crore)} Crore `;
  if (lakh) res += `${two(lakh)} Lakh `;
  if (thou) res += `${two(thou)} Thousand `;
  if (num) res += three(num);
  return `${res.trim()} Only`;
}

export function fmtNum(n: number): string {
  const v = Number(n) || 0;
  return v.toLocaleString('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
}

export function fmtRs(n: number): string {
  return `Rs. ${fmtNum(n)}`;
}

export function isAutoSaleJv(j: JournalEntry): boolean {
  const ref = String(j.ref_no || '').trim();
  const nar = String(j.narration || '').trim();
  return /^(Bill #\d+|Sold Row #\d+)$/i.test(ref) || nar.startsWith('Auto JV');
}

export function getSaleRefLabel(s: SaleRecord): string {
  const b = Number(s.bill_no) || 0;
  return b > 0 ? `Bill #${b}` : `Sold Row #${s.row}`;
}

export function getAccountGroup(
  name: string,
  explicitType?: string
): AccountGroup {
  if (ACCOUNT_GROUP_MAP[name]) return ACCOUNT_GROUP_MAP[name];
  if (String(name || '').startsWith('Accounts Receivable')) return 'Asset';
  if (explicitType && GROUP_ORDER[explicitType]) {
    return explicitType as AccountGroup;
  }
  return 'Expense';
}
