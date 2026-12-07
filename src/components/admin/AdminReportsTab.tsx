import {
  AlertTriangle,
  BookOpen,
  Calendar,
  Download,
  ExternalLink,
  Pencil,
  Plus,
  Printer,
  RefreshCw,
  RotateCcw,
  Save,
  Search,
  Settings,
  Trash2,
  X,
} from 'lucide-react';
import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ACCOUNT_GROUP_MAP,
  ACCOUNT_SUGGESTIONS,
  type AccountGroup,
  GROUP_ORDER,
  JOURNAL_GID,
  type JournalEntry,
  type JournalLineDraft,
  SHEET_BASE_URL,
  SOLD_GID,
  type SaleRecord,
  fetchReportData,
  fmtNum,
  fmtRs,
  getAccountGroup,
  getGasConfig,
  getSaleRefLabel,
  isAutoSaleJv,
  normalizeDateStr,
  postGasAction,
} from '../../lib/inventoryApi';
import { AdminSetupModal } from './AdminSetupModal';

type ReportSubTab = 'trial' | 'journal' | 'breakdown';

function todayIso(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function AdminReportsTab() {
  const [subTab, setSubTab] = useState<ReportSubTab>('trial');
  const [allSales, setAllSales] = useState<SaleRecord[]>([]);
  const [allJournals, setAllJournals] = useState<JournalEntry[]>([]);
  const [nextJvNo, setNextJvNo] = useState(1);
  const [fromGas, setFromGas] = useState(false);
  const [redeployNeeded, setRedeployNeeded] = useState(false);
  const [connMsg, setConnMsg] = useState('Connecting...');
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState<string | null>(null);

  // Filters
  const [mobileFilterOpen, setMobileFilterOpen] = useState(false);
  const [filterFrom, setFilterFrom] = useState('');
  const [filterTo, setFilterTo] = useState('');
  const [filterPlatform, setFilterPlatform] = useState('all');
  const [combineAr, setCombineAr] = useState(false);
  const [showZero, setShowZero] = useState(false);

  // JV Form State
  const [editingJvNo, setEditingJvNo] = useState<number | string | null>(null);
  const [jvNo, setJvNo] = useState('1');
  const [jvDate, setJvDate] = useState(todayIso);
  const [jvRef, setJvRef] = useState('');
  const [jvNarration, setJvNarration] = useState('');
  const [jvLines, setJvLines] = useState<JournalLineDraft[]>([
    { account: '', account_type: 'Expense', debit: '', credit: '', remarks: '' },
    { account: '', account_type: 'Asset', debit: '', credit: '', remarks: '' },
  ]);
  const [postingJv, setPostingJv] = useState(false);
  const [syncingMissing, setSyncingMissing] = useState(false);

  // JV History filter
  const [jvHistType, setJvHistType] = useState<'all' | 'manual' | 'auto'>('all');
  const [jvHistSearch, setJvHistSearch] = useState('');

  // Modals (all non-closing on outside backdrop click)
  const [ledgerAcct, setLedgerAcct] = useState<string | null>(null);
  const [setupOpen, setSetupOpen] = useState(false);
  const [redeployOpen, setRedeployOpen] = useState(false);

  const showToast = useCallback((msg: string) => {
    setToast(msg);
  }, []);

  useEffect(() => {
    if (!toast) return;
    const t = window.setTimeout(() => setToast(null), 2600);
    return () => window.clearTimeout(t);
  }, [toast]);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const cfg = getGasConfig();
      const res = await fetchReportData();
      setAllSales(res.sales);
      setAllJournals(res.journals);
      setNextJvNo(res.next_jv_no);
      setFromGas(res.fromGas);
      setEditingJvNo((prev) => {
        if (prev === null) setJvNo(String(res.next_jv_no));
        return prev;
      });
      if (res.fromGas) {
        setRedeployNeeded(false);
        setConnMsg(`Connected (${res.sales.length} sold rows, ${res.journals.length} JV lines)`);
      } else if (cfg.url) {
        setRedeployNeeded(true);
        setConnMsg(`Sheet CSV fallback (${res.sales.length} sold, ${res.journals.length} JV lines)`);
      } else {
        setRedeployNeeded(false);
        setConnMsg(`Read-only CSV (${res.sales.length} sold) — Configure ⚙ Sheet Setup to post JVs`);
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Failed to load report data';
      setConnMsg(`Error: ${msg}`);
      showToast(msg);
    } finally {
      setLoading(false);
    }
  }, [showToast]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const triggerPrint = () => {
    document.body.classList.add('admin-printing');
    const cleanup = () => document.body.classList.remove('admin-printing');
    window.addEventListener('afterprint', cleanup, { once: true });
    window.setTimeout(() => {
      window.print();
      window.setTimeout(cleanup, 1200);
    }, 60);
  };

  const missingAutoCount = useMemo(() => {
    const existingRefs = new Set(
      allJournals.map((j) => String(j.ref_no || '').trim()).filter(Boolean)
    );
    const missing = new Set<string>();
    for (const s of allSales) {
      const qty = Number(s.qty) || 1;
      const cpTot = (Number(s.cp) || 0) * qty;
      const sp = Number(s.sp) || 0;
      if (sp === 0 && cpTot === 0) continue;
      const ref = getSaleRefLabel(s);
      if (!existingRefs.has(ref)) missing.add(ref);
    }
    return missing.size;
  }, [allJournals, allSales]);

  const knownAccounts = useMemo(() => {
    const set = new Set<string>(ACCOUNT_SUGGESTIONS);
    Object.keys(ACCOUNT_GROUP_MAP).forEach((k) => set.add(k));
    allJournals.forEach((j) => {
      if (j.account) set.add(j.account);
    });
    return Array.from(set).sort();
  }, [allJournals]);

  const filtered = useMemo(() => {
    const refToPlatform: Record<string, string> = {};
    for (const s of allSales) {
      const ref = getSaleRefLabel(s);
      if (!refToPlatform[ref]) {
        refToPlatform[ref] = String(s.platform || 'Other').trim() || 'Other';
      }
    }

    const sales = allSales.filter((s) => {
      const d = normalizeDateStr(s.sold_date);
      if (filterFrom && (!d || d < filterFrom)) return false;
      if (filterTo && (!d || d > filterTo)) return false;
      if (
        filterPlatform !== 'all' &&
        (s.platform || 'Other').toLowerCase() !== filterPlatform.toLowerCase()
      ) {
        return false;
      }
      return true;
    });

    const journals = allJournals.filter((j) => {
      const d = normalizeDateStr(j.date);
      if (filterFrom && (!d || d < filterFrom)) return false;
      if (filterTo && (!d || d > filterTo)) return false;
      if (filterPlatform !== 'all') {
        if (!isAutoSaleJv(j)) return false;
        const mappedPlat = refToPlatform[String(j.ref_no || '').trim()] || '';
        if (mappedPlat) {
          if (mappedPlat.toLowerCase() !== filterPlatform.toLowerCase()) return false;
        } else if (
          !String(j.narration || '')
            .toLowerCase()
            .includes(`(${filterPlatform.toLowerCase()})`)
        ) {
          return false;
        }
      }
      return true;
    });

    return { sales, journals };
  }, [allJournals, allSales, filterFrom, filterPlatform, filterTo]);

  const accounting = useMemo(() => {
    interface AcctAgg {
      name: string;
      group: AccountGroup;
      autoDr: number;
      autoCr: number;
      manDr: number;
      manCr: number;
    }
    interface LedgerRow {
      date: string;
      source: string;
      desc: string;
      dr: number;
      cr: number;
    }

    const accounts: Record<string, AcctAgg> = {};
    const ledger: Record<string, LedgerRow[]> = {};

    const ensureAcct = (name: string, explicitType?: string) => {
      if (!accounts[name]) {
        accounts[name] = {
          name,
          group: getAccountGroup(name, explicitType),
          autoDr: 0,
          autoCr: 0,
          manDr: 0,
          manCr: 0,
        };
        ledger[name] = [];
      }
      return accounts[name];
    };

    ensureAcct('Cash in Hand', 'Asset');
    ensureAcct('Bank Account', 'Asset');
    ensureAcct('Cost Payable (CP — Sold)', 'Liability');
    ensureAcct('Sales Profit', 'Income');

    let cashSales = 0;
    let bankSales = 0;
    let receivableSales = 0;
    let grossCp = 0;
    let cpPaidViaJv = 0;
    let autoProfit = 0;

    for (const j of filtered.journals) {
      const isAuto = isAutoSaleJv(j);
      const dr = Number(j.debit) || 0;
      const cr = Number(j.credit) || 0;
      const rawAcct = String(j.account || '').trim();
      const acctName =
        combineAr && rawAcct.startsWith('Accounts Receivable')
          ? 'Accounts Receivable'
          : rawAcct;

      if (isAuto) {
        if (rawAcct === 'Cash in Hand') cashSales += dr - cr;
        else if (
          rawAcct === 'Bank Account' ||
          rawAcct === 'Cash / Bank (Settled Sales)'
        ) {
          bankSales += dr - cr;
        } else if (rawAcct.startsWith('Accounts Receivable')) {
          receivableSales += dr - cr;
        } else if (rawAcct === 'Cost Payable (CP — Sold)') {
          grossCp += cr - dr;
        } else if (rawAcct === 'Sales Profit') {
          autoProfit += cr - dr;
        }
      } else if (rawAcct === 'Cost Payable (CP — Sold)') {
        cpPaidViaJv += dr - cr;
      }

      const a = ensureAcct(acctName, j.account_type);
      if (isAuto) {
        a.autoDr += dr;
        a.autoCr += cr;
      } else {
        a.manDr += dr;
        a.manCr += cr;
      }

      ledger[acctName].push({
        date: normalizeDateStr(j.date) || j.date || '-',
        source: `JV-${j.jv_no}`,
        desc:
          [j.narration, j.remarks, j.ref_no ? `Ref: ${j.ref_no}` : '']
            .filter(Boolean)
            .join(' • ') || 'Journal entry',
        dr,
        cr,
      });
    }

    const trialRows = Object.values(accounts)
      .map((a) => {
        const totalDr = a.autoDr + a.manDr;
        const totalCr = a.autoCr + a.manCr;
        const netDr = totalDr - totalCr;
        const tbDr = netDr > 0 ? netDr : 0;
        const tbCr = netDr < 0 ? Math.abs(netDr) : 0;
        const autoNet = a.autoDr - a.autoCr;
        const manNet = a.manDr - a.manCr;
        return { ...a, tbDr, tbCr, autoNet, manNet };
      })
      .filter(
        (a) =>
          showZero ||
          a.tbDr > 0.005 ||
          a.tbCr > 0.005 ||
          a.autoDr > 0 ||
          a.autoCr > 0 ||
          a.manDr > 0 ||
          a.manCr > 0
      )
      .sort((a, b) => {
        const ga = GROUP_ORDER[a.group] || 9;
        const gb = GROUP_ORDER[b.group] || 9;
        return ga !== gb ? ga - gb : a.name.localeCompare(b.name);
      });

    let sumTbDr = 0;
    let sumTbCr = 0;
    let totIncome = 0;
    let totExpense = 0;
    let manIncome = 0;
    let manExpense = 0;

    for (const a of trialRows) {
      sumTbDr += a.tbDr;
      sumTbCr += a.tbCr;
      if (a.group === 'Income') {
        totIncome += a.autoCr + a.manCr - (a.autoDr + a.manDr);
        manIncome += a.manCr - a.manDr;
      }
      if (a.group === 'Expense') {
        totExpense += a.autoDr + a.manDr - (a.autoCr + a.manCr);
        manExpense += a.manDr - a.manCr;
      }
    }

    const diff = Math.abs(sumTbDr - sumTbCr);
    const isBalanced = diff < 0.02;
    const totSp = cashSales + bankSales + receivableSales;
    const netCostPayable = grossCp - cpPaidViaJv;
    const openArParties = trialRows
      .filter((a) => a.name.startsWith('Accounts Receivable') && a.tbDr > 0.005)
      .map((a) => ({ name: a.name, amt: a.tbDr }));
    const openArTotal = openArParties.reduce((s, x) => s + x.amt, 0);

    return {
      trialRows,
      ledger,
      sumTbDr,
      sumTbCr,
      diff,
      isBalanced,
      totSp,
      cashSales,
      bankSales,
      receivableSales,
      openArTotal,
      openArParties,
      netCostPayable,
      grossCp,
      cpPaidViaJv,
      autoProfit,
      manNetProfitEffect: manIncome - manExpense,
      netProfit: totIncome - totExpense,
    };
  }, [combineAr, filtered.journals, showZero]);

  const breakdownRows = useMemo(() => {
    const byPlat: Record<
      string,
      {
        platform: string;
        rows: number;
        qty: number;
        sp: number;
        settled: number;
        unsettled: number;
        cp: number;
        profit: number;
      }
    > = {};

    for (const s of filtered.sales) {
      const p = String(s.platform || 'Other').trim() || 'Other';
      if (!byPlat[p]) {
        byPlat[p] = {
          platform: p,
          rows: 0,
          qty: 0,
          sp: 0,
          settled: 0,
          unsettled: 0,
          cp: 0,
          profit: 0,
        };
      }
      const qty = Number(s.qty) || 1;
      const cpTotal = (Number(s.cp) || 0) * qty;
      const sp = Number(s.sp) || 0;
      const rawProfit = Number(s.profit);
      const profit =
        Number.isFinite(rawProfit) && Math.abs(sp - cpTotal - rawProfit) < 0.05
          ? rawProfit
          : sp - cpTotal;

      byPlat[p].rows++;
      byPlat[p].qty += qty;
      byPlat[p].sp += sp;
      if (String(s.settle_date || '').trim()) byPlat[p].settled += sp;
      else byPlat[p].unsettled += sp;
      byPlat[p].cp += cpTotal;
      byPlat[p].profit += profit;
    }

    return Object.values(byPlat).sort((a, b) => b.sp - a.sp);
  }, [filtered.sales]);

  const setDatePreset = (
    preset: 'all' | 'this_month' | 'last_month' | 'this_year'
  ) => {
    const now = new Date();
    const y = now.getFullYear();
    const m = now.getMonth();
    const pad = (n: number) => String(n).padStart(2, '0');
    const fmt = (d: Date) =>
      `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;

    if (preset === 'all') {
      setFilterFrom('');
      setFilterTo('');
    } else if (preset === 'this_month') {
      setFilterFrom(`${y}-${pad(m + 1)}-01`);
      setFilterTo(fmt(new Date(y, m + 1, 0)));
    } else if (preset === 'last_month') {
      setFilterFrom(fmt(new Date(y, m - 1, 1)));
      setFilterTo(fmt(new Date(y, m, 0)));
    } else {
      setFilterFrom(`${y}-01-01`);
      setFilterTo(`${y}-12-31`);
    }
  };

  const handleSyncMissingAutoJvs = async () => {
    if (!getGasConfig().url) {
      showToast('Configure Apps Script URL in ⚙ Sheet Setup first');
      setSetupOpen(true);
      return;
    }
    setSyncingMissing(true);
    try {
      const out = await postGasAction<{
        created_jvs?: number;
        created_rows?: number;
      }>({ action: 'sync_sold_jvs' });
      if (!out.ok) {
        if (String(out.error || '').toLowerCase().includes('unknown action')) {
          setRedeployOpen(true);
        }
        throw new Error(out.error || 'Sync failed');
      }
      showToast(
        `Created ${out.created_jvs ?? 0} Auto JV(s) (${out.created_rows ?? 0} lines)`
      );
      await loadData();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Sync failed');
    } finally {
      setSyncingMissing(false);
    }
  };

  // JV Form Helpers
  const getExistingJvLines = useCallback(
    (target: number | string) => {
      const targetStr = String(target || '').trim();
      if (!targetStr) return [];
      const targetNum = Number(targetStr);
      return allJournals.filter(
        (j) =>
          (targetNum > 0 && Number(j.jv_no) === targetNum) ||
          String(j.jv_no || '').trim() === targetStr
      );
    },
    [allJournals]
  );

  const activeExistingJv = useMemo(
    () =>
      editingJvNo !== null
        ? getExistingJvLines(editingJvNo)
        : jvNo.trim()
          ? getExistingJvLines(jvNo.trim())
          : [],
    [editingJvNo, getExistingJvLines, jvNo]
  );

  const isEditingJv = activeExistingJv.length > 0;
  const activeJvLabel = `JV-${editingJvNo !== null ? editingJvNo : jvNo.trim()}`;
  const isEditingAutoJv = activeExistingJv.some(isAutoSaleJv);

  const resetJvForm = () => {
    setEditingJvNo(null);
    setJvNo(String(nextJvNo));
    setJvDate(todayIso());
    setJvRef('');
    setJvNarration('');
    setJvLines([
      { account: '', account_type: 'Expense', debit: '', credit: '', remarks: '' },
      { account: '', account_type: 'Asset', debit: '', credit: '', remarks: '' },
    ]);
  };

  const editJournalVoucher = (targetJv: number | string) => {
    const matched = getExistingJvLines(targetJv);
    if (!matched.length) {
      showToast(`JV-${targetJv} not found`);
      return;
    }
    setLedgerAcct(null);
    setSubTab('journal');
    setEditingJvNo(Number(targetJv) || targetJv);
    const first = matched[0];
    setJvNo(String(first.jv_no));
    setJvDate(normalizeDateStr(first.date) || todayIso());
    setJvRef(first.ref_no || '');
    setJvNarration(first.narration || '');
    const mapped: JournalLineDraft[] = matched.map((l) => ({
      account: l.account || '',
      account_type: getAccountGroup(l.account, l.account_type),
      debit: Number(l.debit) > 0 ? String(Number(l.debit)) : '',
      credit: Number(l.credit) > 0 ? String(Number(l.credit)) : '',
      remarks: l.remarks || '',
    }));
    while (mapped.length < 2) {
      mapped.push({
        account: '',
        account_type: 'Expense',
        debit: '',
        credit: '',
        remarks: '',
      });
    }
    setJvLines(mapped);
    window.scrollTo({ top: 0, behavior: 'smooth' });
    showToast(`Loaded JV-${targetJv} for editing`);
  };

  const applyJvTemplate = (
    tpl: 'pay_cp_cash' | 'pay_cp_bank' | 'settle_ar' | 'expense' | 'drawings' | 'blank'
  ) => {
    setEditingJvNo(null);
    setJvNo(String(nextJvNo));
    if (!jvDate) setJvDate(todayIso());
    if (tpl === 'pay_cp_cash' || tpl === 'pay_cp_bank') {
      const payAcct = tpl === 'pay_cp_cash' ? 'Cash in Hand' : 'Bank Account';
      const amt =
        accounting.netCostPayable > 0
          ? String(Math.round(accounting.netCostPayable * 100) / 100)
          : '';
      setJvNarration(`Payment for Cost Payable (CP — Sold) via ${payAcct}`);
      setJvLines([
        {
          account: 'Cost Payable (CP — Sold)',
          account_type: 'Liability',
          debit: amt,
          credit: '',
          remarks: 'CP settled',
        },
        {
          account: payAcct,
          account_type: 'Asset',
          debit: '',
          credit: amt,
          remarks: `Paid via ${payAcct}`,
        },
      ]);
    } else if (tpl === 'expense') {
      setJvNarration('Business expense payment');
      setJvLines([
        {
          account: 'Delivery Expense',
          account_type: 'Expense',
          debit: '',
          credit: '',
          remarks: '',
        },
        {
          account: 'Cash in Hand',
          account_type: 'Asset',
          debit: '',
          credit: '',
          remarks: '',
        },
      ]);
    } else if (tpl === 'settle_ar') {
      const topAr = accounting.openArParties[0];
      const arAcct = topAr ? topAr.name : 'Accounts Receivable';
      const amt = topAr
        ? String(Math.round(topAr.amt * 100) / 100)
        : accounting.openArTotal > 0
          ? String(Math.round(accounting.openArTotal * 100) / 100)
          : '';
      setJvNarration(
        `Payment received from ${arAcct.replace(/^Accounts Receivable\s*—\s*/, '')}`
      );
      setJvLines([
        {
          account: 'Bank Account',
          account_type: 'Asset',
          debit: amt,
          credit: '',
          remarks: 'Received in bank',
        },
        {
          account: arAcct,
          account_type: 'Asset',
          debit: '',
          credit: amt,
          remarks: 'Receivable settled',
        },
      ]);
    } else if (tpl === 'drawings') {
      setJvNarration('Owner cash withdrawal / drawings');
      setJvLines([
        {
          account: 'Owner Drawings',
          account_type: 'Equity',
          debit: '',
          credit: '',
          remarks: '',
        },
        {
          account: 'Cash in Hand',
          account_type: 'Asset',
          debit: '',
          credit: '',
          remarks: '',
        },
      ]);
    } else {
      resetJvForm();
    }
  };

  const updateJvLine = (
    idx: number,
    field: keyof JournalLineDraft,
    value: string
  ) => {
    setJvLines((prev) =>
      prev.map((ln, i) => {
        if (i !== idx) return ln;
        const next: JournalLineDraft = {
          ...ln,
          [field]: value,
        } as JournalLineDraft;
        if (
          field === 'account' &&
          (ACCOUNT_GROUP_MAP[value] || value.startsWith('Accounts Receivable'))
        ) {
          next.account_type = ACCOUNT_GROUP_MAP[value] || 'Asset';
        }
        if (field === 'debit' && Number(value) > 0) next.credit = '';
        if (field === 'credit' && Number(value) > 0) next.debit = '';
        return next;
      })
    );
  };

  const jvTotals = useMemo(() => {
    let dr = 0;
    let cr = 0;
    let validCount = 0;
    for (const ln of jvLines) {
      const d = Number(ln.debit) || 0;
      const c = Number(ln.credit) || 0;
      dr += d;
      cr += c;
      if (ln.account.trim() && (d > 0 || c > 0)) validCount++;
    }
    const diff = Math.abs(dr - cr);
    const balanced = validCount >= 2 && dr > 0 && diff < 0.01;
    return { dr, cr, diff, balanced };
  }, [jvLines]);

  const handleSubmitJv = async () => {
    if (!getGasConfig().url) {
      showToast('Configure Apps Script URL in ⚙ Sheet Setup first');
      setSetupOpen(true);
      return;
    }
    if (!jvTotals.balanced) return;

    const cleanLines = jvLines
      .filter(
        (ln) =>
          ln.account.trim() &&
          ((Number(ln.debit) || 0) > 0 || (Number(ln.credit) || 0) > 0)
      )
      .map((ln) => ({
        account: ln.account.trim(),
        account_type: ln.account_type || 'Expense',
        debit: Number(ln.debit) || 0,
        credit: Number(ln.credit) || 0,
        remarks: ln.remarks.trim(),
      }));

    setPostingJv(true);
    try {
      const out = await postGasAction<{
        jv_no?: number;
        updated?: boolean;
        count?: number;
      }>({
        action: 'add_journal',
        jv_no: Number(jvNo) || nextJvNo,
        original_jv_no: editingJvNo,
        date: jvDate,
        ref_no: jvRef.trim(),
        narration: jvNarration.trim(),
        lines: cleanLines,
      });
      if (!out.ok) {
        if (String(out.error || '').toLowerCase().includes('unknown action')) {
          setRedeployOpen(true);
        }
        throw new Error(out.error || 'Apps Script rejected request');
      }
      showToast(
        `${out.updated ? 'Updated' : 'Saved'} JV-${out.jv_no} (${out.count} lines) in Google Sheet!`
      );
      await loadData();
      resetJvForm();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to post JV');
    } finally {
      setPostingJv(false);
    }
  };

  const handleDeleteJv = async (targetJv: number | string) => {
    if (!getGasConfig().url) {
      showToast('Configure Apps Script URL in ⚙ Sheet Setup first');
      setSetupOpen(true);
      return;
    }
    if (
      !window.confirm(
        `Delete JV-${targetJv} (all its lines) from Google Sheet Journal tab?`
      )
    ) {
      return;
    }
    try {
      showToast(`Deleting JV-${targetJv}...`);
      const out = await postGasAction<{ deleted_rows?: number }>({
        action: 'delete_journal',
        jv_no: Number(targetJv),
      });
      if (!out.ok) throw new Error(out.error || 'Delete failed');
      showToast(`Deleted JV-${targetJv} (${out.deleted_rows ?? 0} rows)`);
      await loadData();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Delete failed');
    }
  };

  const jvHistoryGroups = useMemo(() => {
    const grouped: Record<
      string,
      {
        jv_no: number | string;
        date: string;
        narration: string;
        ref_no: string;
        isAuto: boolean;
        lines: JournalEntry[];
        totalDr: number;
      }
    > = {};

    for (const j of filtered.journals) {
      const key = String(j.jv_no);
      const isAuto = isAutoSaleJv(j);
      if (jvHistType === 'manual' && isAuto) continue;
      if (jvHistType === 'auto' && !isAuto) continue;
      if (!grouped[key]) {
        grouped[key] = {
          jv_no: j.jv_no,
          date: j.date,
          narration: j.narration,
          ref_no: j.ref_no,
          isAuto,
          lines: [],
          totalDr: 0,
        };
      }
      grouped[key].lines.push(j);
      grouped[key].totalDr += Number(j.debit) || 0;
    }

    let list = Object.values(grouped).sort(
      (a, b) => (Number(b.jv_no) || 0) - (Number(a.jv_no) || 0)
    );
    const q = jvHistSearch.trim().toLowerCase();
    if (q) {
      list = list.filter((g) => {
        const hay = [
          `jv-${g.jv_no}`,
          g.ref_no,
          g.narration,
          g.date,
          ...g.lines.map((l) => `${l.account} ${l.remarks}`),
        ]
          .join(' ')
          .toLowerCase();
        return hay.includes(q);
      });
    }
    return list;
  }, [filtered.journals, jvHistSearch, jvHistType]);

  const exportTrialBalanceCsv = () => {
    if (!accounting.trialRows.length) {
      showToast('Nothing to export');
      return;
    }
    const header = [
      'Account Head',
      'Group',
      'Auto Sale JVs (Net)',
      'Manual JVs (Net)',
      'Debit (Rs.)',
      'Credit (Rs.)',
    ];
    const esc = (v: string) => `"${String(v).replace(/"/g, '""')}"`;
    const lines = [header.join(',')];
    for (const r of accounting.trialRows) {
      lines.push(
        [
          esc(r.name),
          esc(r.group),
          r.autoNet.toFixed(2),
          r.manNet.toFixed(2),
          r.tbDr.toFixed(2),
          r.tbCr.toFixed(2),
        ].join(',')
      );
    }
    lines.push(
      [
        '"GRAND TOTAL"',
        '""',
        '""',
        '""',
        accounting.sumTbDr.toFixed(2),
        accounting.sumTbCr.toFixed(2),
      ].join(',')
    );
    const blob = new Blob([lines.join('\n')], {
      type: 'text/csv;charset=utf-8;',
    });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `SujanStore_TrialBalance_${todayIso()}.csv`;
    a.click();
  };

  const activeLedgerRow = ledgerAcct
    ? accounting.trialRows.find((r) => r.name === ledgerAcct)
    : undefined;
  const activeLedgerItems = ledgerAcct ? accounting.ledger[ledgerAcct] || [] : [];

  return (
    <section aria-label="Trial Balance and Journal Reports" className="mt-6 space-y-5">
      {/* Top Toolbar */}
      <div className="admin-no-print flex flex-col gap-3 rounded-2xl border border-[#E6DFD6] bg-white p-4 shadow-xs lg:flex-row lg:items-center lg:justify-between">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="font-display text-lg font-semibold text-[#181314]">
              Trial Balance, Account Ledger &amp; Journal Vouchers
            </h2>
            <span
              className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                fromGas
                  ? 'bg-[#ECFDF5] text-[#047857]'
                  : 'bg-[#FFFBEB] text-[#B45309]'
              }`}
            >
              {fromGas ? 'Live Apps Script' : 'CSV Fallback'}
            </span>
          </div>
          <p className="mt-0.5 text-xs text-[#61585A]">{connMsg}</p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <a
            href={`${SHEET_BASE_URL}?gid=${SOLD_GID}#gid=${SOLD_GID}`}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-[#A7F3D0] bg-[#ECFDF5] px-3 text-xs font-semibold text-[#047857] hover:bg-[#D1FAE5]"
          >
            <ExternalLink className="h-3.5 w-3.5" />
            <span>Sold Tab</span>
          </a>

          <a
            href={`${SHEET_BASE_URL}?gid=${JOURNAL_GID}#gid=${JOURNAL_GID}`}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-[#DDD6FE] bg-[#F5F3FF] px-3 text-xs font-semibold text-[#5B21B6] hover:bg-[#EDE9FE]"
          >
            <BookOpen className="h-3.5 w-3.5" />
            <span>Journal Tab</span>
          </a>

          <a
            href="/sujan-store-inventory/reports.html"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-[#E6DFD6] bg-white px-3 text-xs font-semibold text-[#61585A] hover:text-[#181314]"
          >
            <ExternalLink className="h-3.5 w-3.5" />
            <span>Standalone View</span>
          </a>

          <button
            type="button"
            onClick={exportTrialBalanceCsv}
            className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-[#1B8A4B] px-3 text-xs font-semibold text-white hover:bg-[#146C3A]"
          >
            <Download className="h-3.5 w-3.5" />
            <span>Export CSV</span>
          </button>

          <button
            type="button"
            onClick={() => void loadData()}
            className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-[#6B182C] px-3 text-xs font-semibold text-white hover:bg-[#4D0F1E]"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
            <span>Refresh</span>
          </button>

          <button
            type="button"
            onClick={() => setSetupOpen(true)}
            className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-[#E6DFD6] bg-[#FAF8F5] px-3 text-xs font-semibold text-[#181314]"
          >
            <Settings className="h-3.5 w-3.5" />
            <span>Setup</span>
          </button>

          <button
            type="button"
            onClick={triggerPrint}
            className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-[#4B0E1E] px-3.5 text-xs font-semibold text-[#E6C97E]"
          >
            <Printer className="h-3.5 w-3.5" />
            <span>Print Report</span>
          </button>
        </div>
      </div>

      {/* Warning Banners */}
      {redeployNeeded && (
        <div className="admin-no-print flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#FCD34D] bg-[#FFFBEB] px-4 py-3 text-xs text-[#92400E]">
          <div>
            <strong>⚠️ Apps Script Update Needed to Save JVs:</strong> Reading{' '}
            <code>Sold</code> &amp; <code>Journal</code> via CSV works, but your Apps Script endpoint did not return <code>report_data</code>.
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setRedeployOpen(true)}
              className="rounded-lg bg-[#6B182C] px-3 py-1.5 font-semibold text-white"
            >
              View Redeploy Steps
            </button>
            <button
              type="button"
              onClick={() => setRedeployNeeded(false)}
              className="rounded-lg border border-[#F59E0B] bg-white px-2.5 py-1.5 font-semibold"
            >
              Dismiss
            </button>
          </div>
        </div>
      )}

      {missingAutoCount > 0 && (
        <div className="admin-no-print flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#FCD34D] bg-[#FFFBEB] px-4 py-3 text-xs text-[#92400E]">
          <div>
            <strong>📒 Unsynced Sales Found:</strong> {missingAutoCount} Sold bill(s)/row(s) do not have an Auto Journal Voucher in <code>Journal</code> yet.
          </div>
          <button
            type="button"
            disabled={syncingMissing}
            onClick={() => void handleSyncMissingAutoJvs()}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#6B182C] px-3 py-1.5 font-semibold text-white disabled:opacity-60"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${syncingMissing ? 'animate-spin' : ''}`} />
            <span>
              {syncingMissing
                ? 'Generating...'
                : `Generate Missing Auto JVs (${missingAutoCount})`}
            </span>
          </button>
        </div>
      )}

      {/* Sub-tabs */}
      <div className="admin-no-print no-scrollbar flex items-center gap-2 overflow-x-auto pb-1">
        {(
          [
            ['trial', '⚖️ Trial Balance Report'],
            ['journal', '📝 Journal Voucher (JV)'],
            ['breakdown', '📋 Sold Breakdown'],
          ] as const
        ).map(([key, label]) => (
          <button
            key={key}
            type="button"
            onClick={() => setSubTab(key)}
            className={`h-9 rounded-xl px-4 text-xs font-semibold whitespace-nowrap shrink-0 transition-colors ${
              subTab === key
                ? 'bg-[#6B182C] text-white shadow-xs'
                : 'border border-[#E6DFD6] bg-white text-[#61585A] hover:text-[#181314]'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {/* Filters Bar */}
      <div className="admin-no-print space-y-2">
        <button
          type="button"
          onClick={() => setMobileFilterOpen((v) => !v)}
          className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-[#E6DFD6] bg-white px-3 text-xs font-semibold text-[#181314] sm:hidden"
        >
          <Calendar className="h-3.5 w-3.5" />
          <span>{mobileFilterOpen ? 'Hide Date & Platform Filters ▴' : 'Date & Platform Filters ▾'}</span>
        </button>

        <div
          className={`${
            mobileFilterOpen ? 'flex' : 'hidden'
          } sm:flex flex-wrap items-end gap-3 rounded-2xl border border-[#E6DFD6] bg-white p-4 shadow-xs text-xs`}
        >
          <div>
            <label className="block text-[11px] font-semibold text-[#61585A]">
              From Date
            </label>
            <input
              type="date"
              value={filterFrom}
              onChange={(e) => setFilterFrom(e.target.value)}
              className="mt-1 h-9 rounded-lg border border-[#E6DFD6] bg-[#FAF8F5] px-2.5 text-base sm:text-xs"
            />
          </div>
          <div>
            <label className="block text-[11px] font-semibold text-[#61585A]">
              To Date
            </label>
            <input
              type="date"
              value={filterTo}
              onChange={(e) => setFilterTo(e.target.value)}
              className="mt-1 h-9 rounded-lg border border-[#E6DFD6] bg-[#FAF8F5] px-2.5 text-base sm:text-xs"
            />
          </div>

          <div className="flex flex-wrap gap-1.5">
            {(
              [
                ['all', 'All Time'],
                ['this_month', 'This Month'],
                ['last_month', 'Last Month'],
                ['this_year', 'This Year'],
              ] as const
            ).map(([k, lbl]) => (
              <button
                key={k}
                type="button"
                onClick={() => setDatePreset(k)}
                className="h-9 rounded-lg border border-[#E6DFD6] bg-[#FAF8F5] px-3 font-semibold text-[#181314] hover:border-[#6B182C]"
              >
                {lbl}
              </button>
            ))}
          </div>

          <div>
            <label className="block text-[11px] font-semibold text-[#61585A]">
              Sold Platform
            </label>
            <select
              value={filterPlatform}
              onChange={(e) => setFilterPlatform(e.target.value)}
              className="mt-1 h-9 rounded-lg border border-[#E6DFD6] bg-[#FAF8F5] px-2.5 text-base sm:text-xs font-semibold"
            >
              <option value="all">All Platforms</option>
              <option value="Office">Office</option>
              <option value="Daraz">Daraz</option>
              <option value="Facebook">Facebook</option>
              <option value="WhatsApp">WhatsApp</option>
              <option value="Insta">Insta</option>
              <option value="Other">Other</option>
            </select>
          </div>

          <label className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-lg border border-[#E6DFD6] bg-[#FAF8F5] px-3 font-semibold text-[#181314]">
            <input
              type="checkbox"
              checked={combineAr}
              onChange={(e) => setCombineAr(e.target.checked)}
              className="accent-[#6B182C]"
            />
            <span>Combine Party Receivables</span>
          </label>

          <label className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-lg border border-[#E6DFD6] bg-[#FAF8F5] px-3 font-semibold text-[#181314]">
            <input
              type="checkbox"
              checked={showZero}
              onChange={(e) => setShowZero(e.target.checked)}
              className="accent-[#6B182C]"
            />
            <span>Show Zero-Balance Accounts</span>
          </label>
        </div>
      </div>

      {/* SUBTAB 1: TRIAL BALANCE */}
      {subTab === 'trial' && (
        <div id="admin-print-area" className="space-y-5">
          <div className="hidden print:block border-b-2 border-[#181314] pb-2 mb-3">
            <h2 className="text-lg font-bold">New Sujan Store — Trial Balance Report</h2>
            <p className="text-xs text-[#61585A]">
              Period: {filterFrom || 'Start'} to {filterTo || 'Today'} · Platform:{' '}
              {filterPlatform === 'all' ? 'All Platforms' : filterPlatform}
            </p>
          </div>

          <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            <div className="rounded-2xl border border-[#E6DFD6] bg-white p-4 shadow-xs">
              <div className="text-[11px] font-semibold uppercase tracking-wide text-[#61585A]">
                Total Sales (SP)
              </div>
              <div className="mt-1.5 text-lg sm:text-xl font-extrabold text-[#181314] tabular-nums">
                {fmtRs(accounting.totSp)}
              </div>
              <div className="mt-1 text-[11px] text-[#61585A] tabular-nums">
                Cash: {fmtRs(accounting.cashSales)} · Bank: {fmtRs(accounting.bankSales)} · AR:{' '}
                {fmtRs(accounting.openArTotal)}
              </div>
            </div>

            <div className="rounded-2xl border border-[#E6DFD6] bg-white p-4 shadow-xs">
              <div className="text-[11px] font-semibold uppercase tracking-wide text-[#61585A]">
                Cost Payable (CP — Sold)
              </div>
              <div className="mt-1.5 text-lg sm:text-xl font-extrabold text-[#B45309] tabular-nums">
                {fmtRs(accounting.netCostPayable)}
              </div>
              <div className="mt-1 text-[11px] text-[#61585A] tabular-nums">
                Gross CP: {fmtRs(accounting.grossCp)} · Paid JV: {fmtRs(accounting.cpPaidViaJv)}
              </div>
            </div>

            <div className="rounded-2xl border border-[#E6DFD6] bg-white p-4 shadow-xs">
              <div className="text-[11px] font-semibold uppercase tracking-wide text-[#61585A]">
                Net Profit (After JVs)
              </div>
              <div className="mt-1.5 text-lg sm:text-xl font-extrabold text-[#1B8A4B] tabular-nums">
                {fmtRs(accounting.netProfit)}
              </div>
              <div className="mt-1 text-[11px] text-[#61585A] tabular-nums">
                Sale Profit: {fmtRs(accounting.autoProfit)} · Manual JV Net:{' '}
                {fmtRs(accounting.manNetProfitEffect)}
              </div>
            </div>

            <div
              className={`rounded-2xl border p-4 shadow-xs ${
                accounting.isBalanced
                  ? 'border-[#86EFAC] bg-[#F0FDF4]'
                  : 'border-[#FCD34D] bg-[#FFFBEB]'
              }`}
            >
              <div className="text-[11px] font-semibold uppercase tracking-wide text-[#61585A]">
                Trial Balance Status
              </div>
              <div
                className={`mt-1.5 text-lg sm:text-xl font-extrabold ${
                  accounting.isBalanced ? 'text-[#15803D]' : 'text-[#B91C1C]'
                }`}
              >
                {accounting.isBalanced
                  ? '✅ BALANCED'
                  : `⚠ DIFF ${fmtRs(accounting.diff)}`}
              </div>
              <div className="mt-1 text-[11px] text-[#61585A] tabular-nums">
                Dr {fmtRs(accounting.sumTbDr)} = Cr {fmtRs(accounting.sumTbCr)}
              </div>
            </div>
          </div>

          <div className="rounded-2xl border border-[#E6DFD6] bg-white p-4 sm:p-5 shadow-xs">
            <div className="mb-3">
              <h3 className="font-display text-base font-semibold text-[#181314]">
                ⚖️ Double-Entry Trial Balance
              </h3>
              <p className="mt-0.5 text-xs text-[#61585A]">
                Computed directly from the Google Sheet <code>Journal</code> tab (Auto Sale JVs + Manual JVs). Click any Account Head to view its Ledger.
              </p>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-left text-xs">
                <thead>
                  <tr className="border-b border-[#E6DFD6] bg-[#FAF8F5] text-[11px] font-bold uppercase text-[#61585A]">
                    <th className="px-3 py-2.5">Account Head</th>
                    <th className="px-3 py-2.5">Group</th>
                    <th className="px-3 py-2.5 text-right">Auto Sale JVs (Net)</th>
                    <th className="px-3 py-2.5 text-right">Manual JVs (Net)</th>
                    <th className="px-3 py-2.5 text-right">Debit (Rs.)</th>
                    <th className="px-3 py-2.5 text-right">Credit (Rs.)</th>
                  </tr>
                </thead>
                <tbody>
                  {accounting.trialRows.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="px-3 py-8 text-center text-[#61585A]">
                        No journal entries in the selected filter range.
                      </td>
                    </tr>
                  ) : (
                    accounting.trialRows.map((a) => (
                      <tr
                        key={a.name}
                        className="border-b border-[#EFEAE2] hover:bg-[#FAF8F5]"
                      >
                        <td className="px-3 py-2.5">
                          <button
                            type="button"
                            onClick={() => setLedgerAcct(a.name)}
                            className="text-left font-bold text-[#6B182C] hover:underline"
                          >
                            {a.name}
                          </button>
                        </td>
                        <td className="px-3 py-2.5">
                          <span className="rounded-full bg-[#FAF8F5] border border-[#E6DFD6] px-2 py-0.5 text-[10px] font-bold text-[#181314]">
                            {a.group}
                          </span>
                        </td>
                        <td className="px-3 py-2.5 text-right text-[#61585A] tabular-nums">
                          {Math.abs(a.autoNet) < 0.005
                            ? '—'
                            : `${fmtNum(Math.abs(a.autoNet))} ${a.autoNet > 0 ? 'Dr' : 'Cr'}`}
                        </td>
                        <td className="px-3 py-2.5 text-right text-[#61585A] tabular-nums">
                          {Math.abs(a.manNet) < 0.005
                            ? '—'
                            : `${fmtNum(Math.abs(a.manNet))} ${a.manNet > 0 ? 'Dr' : 'Cr'}`}
                        </td>
                        <td className="px-3 py-2.5 text-right font-semibold tabular-nums">
                          {a.tbDr > 0.005 ? fmtNum(a.tbDr) : '—'}
                        </td>
                        <td className="px-3 py-2.5 text-right font-semibold tabular-nums">
                          {a.tbCr > 0.005 ? fmtNum(a.tbCr) : '—'}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
                <tfoot>
                  <tr className="border-t-2 border-[#181314] bg-[#FAF8F5] font-extrabold text-[#181314]">
                    <td colSpan={4} className="px-3 py-2.5">
                      GRAND TOTAL{' '}
                      <span
                        className={`ml-2 text-xs ${
                          accounting.isBalanced ? 'text-[#15803D]' : 'text-[#B91C1C]'
                        }`}
                      >
                        {accounting.isBalanced
                          ? '✅ Dr = Cr Balanced'
                          : `⚠ Out by Rs. ${fmtNum(accounting.diff)}`}
                      </span>
                    </td>
                    <td className="px-3 py-2.5 text-right tabular-nums">
                      {fmtNum(accounting.sumTbDr)}
                    </td>
                    <td className="px-3 py-2.5 text-right tabular-nums">
                      {fmtNum(accounting.sumTbCr)}
                    </td>
                  </tr>
                </tfoot>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* SUBTAB 2: JOURNAL VOUCHER */}
      {subTab === 'journal' && (
        <div className="space-y-5">
          <div className="rounded-2xl border border-[#E6DFD6] bg-white p-4 sm:p-5 shadow-xs space-y-4">
            <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[#EFEAE2] pb-3">
              <div>
                <h3 className="font-display text-base font-semibold text-[#181314]">
                  {isEditingJv
                    ? `✏️ Edit Journal Voucher ${activeJvLabel} (${isEditingAutoJv ? 'AUTO Sale JV' : 'MANUAL JV'})`
                    : '📝 Post Journal Voucher (Saves to Google Sheet Journal Tab)'}
                </h3>
                <p className="mt-0.5 text-xs text-[#61585A]">
                  Net Cost Payable (CP): <strong>{fmtRs(accounting.netCostPayable)}</strong>
                  {accounting.openArTotal > 0 && (
                    <>
                      {' '}
                      · Open Receivable:{' '}
                      <strong>{fmtRs(accounting.openArTotal)}</strong>
                    </>
                  )}
                </p>
              </div>
              <button
                type="button"
                onClick={resetJvForm}
                className="inline-flex h-8 items-center gap-1 rounded-lg border border-[#E6DFD6] bg-white px-3 text-xs font-semibold text-[#181314] hover:border-[#6B182C]"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                <span>Clear Form</span>
              </button>
            </div>

            {isEditingJv && (
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#93C5FD] bg-[#EFF6FF] px-3 py-2.5 text-xs text-[#1E3A8A]">
                <span>
                  ✏️ Editing <strong>{activeJvLabel}</strong> ({isEditingAutoJv ? 'AUTO Sale JV' : 'MANUAL JV'}) — Save to overwrite in place without duplicates.
                </span>
                <button
                  type="button"
                  onClick={resetJvForm}
                  className="rounded-lg border border-[#3B82F6] bg-white px-2.5 py-1 text-[11px] font-semibold"
                >
                  ➕ Cancel / New JV
                </button>
              </div>
            )}

            {/* Quick Templates */}
            <div className="flex flex-wrap gap-1.5">
              {(
                [
                  ['pay_cp_cash', '💵 Pay CP (Cash)'],
                  ['pay_cp_bank', '🏦 Pay CP (Bank)'],
                  ['settle_ar', '🧾 Receive from Party'],
                  ['expense', '🚚 Record Expense'],
                  ['drawings', '👤 Owner Drawings'],
                  ['blank', '➕ Blank Multi-line JV'],
                ] as const
              ).map(([tpl, label]) => (
                <button
                  key={tpl}
                  type="button"
                  onClick={() => applyJvTemplate(tpl)}
                  className="h-8 rounded-lg border border-[#E6DFD6] bg-[#FAF8F5] px-3 text-xs font-semibold text-[#181314] hover:border-[#6B182C] hover:text-[#6B182C]"
                >
                  {label}
                </button>
              ))}
            </div>

            {/* Header Fields */}
            <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
              <div>
                <label className="block text-[11px] font-semibold text-[#61585A]">
                  JV No
                </label>
                <input
                  type="number"
                  min={1}
                  value={jvNo}
                  onChange={(e) => {
                    setEditingJvNo(null);
                    setJvNo(e.target.value);
                  }}
                  className="mt-1 h-9 w-full rounded-lg border border-[#E6DFD6] bg-[#FAF8F5] px-2.5 text-base sm:text-xs"
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-[#61585A]">
                  Voucher Date
                </label>
                <input
                  type="date"
                  value={jvDate}
                  onChange={(e) => setJvDate(e.target.value)}
                  className="mt-1 h-9 w-full rounded-lg border border-[#E6DFD6] bg-[#FAF8F5] px-2.5 text-base sm:text-xs"
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-[#61585A]">
                  Ref / Bill No
                </label>
                <input
                  type="text"
                  value={jvRef}
                  onChange={(e) => setJvRef(e.target.value)}
                  placeholder="e.g. Bill #40 / Inv-12"
                  className="mt-1 h-9 w-full rounded-lg border border-[#E6DFD6] bg-[#FAF8F5] px-2.5 text-base sm:text-xs"
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-[#61585A]">
                  Narration / Description
                </label>
                <input
                  type="text"
                  value={jvNarration}
                  onChange={(e) => setJvNarration(e.target.value)}
                  placeholder="Paid supplier CP for Sold items"
                  className="mt-1 h-9 w-full rounded-lg border border-[#E6DFD6] bg-[#FAF8F5] px-2.5 text-base sm:text-xs"
                />
              </div>
            </div>

            <datalist id="adminAccountSuggestions">
              {knownAccounts.map((acc) => (
                <option key={acc} value={acc} />
              ))}
            </datalist>

            {/* JV Lines (responsive stacked card on mobile, grid row on desktop) */}
            <div className="space-y-2">
              {jvLines.map((ln, idx) => (
                <div
                  key={idx}
                  className="grid grid-cols-1 gap-2 rounded-xl border border-[#E6DFD6] bg-[#FAF8F5] p-3 md:grid-cols-[2fr_1fr_1fr_1fr_1.4fr_auto] md:items-end"
                >
                  <div>
                    <label className="block text-[10px] font-semibold text-[#61585A]">
                      Account Head
                    </label>
                    <input
                      type="text"
                      list="adminAccountSuggestions"
                      value={ln.account}
                      onChange={(e) => updateJvLine(idx, 'account', e.target.value)}
                      placeholder="Select or type Account Head"
                      className="mt-0.5 h-9 w-full rounded-lg border border-[#E6DFD6] bg-white px-2.5 text-base sm:text-xs"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] font-semibold text-[#61585A]">
                      Type
                    </label>
                    <select
                      value={ln.account_type}
                      onChange={(e) =>
                        updateJvLine(idx, 'account_type', e.target.value)
                      }
                      className="mt-0.5 h-9 w-full rounded-lg border border-[#E6DFD6] bg-white px-2 text-base sm:text-xs"
                    >
                      {(['Asset', 'Liability', 'Equity', 'Income', 'Expense'] as const).map(
                        (t) => (
                          <option key={t} value={t}>
                            {t}
                          </option>
                        )
                      )}
                    </select>
                  </div>
                  <div>
                    <label className="block text-[10px] font-semibold text-[#61585A]">
                      Debit (Rs.)
                    </label>
                    <input
                      type="number"
                      step="0.01"
                      min={0}
                      value={ln.debit}
                      onChange={(e) => updateJvLine(idx, 'debit', e.target.value)}
                      placeholder="0.00"
                      className="mt-0.5 h-9 w-full rounded-lg border border-[#E6DFD6] bg-white px-2.5 text-base sm:text-xs tabular-nums"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] font-semibold text-[#61585A]">
                      Credit (Rs.)
                    </label>
                    <input
                      type="number"
                      step="0.01"
                      min={0}
                      value={ln.credit}
                      onChange={(e) => updateJvLine(idx, 'credit', e.target.value)}
                      placeholder="0.00"
                      className="mt-0.5 h-9 w-full rounded-lg border border-[#E6DFD6] bg-white px-2.5 text-base sm:text-xs tabular-nums"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] font-semibold text-[#61585A]">
                      Line Remarks
                    </label>
                    <input
                      type="text"
                      value={ln.remarks}
                      onChange={(e) => updateJvLine(idx, 'remarks', e.target.value)}
                      placeholder="Optional remark"
                      className="mt-0.5 h-9 w-full rounded-lg border border-[#E6DFD6] bg-white px-2.5 text-base sm:text-xs"
                    />
                  </div>
                  <div className="flex justify-end">
                    <button
                      type="button"
                      onClick={() => {
                        if (jvLines.length <= 2) {
                          showToast('Journal voucher needs at least 2 lines');
                          return;
                        }
                        setJvLines((prev) => prev.filter((_, i) => i !== idx));
                      }}
                      className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-[#FECACA] bg-white text-[#B91C1C] hover:bg-[#FEF2F2]"
                      title="Remove line"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>

            <div className="flex flex-col gap-3 rounded-xl border border-[#E6DFD6] bg-[#FAF8F5] px-3.5 py-3 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex flex-wrap items-center gap-3 text-xs">
                <button
                  type="button"
                  onClick={() =>
                    setJvLines((prev) => [
                      ...prev,
                      {
                        account: '',
                        account_type: 'Expense',
                        debit: '',
                        credit: '',
                        remarks: '',
                      },
                    ])
                  }
                  className="inline-flex h-8 items-center gap-1 rounded-lg border border-[#E6DFD6] bg-white px-3 font-semibold text-[#181314] hover:border-[#6B182C]"
                >
                  <Plus className="h-3.5 w-3.5" />
                  <span>Add Line</span>
                </button>
                <span className="tabular-nums">
                  Total Dr: <strong>{fmtNum(jvTotals.dr)}</strong>
                </span>
                <span className="tabular-nums">
                  Total Cr: <strong>{fmtNum(jvTotals.cr)}</strong>
                </span>
                <span
                  className={`font-bold tabular-nums ${
                    jvTotals.dr === 0 && jvTotals.cr === 0
                      ? 'text-[#61585A]'
                      : jvTotals.balanced
                        ? 'text-[#15803D]'
                        : 'text-[#B91C1C]'
                  }`}
                >
                  {jvTotals.dr === 0 && jvTotals.cr === 0
                    ? 'Enter Debit & Credit'
                    : jvTotals.balanced
                      ? '✅ Balanced'
                      : `⚠ Diff: Rs. ${fmtNum(jvTotals.diff)}`}
                </span>
              </div>

              <button
                type="button"
                disabled={!jvTotals.balanced || postingJv}
                onClick={() => void handleSubmitJv()}
                className="inline-flex h-10 items-center justify-center gap-1.5 rounded-xl bg-[#1B8A4B] px-5 text-xs font-semibold text-white hover:bg-[#146C3A] disabled:opacity-50"
              >
                <Save className="h-3.5 w-3.5" />
                <span>
                  {postingJv
                    ? isEditingJv
                      ? 'Updating...'
                      : 'Posting...'
                    : isEditingJv
                      ? `Update ${activeJvLabel}`
                      : 'Post Journal Voucher'}
                </span>
              </button>
            </div>
          </div>

          {/* Posted Journal Vouchers History */}
          <div className="rounded-2xl border border-[#E6DFD6] bg-white p-4 sm:p-5 shadow-xs space-y-3">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <h3 className="font-display text-base font-semibold text-[#181314]">
                  📒 Posted Journal Vouchers History ({jvHistoryGroups.length})
                </h3>
                <p className="text-xs text-[#61585A]">
                  Showing vouchers matching the active date &amp; platform filters
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <select
                  value={jvHistType}
                  onChange={(e) =>
                    setJvHistType(e.target.value as 'all' | 'manual' | 'auto')
                  }
                  className="h-9 rounded-lg border border-[#E6DFD6] bg-[#FAF8F5] px-2.5 text-base sm:text-xs font-semibold"
                >
                  <option value="all">All JVs</option>
                  <option value="manual">Manual JVs Only</option>
                  <option value="auto">Auto Sale JVs</option>
                </select>
                <div className="relative flex-1 min-w-[180px]">
                  <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#61585A]" />
                  <input
                    type="search"
                    value={jvHistSearch}
                    onChange={(e) => setJvHistSearch(e.target.value)}
                    placeholder="Search JV No, Ref, Account..."
                    className="h-9 w-full rounded-lg border border-[#E6DFD6] bg-[#FAF8F5] pl-8 pr-2.5 text-base sm:text-xs"
                  />
                </div>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-left text-xs">
                <thead>
                  <tr className="border-b border-[#E6DFD6] bg-[#FAF8F5] text-[11px] font-bold uppercase text-[#61585A]">
                    <th className="px-3 py-2">JV No</th>
                    <th className="px-3 py-2">Date</th>
                    <th className="px-3 py-2">Narration &amp; Ref</th>
                    <th className="px-3 py-2">Account Lines (Dr / Cr)</th>
                    <th className="px-3 py-2 text-right">Amount (Rs.)</th>
                    <th className="px-3 py-2 text-right">Action</th>
                  </tr>
                </thead>
                <tbody>
                  {jvHistoryGroups.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="px-3 py-8 text-center text-[#61585A]">
                        No journal vouchers match the filter.
                      </td>
                    </tr>
                  ) : (
                    jvHistoryGroups.map((g) => (
                      <tr
                        key={String(g.jv_no)}
                        className="border-b border-[#EFEAE2] align-top hover:bg-[#FAF8F5]"
                      >
                        <td className="px-3 py-2.5 whitespace-nowrap">
                          <div className="font-bold">JV-{g.jv_no}</div>
                          <span
                            className={`mt-1 inline-block rounded px-1.5 py-0.5 text-[10px] font-bold ${
                              g.isAuto
                                ? 'bg-[#DBEAFE] text-[#1D4ED8]'
                                : 'bg-[#F3E8FF] text-[#6B21A8]'
                            }`}
                          >
                            {g.isAuto ? 'AUTO' : 'MANUAL'}
                          </span>
                        </td>
                        <td className="px-3 py-2.5 whitespace-nowrap tabular-nums">
                          {normalizeDateStr(g.date) || g.date || '-'}
                        </td>
                        <td className="px-3 py-2.5 min-w-[180px]">
                          <div>{g.narration || '—'}</div>
                          {g.ref_no && (
                            <div className="mt-0.5 text-[11px] text-[#61585A]">
                              Ref: {g.ref_no}
                            </div>
                          )}
                        </td>
                        <td className="px-3 py-2.5 min-w-[230px] space-y-1">
                          {g.lines.map((ln, idx) => {
                            const isDr = (Number(ln.debit) || 0) > 0;
                            const amt = isDr ? ln.debit : ln.credit;
                            return (
                              <div key={idx} className="leading-snug">
                                <span
                                  className={`mr-1 font-bold ${
                                    isDr ? 'text-[#1D4ED8]' : 'text-[#047857]'
                                  }`}
                                >
                                  {isDr ? 'Dr.' : 'Cr.'}
                                </span>
                                <strong>{ln.account}</strong> — Rs. {fmtNum(amt)}
                                {ln.remarks && (
                                  <span className="ml-1 text-[#61585A]">
                                    ({ln.remarks})
                                  </span>
                                )}
                              </div>
                            );
                          })}
                        </td>
                        <td className="px-3 py-2.5 text-right font-bold tabular-nums whitespace-nowrap">
                          {fmtNum(g.totalDr)}
                        </td>
                        <td className="px-3 py-2.5 text-right whitespace-nowrap space-x-1">
                          <button
                            type="button"
                            onClick={() => editJournalVoucher(g.jv_no)}
                            className="inline-flex items-center gap-0.5 rounded border border-[#E6DFD6] bg-white px-2 py-1 text-[11px] font-semibold text-[#181314] hover:border-[#6B182C]"
                          >
                            <Pencil className="h-3 w-3" />
                            <span>Edit</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => void handleDeleteJv(g.jv_no)}
                            className="inline-flex items-center gap-0.5 rounded border border-[#FECACA] bg-white px-2 py-1 text-[11px] font-semibold text-[#B91C1C] hover:bg-[#FEF2F2]"
                          >
                            <Trash2 className="h-3 w-3" />
                            <span>Delete</span>
                          </button>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* SUBTAB 3: SOLD BREAKDOWN */}
      {subTab === 'breakdown' && (
        <div
          id="admin-print-area"
          className="rounded-2xl border border-[#E6DFD6] bg-white p-4 sm:p-5 shadow-xs"
        >
          <div className="mb-3">
            <h3 className="font-display text-base font-semibold text-[#181314]">
              📋 Platform-wise Sold Breakdown
            </h3>
            <p className="mt-0.5 text-xs text-[#61585A]">
              Reconciles directly against <code>Sold</code> rows matching the active date &amp; platform filters.
            </p>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left text-xs">
              <thead>
                <tr className="border-b border-[#E6DFD6] bg-[#FAF8F5] text-[11px] font-bold uppercase text-[#61585A]">
                  <th className="px-3 py-2.5">Platform</th>
                  <th className="px-3 py-2.5 text-right">Rows</th>
                  <th className="px-3 py-2.5 text-right">Total Qty</th>
                  <th className="px-3 py-2.5 text-right">Total SP (Rs.)</th>
                  <th className="px-3 py-2.5 text-right">Settled SP (Rs.)</th>
                  <th className="px-3 py-2.5 text-right">Unsettled SP (Rs.)</th>
                  <th className="px-3 py-2.5 text-right">Cost Payable CP (Rs.)</th>
                  <th className="px-3 py-2.5 text-right">Profit (Rs.)</th>
                </tr>
              </thead>
              <tbody>
                {breakdownRows.length === 0 ? (
                  <tr>
                    <td colSpan={8} className="px-3 py-8 text-center text-[#61585A]">
                      No sold items match the current filters.
                    </td>
                  </tr>
                ) : (
                  breakdownRows.map((r) => (
                    <tr
                      key={r.platform}
                      className="border-b border-[#EFEAE2] hover:bg-[#FAF8F5]"
                    >
                      <td className="px-3 py-2.5 font-bold">{r.platform}</td>
                      <td className="px-3 py-2.5 text-right tabular-nums">{r.rows}</td>
                      <td className="px-3 py-2.5 text-right tabular-nums">{r.qty}</td>
                      <td className="px-3 py-2.5 text-right tabular-nums">
                        {fmtNum(r.sp)}
                      </td>
                      <td className="px-3 py-2.5 text-right tabular-nums">
                        {fmtNum(r.settled)}
                      </td>
                      <td className="px-3 py-2.5 text-right tabular-nums">
                        {fmtNum(r.unsettled)}
                      </td>
                      <td className="px-3 py-2.5 text-right tabular-nums">
                        {fmtNum(r.cp)}
                      </td>
                      <td className="px-3 py-2.5 text-right font-semibold tabular-nums">
                        {fmtNum(r.profit)}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
              {breakdownRows.length > 0 && (
                <tfoot>
                  <tr className="border-t-2 border-[#181314] bg-[#FAF8F5] font-extrabold">
                    <td className="px-3 py-2.5">TOTAL</td>
                    <td className="px-3 py-2.5 text-right tabular-nums">
                      {breakdownRows.reduce((s, x) => s + x.rows, 0)}
                    </td>
                    <td className="px-3 py-2.5 text-right tabular-nums">
                      {breakdownRows.reduce((s, x) => s + x.qty, 0)}
                    </td>
                    <td className="px-3 py-2.5 text-right tabular-nums">
                      {fmtNum(breakdownRows.reduce((s, x) => s + x.sp, 0))}
                    </td>
                    <td className="px-3 py-2.5 text-right tabular-nums">
                      {fmtNum(breakdownRows.reduce((s, x) => s + x.settled, 0))}
                    </td>
                    <td className="px-3 py-2.5 text-right tabular-nums">
                      {fmtNum(breakdownRows.reduce((s, x) => s + x.unsettled, 0))}
                    </td>
                    <td className="px-3 py-2.5 text-right tabular-nums">
                      {fmtNum(breakdownRows.reduce((s, x) => s + x.cp, 0))}
                    </td>
                    <td className="px-3 py-2.5 text-right tabular-nums">
                      {fmtNum(breakdownRows.reduce((s, x) => s + x.profit, 0))}
                    </td>
                  </tr>
                </tfoot>
              )}
            </table>
          </div>
        </div>
      )}

      {/* Account Ledger Modal (no backdrop outside-click close) */}
      {ledgerAcct && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={`Ledger for ${ledgerAcct}`}
          className="admin-no-print fixed inset-0 z-50 flex items-center justify-center p-4"
        >
          <div
            className="fixed inset-0 bg-[#181314]/55 backdrop-blur-xs"
            aria-hidden="true"
          />
          <div className="relative z-10 flex w-full max-w-4xl flex-col overflow-hidden rounded-2xl border border-[#E6DFD6] bg-white shadow-2xl max-h-[88vh]">
            <div className="flex items-start justify-between gap-3 border-b border-[#E6DFD6] px-5 py-4">
              <div>
                <h3 className="font-display text-lg font-semibold text-[#181314]">
                  {ledgerAcct}
                </h3>
                {activeLedgerRow && (
                  <p className="mt-0.5 text-xs text-[#61585A]">
                    Group: {activeLedgerRow.group} · Closing Balance:{' '}
                    <strong>
                      {fmtRs(activeLedgerRow.tbDr || activeLedgerRow.tbCr)}{' '}
                      {activeLedgerRow.tbDr >= activeLedgerRow.tbCr ? 'Dr' : 'Cr'}
                    </strong>
                  </p>
                )}
              </div>
              <button
                type="button"
                onClick={() => setLedgerAcct(null)}
                className="inline-flex h-8 items-center gap-1 rounded-lg border border-[#E6DFD6] px-3 text-xs font-semibold text-[#181314] hover:bg-[#FAF8F5]"
              >
                <X className="h-3.5 w-3.5" />
                <span>Close</span>
              </button>
            </div>

            <div className="overflow-auto p-5">
              <table className="w-full border-collapse text-left text-xs">
                <thead>
                  <tr className="border-b border-[#E6DFD6] bg-[#FAF8F5] text-[11px] font-bold uppercase text-[#61585A]">
                    <th className="px-3 py-2">Date</th>
                    <th className="px-3 py-2">Source</th>
                    <th className="px-3 py-2">Particulars</th>
                    <th className="px-3 py-2 text-right">Debit</th>
                    <th className="px-3 py-2 text-right">Credit</th>
                    <th className="px-3 py-2 text-right">Balance</th>
                  </tr>
                </thead>
                <tbody>
                  {activeLedgerItems.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="px-3 py-6 text-center text-[#61585A]">
                        No entries found.
                      </td>
                    </tr>
                  ) : (
                    (() => {
                      let running = 0;
                      return activeLedgerItems.map((it, idx) => {
                        running += it.dr - it.cr;
                        const balTxt = `${fmtNum(Math.abs(running))} ${
                          running >= 0 ? 'Dr' : 'Cr'
                        }`;
                        const jvMatch = /^JV-(.+)$/.exec(it.source);
                        return (
                          <tr key={idx} className="border-b border-[#EFEAE2]">
                            <td className="px-3 py-2 whitespace-nowrap tabular-nums">
                              {it.date}
                            </td>
                            <td className="px-3 py-2 whitespace-nowrap">
                              {jvMatch ? (
                                <button
                                  type="button"
                                  onClick={() => editJournalVoucher(jvMatch[1])}
                                  className="font-bold text-[#6B182C] hover:underline"
                                  title="Edit this JV"
                                >
                                  {it.source}
                                </button>
                              ) : (
                                <strong>{it.source}</strong>
                              )}
                            </td>
                            <td className="px-3 py-2">{it.desc}</td>
                            <td className="px-3 py-2 text-right tabular-nums">
                              {it.dr ? fmtNum(it.dr) : '—'}
                            </td>
                            <td className="px-3 py-2 text-right tabular-nums">
                              {it.cr ? fmtNum(it.cr) : '—'}
                            </td>
                            <td className="px-3 py-2 text-right font-bold tabular-nums">
                              {balTxt}
                            </td>
                          </tr>
                        );
                      });
                    })()
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* Apps Script Redeploy Guide Modal (no backdrop outside-click close) */}
      {redeployOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Redeploy Apps Script Instructions"
          className="admin-no-print fixed inset-0 z-50 flex items-center justify-center p-4"
        >
          <div
            className="fixed inset-0 bg-[#181314]/55 backdrop-blur-xs"
            aria-hidden="true"
          />
          <div className="relative z-10 w-full max-w-lg rounded-2xl border border-[#E6DFD6] bg-white p-6 shadow-2xl">
            <div className="flex items-center justify-between border-b border-[#E6DFD6] pb-3.5">
              <div className="flex items-center gap-2">
                <AlertTriangle className="h-5 w-5 text-[#B45309]" />
                <h3 className="font-display text-lg font-semibold text-[#181314]">
                  Redeploy Apps Script to Save Journal Vouchers
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setRedeployOpen(false)}
                className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-[#61585A] hover:bg-[#FAF8F5]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <ol className="mt-4 list-decimal space-y-2 pl-5 text-xs leading-relaxed text-[#181314]">
              <li>
                Open your{' '}
                <a
                  href={`${SHEET_BASE_URL}?gid=${JOURNAL_GID}#gid=${JOURNAL_GID}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="font-semibold text-[#6B182C] underline"
                >
                  Sujan Store List Google Sheet
                </a>{' '}
                → <strong>Extensions → Apps Script</strong>.
              </li>
              <li>
                Replace the script code with the updated <code>apps_script.gs</code> and save (Ctrl+S).
              </li>
              <li>
                Click <strong>Deploy → Manage deployments → Edit (pencil) → Version: New version → Deploy</strong>.
              </li>
              <li>
                Click <strong>Refresh</strong> on this tab.
              </li>
            </ol>
            <div className="mt-5 flex justify-end">
              <button
                type="button"
                onClick={() => setRedeployOpen(false)}
                className="inline-flex h-9 items-center rounded-xl bg-[#6B182C] px-4 text-xs font-semibold text-white"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      <AdminSetupModal
        open={setupOpen}
        onClose={() => setSetupOpen(false)}
        onSaved={() => void loadData()}
        showQrFields={false}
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
