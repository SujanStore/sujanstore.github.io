import QRCode from 'qrcode';
import {
  ExternalLink,
  Pencil,
  Plus,
  Printer,
  RefreshCw,
  RotateCcw,
  Save,
  Search,
  Settings,
  X,
} from 'lucide-react';
import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  type InvProduct,
  type PaymentMode,
  SHEET_BASE_URL,
  SOLD_GID,
  type SaleLineDraft,
  type SaleRecord,
  fetchInventoryProducts,
  fetchSalesData,
  getGasConfig,
  numberToWords,
  postGasAction,
} from '../../lib/inventoryApi';
import { AdminSetupModal } from './AdminSetupModal';

function todayIso(): string {
  return new Date().toISOString().slice(0, 10);
}

export function AdminSalesTab() {
  const [products, setProducts] = useState<InvProduct[]>([]);
  const [allSales, setAllSales] = useState<SaleRecord[]>([]);
  const [fromGas, setFromGas] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [setupOpen, setSetupOpen] = useState(false);

  // Bill Form State
  const [billNo, setBillNo] = useState('1');
  const [soldDate, setSoldDate] = useState(todayIso);
  const [platform, setPlatform] = useState('Daraz');
  const [settleDate, setSettleDate] = useState('');
  const [custName, setCustName] = useState('');
  const [custMobile, setCustMobile] = useState('');
  const [custAddress, setCustAddress] = useState('');
  const [custPan, setCustPan] = useState('');
  const [darazCode, setDarazCode] = useState('');

  const [paymentMode, setPaymentMode] = useState<PaymentMode>('Receivable');
  const [paymentModeManual, setPaymentModeManual] = useState(false);
  const [paymentRef, setPaymentRef] = useState('');
  const [partyName, setPartyName] = useState('');
  const [partyNameEdited, setPartyNameEdited] = useState(false);
  const [loadedOriginalRows, setLoadedOriginalRows] = useState<number[]>([]);

  const [lineItems, setLineItems] = useState<SaleLineDraft[]>([]);
  const [productSearch, setProductSearch] = useState('');
  const [selectedCode, setSelectedCode] = useState('');
  const [historySearch, setHistorySearch] = useState('');

  const [qrLinksData, setQrLinksData] = useState('');
  const [qrDarazData, setQrDarazData] = useState('');

  const showToast = useCallback((msg: string) => {
    setToast(msg);
  }, []);

  useEffect(() => {
    if (!toast) return;
    const t = window.setTimeout(() => setToast(null), 2600);
    return () => window.clearTimeout(t);
  }, [toast]);

  const regenerateQrCodes = useCallback(async () => {
    const cfg = getGasConfig();
    try {
      const [u1, u2] = await Promise.all([
        QRCode.toDataURL(cfg.qrLinks, {
          width: 164,
          margin: 1,
          color: { dark: '#6B182C', light: '#FFFDF5' },
        }),
        QRCode.toDataURL(cfg.qrDaraz, {
          width: 164,
          margin: 1,
          color: { dark: '#181314', light: '#FFFFFF' },
        }),
      ]);
      setQrLinksData(u1);
      setQrDarazData(u2);
    } catch {
      // ignore QR errors
    }
  }, []);

  const loadAll = useCallback(async () => {
    setLoading(true);
    try {
      const [invRes, salesRes] = await Promise.all([
        fetchInventoryProducts(),
        fetchSalesData(),
      ]);
      setProducts(invRes.products);
      setAllSales(salesRes.sales);
      setFromGas(salesRes.fromGas);
      setLineItems((prev) => {
        if (prev.length === 0 && salesRes.next_bill_no) {
          setBillNo(String(salesRes.next_bill_no));
        }
        return prev;
      });
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to load sales');
    } finally {
      setLoading(false);
    }
  }, [showToast]);

  useEffect(() => {
    void regenerateQrCodes();
    void loadAll();
  }, [regenerateQrCodes, loadAll]);

  const triggerPrint = useCallback(() => {
    document.body.classList.add('admin-printing');
    const cleanup = () => document.body.classList.remove('admin-printing');
    window.addEventListener('afterprint', cleanup, { once: true });
    window.setTimeout(() => {
      window.print();
      window.setTimeout(cleanup, 1200);
    }, 60);
  }, []);

  const applyPaymentMode = useCallback(
    (mode: PaymentMode, isUserClick: boolean, platOverride?: string) => {
      setPaymentMode(mode);
      if (isUserClick) setPaymentModeManual(true);
      if (mode === 'Receivable') {
        setSettleDate('');
        if (!partyName.trim()) {
          const p = platOverride ?? platform;
          setPartyName(custName.trim() || (p === 'Daraz' ? 'Daraz' : ''));
        }
      } else {
        setSettleDate((prev) => prev || soldDate || todayIso());
      }
    },
    [custName, partyName, platform, soldDate]
  );

  const handlePlatformChange = (nextPlat: string) => {
    setPlatform(nextPlat);
    if (!paymentModeManual) {
      if (nextPlat === 'Office') applyPaymentMode('Cash', false, nextPlat);
      else if (nextPlat === 'Daraz') applyPaymentMode('Receivable', false, nextPlat);
      else applyPaymentMode('Bank', false, nextPlat);
    }
  };

  const handleResetForm = useCallback(() => {
    const maxBill = allSales.reduce(
      (m, s) => Math.max(m, Number(s.bill_no) || 0),
      0
    );
    setLoadedOriginalRows([]);
    setBillNo(String(maxBill + 1));
    setSoldDate(todayIso());
    setCustName('');
    setCustMobile('');
    setCustAddress('');
    setCustPan('');
    setDarazCode('');
    setPaymentRef('');
    setPartyName('');
    setPaymentModeManual(false);
    setPartyNameEdited(false);
    setLineItems([]);
    if (platform === 'Office') applyPaymentMode('Cash', false);
    else if (platform === 'Daraz') applyPaymentMode('Receivable', false);
    else applyPaymentMode('Bank', false);
  }, [allSales, applyPaymentMode, platform]);

  const existingBillRows = useMemo(() => {
    const bNum = Number(billNo) || 0;
    if (bNum > 0) return allSales.filter((s) => Number(s.bill_no) === bNum);
    if (loadedOriginalRows.length > 0) {
      return allSales.filter((s) => loadedOriginalRows.includes(s.row));
    }
    return [];
  }, [allSales, billNo, loadedOriginalRows]);

  const isExisting = existingBillRows.length > 0;
  const activeBillLabel =
    (Number(billNo) || 0) > 0
      ? `Bill #${billNo}`
      : `Row #${loadedOriginalRows[0] || '?'}`;

  const filteredPickerProducts = useMemo(() => {
    const q = productSearch.trim().toLowerCase();
    if (!q) return products;
    return products.filter(
      (p) =>
        p.code.toLowerCase().includes(q) ||
        p.name.toLowerCase().includes(q) ||
        p.group.toLowerCase().includes(q) ||
        p.daraz_name.toLowerCase().includes(q)
    );
  }, [products, productSearch]);

  const filteredSalesHistory = useMemo(() => {
    const q = historySearch.trim().toLowerCase();
    const list = q
      ? allSales.filter(
          (s) =>
            String(s.bill_no).toLowerCase().includes(q) ||
            s.code.toLowerCase().includes(q) ||
            s.name.toLowerCase().includes(q) ||
            s.customer_name.toLowerCase().includes(q) ||
            s.platform.toLowerCase().includes(q)
        )
      : allSales;
    return list.slice(0, 60);
  }, [allSales, historySearch]);

  const loadBillToPreview = (
    targetBillNo: number | string,
    rowNum: number,
    printNow: boolean
  ) => {
    const bNum = Number(targetBillNo) || 0;
    const matched =
      bNum > 0
        ? allSales.filter((s) => Number(s.bill_no) === bNum)
        : allSales.filter((s) => s.row === Number(rowNum));
    if (!matched.length) return;

    setLoadedOriginalRows(matched.map((m) => m.row).sort((a, b) => a - b));
    const first = matched[0];
    setBillNo(String(first.bill_no ?? ''));
    if (first.sold_date) setSoldDate(first.sold_date);
    setSettleDate(first.settle_date || '');
    if (first.platform) setPlatform(first.platform);
    setDarazCode(first.daraz_code || '');
    setCustName(first.customer_name || '');
    setCustMobile(first.mobile_no || '');
    setCustAddress(first.customer_address || '');
    setCustPan(first.pan_vat || '');

    let mode = first.payment_mode || '';
    if (!['Cash', 'Bank', 'Receivable'].includes(mode)) {
      if (!first.settle_date) mode = 'Receivable';
      else if ((first.platform || '').toLowerCase() === 'office') mode = 'Cash';
      else mode = 'Bank';
    }
    const pDetails = String(first.party_details || '');
    const parsedParty =
      (pDetails ? pDetails.split(' | ')[0] : '') || first.customer_name || '';
    setPartyName(parsedParty);
    setPartyNameEdited(Boolean(parsedParty));
    setPaymentMode(mode as PaymentMode);
    setPaymentModeManual(false);

    setLineItems(
      matched.map((m) => {
        const prod = products.find((p) => p.code === m.code);
        const unit =
          m.daraz || (m.qty ? Math.round((m.sp / m.qty) * 100) / 100 : m.sp);
        return {
          code: m.code,
          name:
            prod && (prod.daraz_name || prod.name)
              ? prod.daraz_name || prod.name
              : m.name,
          shortName: m.name,
          qty: m.qty || 1,
          unitPrice: unit,
          cp: m.cp || 0,
          sp: m.sp || unit,
        };
      })
    );

    if (printNow) {
      showToast(`Reprinting Bill #${targetBillNo} (not re-saved)`);
      triggerPrint();
    } else {
      showToast(`Loaded Bill #${targetBillNo} for editing (updates in place)`);
    }
  };

  const handleAddPickedProduct = () => {
    if (!selectedCode) {
      showToast('Please select a product from the dropdown');
      return;
    }
    const prod = products.find((p) => p.code === selectedCode);
    if (!prod) return;
    const unit = Number(prod.daraz_sp) || Number(prod.price) || 0;
    const cp = Number(prod.cost) || 0;
    setLineItems((prev) => [
      ...prev,
      {
        code: prod.code,
        name: prod.daraz_name || prod.name || prod.code,
        shortName: prod.group || prod.name || prod.code,
        qty: 1,
        unitPrice: unit,
        cp,
        sp: unit,
      },
    ]);
    setSelectedCode('');
  };

  const handleAddBlankLine = () => {
    setLineItems((prev) => [
      ...prev,
      { code: '', name: '', shortName: '', qty: 1, unitPrice: 0, cp: 0, sp: 0 },
    ]);
  };

  const updateLine = (
    idx: number,
    field: keyof SaleLineDraft,
    val: string | number
  ) => {
    setLineItems((prev) =>
      prev.map((it, i) => {
        if (i !== idx) return it;
        if (field === 'qty' || field === 'unitPrice') {
          const num = Number(val) || 0;
          const next = { ...it, [field]: num };
          next.sp = next.qty * next.unitPrice;
          return next;
        }
        if (field === 'sp' || field === 'cp') {
          return { ...it, [field]: Number(val) || 0 };
        }
        return { ...it, [field]: String(val) };
      })
    );
  };

  const removeLine = (idx: number) => {
    setLineItems((prev) => prev.filter((_, i) => i !== idx));
  };

  const totals = useMemo(() => {
    let invoiceTotal = 0;
    let totalCp = 0;
    let totalSp = 0;
    for (const it of lineItems) {
      const qty = Number(it.qty) || 0;
      const actualSp = Number(it.sp) || 0;
      invoiceTotal += actualSp;
      totalCp += (Number(it.cp) || 0) * qty;
      totalSp += actualSp;
    }
    return {
      invoiceTotal,
      totalCp,
      totalSp,
      profit: totalSp - totalCp,
    };
  }, [lineItems]);

  const effectiveParty =
    partyName.trim() ||
    custName.trim() ||
    (platform === 'Daraz' ? 'Daraz' : '');

  const partyDetailsSummary = useMemo(() => {
    const parts = [
      custMobile.trim() ? `Mob: ${custMobile.trim()}` : '',
      custAddress.trim(),
      custPan.trim() ? `PAN: ${custPan.trim()}` : '',
      paymentRef.trim() || darazCode.trim(),
    ].filter(Boolean);
    return parts.length
      ? `Saved to Sheet & JV: ${effectiveParty || '(Enter party name)'} | ${parts.join(' | ')}`
      : 'Customer Mobile, Address, and PAN/VAT entered above are saved as Party Details.';
  }, [custAddress, custMobile, custPan, darazCode, effectiveParty, paymentRef]);

  const jvDebitAcct =
    paymentMode === 'Cash'
      ? 'Cash in Hand'
      : paymentMode === 'Bank'
        ? 'Bank Account'
        : `Accounts Receivable — ${effectiveParty || '(Enter Party Name)'}`;

  const handleSaveSale = async (andPrint: boolean) => {
    if (!getGasConfig().url) {
      showToast('Configure Apps Script URL in ⚙ QR & Sheet Setup to save sales');
      setSetupOpen(true);
      return;
    }
    if (!lineItems.length) {
      window.alert('Please add at least one item.');
      return;
    }
    const partyForPost = partyName.trim() || custName.trim();
    if (paymentMode === 'Receivable' && !partyForPost) {
      window.alert('Please enter the Receivable Party Name (or Customer Name) before posting.');
      return;
    }
    const billNumParsed = billNo.trim() === '' ? 0 : Number(billNo);
    setSaving(true);
    showToast(
      isExisting
        ? 'Updating bill & Auto JV in place...'
        : 'Saving sale & posting Auto JV...'
    );
    try {
      const out = await postGasAction<{
        bill_no?: number;
        jv_no?: number;
        updated?: boolean;
        debit_account?: string;
        start_row?: number;
        count?: number;
      }>({
        action: 'add_sale',
        bill_no: billNumParsed,
        original_rows: loadedOriginalRows,
        sold_date: soldDate,
        settle_date: settleDate,
        payment_mode: paymentMode,
        party_name: partyForPost,
        payment_ref: paymentRef.trim(),
        platform,
        daraz_code: darazCode.trim(),
        customer_name: custName.trim(),
        customer_address: custAddress.trim(),
        pan_vat: custPan.trim(),
        mobile_no: custMobile.trim(),
        items: lineItems.map((it) => ({
          code: it.code,
          name: it.shortName || it.name,
          qty: it.qty,
          daraz: it.unitPrice,
          cp: it.cp,
          sp: it.sp,
        })),
      });
      if (!out.ok) throw new Error(out.error || 'Failed to save sale');

      const acctInfo = out.debit_account ? ` → ${out.debit_account}` : '';
      const verb = out.updated ? 'Updated' : 'Saved';
      showToast(
        `${verb} Bill #${out.bill_no}${out.jv_no ? ` & Auto JV-${out.jv_no}` : ''}${acctInfo}`
      );
      if (out.bill_no !== undefined) setBillNo(String(out.bill_no));
      const startRow = Number(out.start_row) || 2;
      const cnt = Number(out.count) || 1;
      setLoadedOriginalRows(Array.from({ length: cnt }, (_, idx) => startRow + idx));
      await loadAll();
      if (andPrint) {
        triggerPrint();
      } else if (!out.updated) {
        handleResetForm();
      }
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Save failed');
    } finally {
      setSaving(false);
    }
  };

  return (
    <section aria-label="Sales & A4 Bill Printer" className="mt-6 space-y-5">
      {/* Top Toolbar */}
      <div className="admin-no-print flex flex-col gap-3 rounded-2xl border border-[#E6DFD6] bg-white p-4 shadow-xs sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="font-display text-lg font-semibold text-[#181314]">
              Sales Entry &amp; A4 Bill Printer
            </h2>
            <span
              className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                fromGas
                  ? 'bg-[#ECFDF5] text-[#047857]'
                  : 'bg-[#FFFBEB] text-[#B45309]'
              }`}
            >
              {fromGas ? 'Live Apps Script' : 'CSV Preview'}
            </span>
          </div>
          <p className="mt-0.5 text-xs text-[#61585A]">
            Records to the Google Sheet <code>Sold</code> tab and posts automatic double-entry Auto JVs to <code>Journal</code>.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <a
            href={`${SHEET_BASE_URL}?gid=${SOLD_GID}#gid=${SOLD_GID}`}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-[#A7F3D0] bg-[#ECFDF5] px-3 text-xs font-semibold text-[#047857] hover:bg-[#D1FAE5]"
          >
            <ExternalLink className="h-3.5 w-3.5" />
            <span>Open Sold Sheet</span>
          </a>

          <a
            href="/sujan-store-inventory/sales.html"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-[#E6DFD6] bg-white px-3 text-xs font-semibold text-[#61585A] hover:text-[#181314]"
          >
            <ExternalLink className="h-3.5 w-3.5" />
            <span>Standalone View</span>
          </a>

          <button
            type="button"
            onClick={() => void loadAll()}
            className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-[#E6DFD6] bg-white px-3 text-xs font-semibold text-[#181314] hover:border-[#6B182C]"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
            <span>Refresh</span>
          </button>

          <button
            type="button"
            onClick={() => setSetupOpen(true)}
            className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-[#E6DFD6] bg-[#FAF8F5] px-3 text-xs font-semibold text-[#181314] hover:border-[#6B182C]"
          >
            <Settings className="h-3.5 w-3.5" />
            <span>QR &amp; Setup</span>
          </button>

          <button
            type="button"
            onClick={triggerPrint}
            className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-[#4B0E1E] px-4 text-xs font-semibold text-[#E6C97E] hover:bg-[#2E0812]"
          >
            <Printer className="h-3.5 w-3.5" />
            <span>Print / Save PDF</span>
          </button>
        </div>
      </div>

      {/* Main Split Grid */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1.08fr)_minmax(0,0.92fr)] xl:grid-cols-[minmax(0,640px)_minmax(0,1fr)] items-start">
        {/* Left Column: Entry Form */}
        <div className="admin-no-print min-w-0 space-y-5">
          <div className="rounded-2xl border border-[#E6DFD6] bg-white p-4 sm:p-5 shadow-xs space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#EFEAE2] pb-3">
              <h3 className="text-sm font-bold text-[#181314]">
                {isExisting
                  ? `Edit Existing ${activeBillLabel} (Updates Sold & Journal in Place)`
                  : 'New Sale Entry (Records to Sold Tab)'}
              </h3>
            </div>

            {isExisting && (
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#FCD34D] bg-[#FFFBEB] px-3 py-2.5 text-xs text-[#92400E]">
                <span>
                  ✏️ Viewing / Editing <strong>{activeBillLabel}</strong> — Use{' '}
                  <strong>Reprint Only</strong> to print without saving, or{' '}
                  <strong>Update</strong> to overwrite in place.
                </span>
                <button
                  type="button"
                  onClick={handleResetForm}
                  className="rounded-lg border border-[#F59E0B] bg-white px-2.5 py-1 text-[11px] font-semibold text-[#92400E] hover:bg-[#FEF3C7]"
                >
                  + Switch to New Bill
                </button>
              </div>
            )}

            <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
              <div>
                <label className="block text-[11px] font-semibold text-[#61585A]">
                  Bill / Invoice No
                </label>
                <input
                  type="number"
                  value={billNo}
                  onChange={(e) => {
                    setLoadedOriginalRows([]);
                    setBillNo(e.target.value);
                  }}
                  className="mt-1 h-9 w-full rounded-lg border border-[#E6DFD6] bg-[#FAF8F5] px-2.5 text-base sm:text-xs"
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-[#61585A]">
                  Sold Date
                </label>
                <input
                  type="date"
                  value={soldDate}
                  onChange={(e) => setSoldDate(e.target.value)}
                  className="mt-1 h-9 w-full rounded-lg border border-[#E6DFD6] bg-[#FAF8F5] px-2.5 text-base sm:text-xs"
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-[#61585A]">
                  Sold Platform
                </label>
                <select
                  value={platform}
                  onChange={(e) => handlePlatformChange(e.target.value)}
                  className="mt-1 h-9 w-full rounded-lg border border-[#E6DFD6] bg-[#FAF8F5] px-2.5 text-base sm:text-xs"
                >
                  <option value="Daraz">Daraz</option>
                  <option value="Insta">Insta</option>
                  <option value="Office">Office</option>
                  <option value="WhatsApp">WhatsApp</option>
                  <option value="Facebook">Facebook</option>
                  <option value="Other">Other</option>
                </select>
              </div>
              <div>
                <label
                  className="block text-[11px] font-semibold text-[#61585A]"
                  title="Leave blank if Receivable"
                >
                  Settle Date
                </label>
                <input
                  type="date"
                  value={settleDate}
                  title="Blank = Receivable"
                  onChange={(e) => setSettleDate(e.target.value)}
                  className="mt-1 h-9 w-full rounded-lg border border-[#E6DFD6] bg-[#FAF8F5] px-2.5 text-base sm:text-xs"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
              <div>
                <label className="block text-[11px] font-semibold text-[#61585A]">
                  Invoice To (Customer Name)
                </label>
                <input
                  type="text"
                  value={custName}
                  onChange={(e) => {
                    const v = e.target.value;
                    setCustName(v);
                    if (!partyNameEdited) setPartyName(v);
                  }}
                  placeholder="e.g. Neha Kumari Ray"
                  className="mt-1 h-9 w-full rounded-lg border border-[#E6DFD6] bg-[#FAF8F5] px-2.5 text-base sm:text-xs"
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-[#61585A]">
                  Customer Mobile No
                </label>
                <input
                  type="tel"
                  value={custMobile}
                  onChange={(e) => setCustMobile(e.target.value)}
                  placeholder="e.g. 98XXXXXXXX"
                  className="mt-1 h-9 w-full rounded-lg border border-[#E6DFD6] bg-[#FAF8F5] px-2.5 text-base sm:text-xs"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
              <div>
                <label className="block text-[11px] font-semibold text-[#61585A]">
                  Customer Address
                </label>
                <input
                  type="text"
                  value={custAddress}
                  onChange={(e) => setCustAddress(e.target.value)}
                  placeholder="Kalanki, Kathmandu"
                  className="mt-1 h-9 w-full rounded-lg border border-[#E6DFD6] bg-[#FAF8F5] px-2.5 text-base sm:text-xs"
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-[#61585A]">
                  PAN/VAT (optional)
                </label>
                <input
                  type="text"
                  value={custPan}
                  onChange={(e) => setCustPan(e.target.value)}
                  placeholder="601234567"
                  className="mt-1 h-9 w-full rounded-lg border border-[#E6DFD6] bg-[#FAF8F5] px-2.5 text-base sm:text-xs"
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-[#61585A]">
                  Daraz Code
                </label>
                <input
                  type="text"
                  value={darazCode}
                  onChange={(e) => setDarazCode(e.target.value)}
                  placeholder="NPDZR7..."
                  className="mt-1 h-9 w-full rounded-lg border border-[#E6DFD6] bg-[#FAF8F5] px-2.5 text-base sm:text-xs"
                />
              </div>
            </div>

            {/* Payment Mode & Auto-JV Party */}
            <div className="rounded-xl border border-[#E6DFD6] bg-[#FAF8F5] p-3 space-y-2.5">
              <div className="text-[11px] font-bold text-[#61585A]">
                Payment Mode (Posts Auto JV to Google Sheet)
              </div>
              <div className="grid grid-cols-3 gap-1.5">
                {(
                  [
                    ['Cash', '💵 Cash'],
                    ['Bank', '🏦 Bank / QR'],
                    ['Receivable', '🧾 Receivable'],
                  ] as const
                ).map(([mode, label]) => (
                  <button
                    key={mode}
                    type="button"
                    onClick={() => applyPaymentMode(mode, true)}
                    className={`h-9 rounded-lg border text-xs font-semibold transition-colors ${
                      paymentMode === mode
                        ? 'border-[#6B182C] bg-[#6B182C] text-white'
                        : 'border-[#E6DFD6] bg-white text-[#181314] hover:border-[#6B182C]'
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-[#61585A]">
                  Payment / Bank / Due Note (optional)
                </label>
                <input
                  type="text"
                  value={paymentRef}
                  onChange={(e) => setPaymentRef(e.target.value)}
                  placeholder="e.g. Fonepay / Siddhartha Bank / Cash / Due 7 days"
                  className="mt-1 h-9 w-full rounded-lg border border-[#E6DFD6] bg-white px-2.5 text-base sm:text-xs"
                />
              </div>

              {paymentMode === 'Receivable' && (
                <div className="rounded-lg border border-[#FCD34D] bg-[#FFFBEB] p-2.5 space-y-1.5">
                  <div className="flex items-end gap-2">
                    <div className="flex-1">
                      <label className="block text-[11px] font-semibold text-[#92400E]">
                        Receivable Party Name *
                      </label>
                      <input
                        type="text"
                        value={partyName}
                        onChange={(e) => {
                          setPartyName(e.target.value);
                          setPartyNameEdited(Boolean(e.target.value.trim()));
                        }}
                        placeholder="Customer / Party Name or Daraz"
                        className="mt-1 h-9 w-full rounded-lg border border-[#F59E0B]/50 bg-white px-2.5 text-base sm:text-xs"
                      />
                    </div>
                    {platform === 'Daraz' && (
                      <button
                        type="button"
                        onClick={() => {
                          setPartyName('Daraz');
                          setPartyNameEdited(true);
                        }}
                        className="h-9 rounded-lg border border-[#F59E0B] bg-white px-2.5 text-[11px] font-semibold text-[#92400E] hover:bg-[#FEF3C7] shrink-0"
                      >
                        Use &quot;Daraz&quot;
                      </button>
                    )}
                  </div>
                  <p className="text-[11px] text-[#78350F]">{partyDetailsSummary}</p>
                </div>
              )}
            </div>

            {/* Product Picker */}
            <div className="space-y-2 rounded-xl border border-[#E6DFD6] bg-[#FAF8F5] p-3">
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-[170px_minmax(0,1fr)]">
                <input
                  type="text"
                  value={productSearch}
                  onChange={(e) => setProductSearch(e.target.value)}
                  placeholder="Filter products..."
                  className="h-9 min-w-0 w-full rounded-lg border border-[#E6DFD6] bg-white px-2.5 text-base sm:text-xs"
                />
                <select
                  value={selectedCode}
                  onChange={(e) => setSelectedCode(e.target.value)}
                  className="h-9 min-w-0 w-full max-w-full truncate rounded-lg border border-[#E6DFD6] bg-white px-2.5 text-base sm:text-xs"
                >
                  <option value="">
                    -- Select Product ({filteredPickerProducts.length}) --
                  </option>
                  {filteredPickerProducts.map((p) => {
                    const rawLbl = p.name || p.group;
                    const shortLbl =
                      rawLbl.length > 52 ? `${rawLbl.slice(0, 52)}…` : rawLbl;
                    return (
                      <option key={`${p.row}-${p.code}`} value={p.code}>
                        {p.code} — {shortLbl} (Rs. {p.daraz_sp || p.price || 0})
                      </option>
                    );
                  })}
                </select>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={handleAddPickedProduct}
                  className="inline-flex h-9 items-center justify-center gap-1 rounded-lg bg-[#6B182C] px-3 text-xs font-semibold text-white hover:bg-[#4D0F1E]"
                >
                  <Plus className="h-3.5 w-3.5" />
                  <span>Add Product</span>
                </button>
                <button
                  type="button"
                  onClick={handleAddBlankLine}
                  className="inline-flex h-9 items-center justify-center gap-1 rounded-lg border border-[#E6DFD6] bg-white px-3 text-xs font-semibold text-[#181314] hover:border-[#6B182C]"
                >
                  <Plus className="h-3.5 w-3.5" />
                  <span>Blank Row</span>
                </button>
              </div>
            </div>

            {/* Line Items Editor (Single row on desktop, stacked card on mobile) */}
            <div className="space-y-2">
              {lineItems.length === 0 ? (
                <div className="rounded-xl border border-dashed border-[#E6DFD6] py-6 text-center text-xs text-[#61585A]">
                  Add a product above to start the bill
                </div>
              ) : (
                lineItems.map((it, idx) => (
                  <div
                    key={idx}
                    className="grid grid-cols-3 gap-2 rounded-xl border border-[#E6DFD6] bg-[#FAF8F5] p-2.5 md:grid-cols-[92px_minmax(0,1fr)_64px_92px_96px_36px] md:items-end"
                  >
                    <div className="col-span-2 md:col-span-1">
                      <label className="block text-[10px] font-semibold text-[#61585A]">
                        Code
                      </label>
                      <input
                        type="text"
                        value={it.code}
                        onChange={(e) => updateLine(idx, 'code', e.target.value)}
                        placeholder="Code"
                        className="mt-0.5 h-8 w-full rounded-lg border border-[#E6DFD6] bg-white px-2 text-base md:text-xs font-semibold"
                      />
                    </div>

                    <div className="flex items-end justify-end md:order-last">
                      <button
                        type="button"
                        onClick={() => removeLine(idx)}
                        className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[#FECACA] bg-white text-[#B91C1C] hover:bg-[#FEF2F2]"
                        aria-label="Remove item line"
                      >
                        <X className="h-3.5 w-3.5" />
                      </button>
                    </div>

                    <div className="col-span-3 md:col-span-1">
                      <label className="block text-[10px] font-semibold text-[#61585A]">
                        Item Name (on Bill)
                      </label>
                      <input
                        type="text"
                        value={it.name}
                        onChange={(e) => updateLine(idx, 'name', e.target.value)}
                        placeholder="Item Name (on Bill)"
                        className="mt-0.5 h-8 w-full rounded-lg border border-[#E6DFD6] bg-white px-2 text-base md:text-xs"
                      />
                    </div>

                    <div>
                      <label className="block text-[10px] font-semibold text-[#61585A]">
                        Qty
                      </label>
                      <input
                        type="number"
                        min={1}
                        value={it.qty}
                        onChange={(e) => updateLine(idx, 'qty', e.target.value)}
                        className="mt-0.5 h-8 w-full rounded-lg border border-[#E6DFD6] bg-white px-2 text-base md:text-xs tabular-nums"
                      />
                    </div>

                    <div>
                      <label className="block text-[10px] font-semibold text-[#61585A]">
                        Unit Rs
                      </label>
                      <input
                        type="number"
                        value={it.unitPrice}
                        onChange={(e) => updateLine(idx, 'unitPrice', e.target.value)}
                        className="mt-0.5 h-8 w-full rounded-lg border border-[#E6DFD6] bg-white px-2 text-base md:text-xs tabular-nums"
                      />
                    </div>

                    <div>
                      <label className="block text-[10px] font-semibold text-[#61585A]">
                        Actual SP
                      </label>
                      <input
                        type="number"
                        value={it.sp}
                        onChange={(e) => updateLine(idx, 'sp', e.target.value)}
                        className="mt-0.5 h-8 w-full rounded-lg border border-[#E6DFD6] bg-white px-2 text-base md:text-xs tabular-nums"
                      />
                    </div>
                  </div>
                ))
              )}
            </div>

            {/* Live Auto-JV Preview */}
            <div className="rounded-xl border border-[#DDD6FE] bg-[#F5F3FF] px-3 py-2.5 text-xs text-[#4C1D95] space-y-1">
              <div className="font-bold">
                📒 Auto-JV Preview ({paymentMode}):
              </div>
              {lineItems.length === 0 ? (
                <div>
                  Debit <strong>{jvDebitAcct}</strong> — Add items above to preview amounts.
                </div>
              ) : (
                <div className="flex flex-wrap gap-x-3 gap-y-1 tabular-nums">
                  <span>
                    <strong className="text-[#1D4ED8]">Dr.</strong>{' '}
                    <strong>{jvDebitAcct}</strong>: Rs. {totals.totalSp.toFixed(2)}
                  </span>
                  <span>
                    <strong className="text-[#047857]">Cr.</strong> Cost Payable (CP): Rs.{' '}
                    {totals.totalCp.toFixed(2)}
                  </span>
                  <span>
                    <strong className={totals.profit >= 0 ? 'text-[#047857]' : 'text-[#B91C1C]'}>
                      {totals.profit >= 0 ? 'Cr.' : 'Dr.'}
                    </strong>{' '}
                    Sales Profit: Rs. {Math.abs(totals.profit).toFixed(2)}
                  </span>
                </div>
              )}
            </div>

            {/* Action Buttons */}
            <div className="grid grid-cols-2 gap-2 pt-1">
              <button
                type="button"
                onClick={handleResetForm}
                className="inline-flex h-9 items-center justify-center gap-1.5 rounded-xl border border-[#E6DFD6] bg-white px-3 text-xs font-semibold text-[#181314] hover:border-[#6B182C]"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                <span>New Blank Bill</span>
              </button>

              <button
                type="button"
                onClick={triggerPrint}
                className="inline-flex h-9 items-center justify-center gap-1.5 rounded-xl border border-[#181314] bg-white px-3 text-xs font-semibold text-[#181314] hover:bg-[#FAF8F5]"
              >
                <Printer className="h-3.5 w-3.5" />
                <span>Print Only (No Save)</span>
              </button>

              <button
                type="button"
                disabled={saving}
                onClick={() => void handleSaveSale(false)}
                className="inline-flex h-10 items-center justify-center gap-1.5 rounded-xl bg-[#1B8A4B] px-3 text-xs font-semibold text-white hover:bg-[#146C3A] disabled:opacity-60"
              >
                <Save className="h-3.5 w-3.5" />
                <span>
                  {isExisting ? `Update ${activeBillLabel}` : 'Save to Sold Tab'}
                </span>
              </button>

              <button
                type="button"
                disabled={saving}
                onClick={() => void handleSaveSale(true)}
                className="inline-flex h-10 items-center justify-center gap-1.5 rounded-xl bg-[#6B182C] px-3 text-xs font-semibold text-white hover:bg-[#4D0F1E] disabled:opacity-60"
              >
                <Printer className="h-3.5 w-3.5" />
                <span>
                  {isExisting ? 'Update & Print' : 'Save & Print Bill'}
                </span>
              </button>
            </div>
          </div>
        </div>

        {/* Right Column: Sticky Live Printable A4 Invoice */}
        <div className="admin-print-col min-w-0 lg:sticky lg:top-20">
          <div
            id="admin-print-area"
            className="rounded-2xl border border-[#E6DFD6] bg-white p-5 sm:p-8 shadow-sm text-[#181314] flex flex-col min-h-[680px]"
          >
          <div className="flex flex-col gap-4 border-b-[2.5px] border-[#B8860B] pb-4 sm:flex-row sm:items-start sm:justify-between">
            <div className="flex items-center gap-3.5">
              <img
                src="/logo.png"
                alt="New Sujan Store"
                className="h-16 w-16 shrink-0 rounded-xl border border-[#E6DFD6] bg-white object-contain p-1"
              />
              <div>
                <h1 className="font-display text-xl sm:text-2xl font-extrabold tracking-wide text-[#B8860B]">
                  NEW SUJAN STORE
                </h1>
                <div className="mt-1 text-xs leading-relaxed text-[#475569]">
                  <strong>PAN NO:</strong> 112198408
                  <br />
                  <strong>Address:</strong> Chamati, Kathmandu, Nepal
                  <br />
                  <strong>Phone:</strong> 9851237839 &nbsp;|&nbsp;{' '}
                  <strong>Mail:</strong> sujan.store.np@gmail.com
                </div>
              </div>
            </div>

            <div className="text-left sm:text-right text-xs leading-relaxed">
              <div className="text-lg font-extrabold tracking-widest text-[#181314]">
                INVOICE
              </div>
              <div>
                <strong>Invoice No:</strong> {billNo || '-'}
              </div>
              <div>
                <strong>Invoice Date:</strong> {soldDate || '-'}
              </div>
              <div>
                <strong>Payment:</strong>{' '}
                {paymentMode === 'Receivable' ? 'Credit / Receivable' : paymentMode}
              </div>
            </div>
          </div>

          <div className="mt-4 rounded-xl border border-[#E2E8F0] bg-[#FAF8F5] px-4 py-3 text-xs leading-relaxed">
            <div>
              <strong>Invoice To:</strong> {custName.trim() || 'Walk-in Customer'}
            </div>
            {custMobile.trim() && (
              <div>
                <strong>Mobile No:</strong> {custMobile.trim()}
              </div>
            )}
            <div>
              <strong>Address:</strong> {custAddress.trim() || 'Kathmandu, Nepal'}
            </div>
            {custPan.trim() && (
              <div>
                <strong>PAN / VAT No:</strong> {custPan.trim()}
              </div>
            )}
          </div>

          <div className="mt-4 overflow-x-auto">
            <table className="w-full border-collapse text-xs">
              <thead>
                <tr className="bg-[#FEF9E7] text-[#181314]">
                  <th className="w-11 border border-[#CBD5E1] px-2.5 py-2 text-left">
                    SN
                  </th>
                  <th className="border border-[#CBD5E1] px-2.5 py-2 text-left">
                    Item Name
                  </th>
                  <th className="w-16 border border-[#CBD5E1] px-2.5 py-2 text-right">
                    Qty
                  </th>
                  <th className="w-28 border border-[#CBD5E1] px-2.5 py-2 text-right">
                    Price/Unit (Rs)
                  </th>
                  <th className="w-28 border border-[#CBD5E1] px-2.5 py-2 text-right">
                    Amount (Rs)
                  </th>
                </tr>
              </thead>
              <tbody>
                {lineItems.length === 0 ? (
                  <tr>
                    <td
                      colSpan={5}
                      className="border border-[#CBD5E1] px-3 py-6 text-center text-[#64748B]"
                    >
                      No items added
                    </td>
                  </tr>
                ) : (
                  <>
                    {lineItems.map((it, i) => {
                      const qty = Number(it.qty) || 0;
                      const amt = Number(it.sp) || 0;
                      const billedUnit =
                        qty > 0 ? Math.round((amt / qty) * 100) / 100 : amt;
                      return (
                        <tr key={i}>
                          <td className="border border-[#CBD5E1] px-2.5 py-2">{i + 1}</td>
                          <td className="border border-[#CBD5E1] px-2.5 py-2">
                            {it.name || it.code || '-'}
                          </td>
                          <td className="border border-[#CBD5E1] px-2.5 py-2 text-right tabular-nums">
                            {it.qty}
                          </td>
                          <td className="border border-[#CBD5E1] px-2.5 py-2 text-right tabular-nums">
                            {billedUnit}
                          </td>
                          <td className="border border-[#CBD5E1] px-2.5 py-2 text-right tabular-nums">
                            {amt}
                          </td>
                        </tr>
                      );
                    })}
                    <tr className="bg-[#FEF9E7] font-bold">
                      <td
                        colSpan={4}
                        className="border border-[#CBD5E1] px-2.5 py-2 text-right"
                      >
                        Total (Rs)
                      </td>
                      <td className="border border-[#CBD5E1] px-2.5 py-2 text-right tabular-nums">
                        {totals.invoiceTotal}
                      </td>
                    </tr>
                  </>
                )}
              </tbody>
            </table>
          </div>

          <div className="mt-3 text-xs text-[#334155]">
            <strong>Invoice Amount in Words:</strong> {numberToWords(totals.invoiceTotal)}
          </div>

          <div className="mt-auto flex flex-col gap-5 border-t border-dashed border-[#CBD5E1] pt-6 sm:flex-row sm:items-end sm:justify-between">
            <div className="flex flex-wrap gap-3">
              <div className="flex flex-col items-center rounded-xl border-[1.5px] border-[#C9A24D] bg-[#FFFDF5] p-2 text-center">
                {qrLinksData ? (
                  <img
                    src={qrLinksData}
                    alt="Links & Catalog QR"
                    className="h-20 w-20 object-contain"
                  />
                ) : (
                  <div className="h-20 w-20 bg-white" />
                )}
                <div className="mt-1 text-[10px] font-bold tracking-wide text-[#92400E]">
                  LINKS &amp; CATALOG
                </div>
              </div>

              <div className="flex flex-col items-center rounded-xl border border-[#CBD5E1] bg-white p-2 text-center">
                {qrDarazData ? (
                  <img
                    src={qrDarazData}
                    alt="Daraz Store QR"
                    className="h-20 w-20 object-contain"
                  />
                ) : (
                  <div className="h-20 w-20 bg-white" />
                )}
                <div className="mt-1 text-[10px] font-bold tracking-wide text-[#334155]">
                  DARAZ STORE
                </div>
              </div>
            </div>

            <div className="min-w-[170px] text-center">
              <div className="h-11" />
              <div className="border-t border-[#475569] pt-1 text-xs font-semibold text-[#334155]">
                Authorized Signatory
              </div>
            </div>
          </div>

          <p className="mt-3 text-center text-[11px] text-[#64748B]">
            Thank you for your business! • Free delivery inside Kathmandu Valley
          </p>
          </div>
        </div>
      </div>

      {/* Full-Width Recent Sales History */}
      <div className="admin-no-print rounded-2xl border border-[#E6DFD6] bg-white p-4 sm:p-5 shadow-xs space-y-3">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h3 className="text-sm font-bold text-[#181314]">
              Recent Sales (<code>Sold</code> Tab)
            </h3>
            <p className="text-xs text-[#61585A]">
              Showing latest {filteredSalesHistory.length} recorded sale lines — click{' '}
              <strong>Edit</strong> to update in place or <strong>Reprint</strong> without saving.
            </p>
          </div>
          <div className="relative w-full sm:max-w-[260px]">
            <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#61585A]" />
            <input
              type="search"
              value={historySearch}
              onChange={(e) => setHistorySearch(e.target.value)}
              placeholder="Search bill, code, item, party..."
              className="h-9 w-full rounded-lg border border-[#E6DFD6] bg-[#FAF8F5] pl-8 pr-2.5 text-base sm:text-xs"
            />
          </div>
        </div>

        <div className="max-h-96 overflow-auto">
          <table className="w-full border-collapse text-left text-xs">
            <thead>
              <tr className="sticky top-0 border-b border-[#E6DFD6] bg-[#FAF8F5] text-[11px] font-semibold text-[#61585A]">
                <th className="px-2.5 py-2">Bill</th>
                <th className="px-2.5 py-2">Date</th>
                <th className="px-2.5 py-2">Code</th>
                <th className="px-2.5 py-2">Item</th>
                <th className="px-2.5 py-2">Customer / Party</th>
                <th className="px-2.5 py-2 text-right">Qty</th>
                <th className="px-2.5 py-2 text-right">Actual SP</th>
                <th className="px-2.5 py-2">Mode</th>
                <th className="px-2.5 py-2">Platform</th>
                <th className="px-2.5 py-2 text-right">Actions</th>
              </tr>
            </thead>
            <tbody>
              {filteredSalesHistory.length === 0 ? (
                <tr>
                  <td colSpan={10} className="py-8 text-center text-[#61585A]">
                    No sales recorded yet.
                  </td>
                </tr>
              ) : (
                filteredSalesHistory.map((s) => {
                  const partyLabel =
                    s.customer_name ||
                    (s.party_details ? s.party_details.split(' | ')[0] : '') ||
                    '—';
                  const modeLabel =
                    s.payment_mode || (s.settle_date ? 'Settled' : 'Receivable');
                  return (
                    <tr key={s.row} className="border-b border-[#EFEAE2] hover:bg-[#FAF8F5]">
                      <td className="px-2.5 py-2 font-bold tabular-nums whitespace-nowrap">
                        #{s.bill_no}
                      </td>
                      <td className="px-2.5 py-2 whitespace-nowrap tabular-nums">
                        {s.sold_date}
                      </td>
                      <td className="px-2.5 py-2 whitespace-nowrap font-medium tabular-nums">
                        {s.code || '—'}
                      </td>
                      <td className="px-2.5 py-2 max-w-[200px] truncate" title={s.name}>
                        {s.name}
                      </td>
                      <td
                        className="px-2.5 py-2 max-w-[160px] truncate text-[#61585A]"
                        title={partyLabel}
                      >
                        {partyLabel}
                      </td>
                      <td className="px-2.5 py-2 text-right tabular-nums">{s.qty}</td>
                      <td className="px-2.5 py-2 text-right tabular-nums font-semibold">
                        {s.sp}
                      </td>
                      <td className="px-2.5 py-2 whitespace-nowrap">{modeLabel}</td>
                      <td className="px-2.5 py-2 whitespace-nowrap">{s.platform}</td>
                      <td className="px-2.5 py-2 text-right whitespace-nowrap space-x-1.5">
                        <button
                          type="button"
                          onClick={() => loadBillToPreview(s.bill_no, s.row, false)}
                          title="Load into editor (updates in place)"
                          className="inline-flex items-center gap-1 rounded-md border border-[#E6DFD6] bg-white px-2.5 py-1 text-[11px] font-semibold text-[#181314] hover:border-[#6B182C]"
                        >
                          <Pencil className="h-3 w-3" />
                          <span>Edit</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => loadBillToPreview(s.bill_no, s.row, true)}
                          title="Print without re-saving"
                          className="inline-flex items-center gap-1 rounded-md border border-[#E6DFD6] bg-white px-2.5 py-1 text-[11px] font-semibold text-[#6B182C] hover:border-[#6B182C]"
                        >
                          <Printer className="h-3 w-3" />
                          <span>Reprint</span>
                        </button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      <AdminSetupModal
        open={setupOpen}
        onClose={() => setSetupOpen(false)}
        onSaved={() => {
          void regenerateQrCodes();
          void loadAll();
        }}
        showQrFields
      />

      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="admin-no-print fixed bottom-5 right-5 z-50 rounded-xl bg-[#181314] px-4 py-2.5 text-xs font-semibold text-white shadow-xl"
        >
          {toast}
        </div>
      )}
    </section>
  );
}
