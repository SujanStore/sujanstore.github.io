import {
  Check,
  ChevronLeft,
  ChevronRight,
  CloudUpload,
  ExternalLink,
  FolderOpen,
  Pencil,
  Plus,
  RefreshCw,
  Search,
  Settings,
  SlidersHorizontal,
  Star,
  Trash2,
  X,
} from 'lucide-react';
import { type FormEvent, useCallback, useEffect, useMemo, useState } from 'react';
import {
  DRIVE_ROOT_URL,
  INV_GID,
  type InvProduct,
  SHEET_BASE_URL,
  fetchInventoryProducts,
  getGasConfig,
  getNextPdtCode,
  parseCatalogImageIds,
  postGasAction,
} from '../../lib/inventoryApi';
import { AdminSetupModal } from './AdminSetupModal';

type StatusFilter = 'all' | 'Available' | 'Not Available' | 'unmarked';
type DriveFilter = 'all' | 'yes' | 'no' | 'highlight';

interface ProductFormState {
  row: number | null;
  code: string;
  group: string;
  name: string;
  cost: string;
  daraz_sp: string;
  status: string;
  in_drive: boolean;
  image_url: string;
}

export function AdminInventoryTab() {
  const [products, setProducts] = useState<InvProduct[]>([]);
  const [loading, setLoading] = useState(true);
  const [fromGas, setFromGas] = useState(false);
  const [connMsg, setConnMsg] = useState('Connecting to Google Sheet...');
  const [toast, setToast] = useState<string | null>(null);

  const [search, setSearch] = useState('');
  const [groupFilter, setGroupFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all');
  const [driveFilter, setDriveFilter] = useState<DriveFilter>('all');
  const [mobileToolsOpen, setMobileToolsOpen] = useState(false);

  const [imgIndices, setImgIndices] = useState<Record<string, number>>({});
  const [fallbackTried, setFallbackTried] = useState<Record<string, boolean>>({});

  const [setupOpen, setSetupOpen] = useState(false);
  const [modalOpen, setModalOpen] = useState(false);
  const [savingProduct, setSavingProduct] = useState(false);
  const [syncingDrive, setSyncingDrive] = useState(false);

  const [form, setForm] = useState<ProductFormState>({
    row: null,
    code: '',
    group: '',
    name: '',
    cost: '',
    daraz_sp: '',
    status: '',
    in_drive: false,
    image_url: '',
  });

  const [lbRow, setLbRow] = useState<number | null>(null);
  const [lbIdx, setLbIdx] = useState(0);
  const [lbFallbackTried, setLbFallbackTried] = useState(false);
  const [lbSelectedIds, setLbSelectedIds] = useState<string[]>([]);
  const [savingCatalogImgs, setSavingCatalogImgs] = useState(false);

  const showToast = useCallback((msg: string) => {
    setToast(msg);
  }, []);

  useEffect(() => {
    if (!toast) return;
    const t = window.setTimeout(() => setToast(null), 2600);
    return () => window.clearTimeout(t);
  }, [toast]);

  const loadProducts = useCallback(async () => {
    setLoading(true);
    try {
      const cfg = getGasConfig();
      const res = await fetchInventoryProducts();
      setProducts(res.products);
      setFromGas(res.fromGas);
      setConnMsg(
        res.fromGas
          ? `Connected to Google Sheet via Apps Script (${res.products.length} items)`
          : cfg.url
            ? `Read-only CSV fallback (${res.products.length} items) — Check Apps Script URL`
            : `Read-only CSV (${res.products.length} items) — Connect ⚙ Sheet Setup to save edits`
      );
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Failed to load inventory';
      setConnMsg(`Error: ${msg}`);
      showToast(msg);
    } finally {
      setLoading(false);
    }
  }, [showToast]);

  useEffect(() => {
    void loadProducts();
  }, [loadProducts]);

  const stats = useMemo(() => {
    const total = products.length;
    const avail = products.filter((p) => p.status === 'Available').length;
    const unavail = products.filter((p) => p.status === 'Not Available').length;
    const unmarked = total - avail - unavail;
    const inDrive = products.filter((p) => p.in_drive).length;
    const highlighted = products.filter((p) => p.highlight).length;
    return { total, avail, unavail, unmarked, inDrive, highlighted };
  }, [products]);

  const groups = useMemo(
    () => Array.from(new Set(products.map((p) => p.group).filter(Boolean))).sort(),
    [products]
  );

  const filteredProducts = useMemo(() => {
    const q = search.trim().toLowerCase();
    return products.filter((p) => {
      if (
        q &&
        !p.code.toLowerCase().includes(q) &&
        !p.name.toLowerCase().includes(q) &&
        !p.group.toLowerCase().includes(q)
      ) {
        return false;
      }
      if (groupFilter && p.group !== groupFilter) return false;
      if (statusFilter === 'unmarked' && p.status !== '') return false;
      if (statusFilter !== 'all' && statusFilter !== 'unmarked' && p.status !== statusFilter) {
        return false;
      }
      if (driveFilter === 'yes' && !p.in_drive) return false;
      if (driveFilter === 'no' && p.in_drive) return false;
      if (driveFilter === 'highlight' && !p.highlight) return false;
      return true;
    });
  }, [products, search, groupFilter, statusFilter, driveFilter]);

  const requireGasUrl = useCallback((): boolean => {
    if (!getGasConfig().url) {
      showToast('Configure Apps Script URL in ⚙ Sheet Setup to save changes');
      setSetupOpen(true);
      return false;
    }
    return true;
  }, [showToast]);

  const handleSetStatus = useCallback(
    async (row: number, status: string) => {
      if (!requireGasUrl()) return;
      const target = products.find((p) => p.row === row);
      if (!target) return;
      const prevStatus = target.status;
      setProducts((prev) => prev.map((p) => (p.row === row ? { ...p, status } : p)));
      try {
        const out = await postGasAction({ action: 'update_status', row, status });
        if (!out.ok) throw new Error(out.error || 'Failed to update status');
        showToast(`${target.code}: ${status || 'Status cleared'}`);
      } catch (err) {
        setProducts((prev) =>
          prev.map((p) => (p.row === row ? { ...p, status: prevStatus } : p))
        );
        showToast(err instanceof Error ? err.message : 'Update failed');
      }
    },
    [products, requireGasUrl, showToast]
  );

  const handleSetInDrive = async (row: number, inDrive: boolean) => {
    if (!requireGasUrl()) return;
    const target = products.find((p) => p.row === row);
    if (!target) return;
    const prevVal = target.in_drive;
    setProducts((prev) =>
      prev.map((p) => (p.row === row ? { ...p, in_drive: inDrive } : p))
    );
    try {
      const out = await postGasAction({
        action: 'update_in_drive',
        row,
        in_drive: inDrive,
      });
      if (!out.ok) throw new Error(out.error || 'Failed to update In Drive');
      showToast(`${target.code}: In Drive = ${inDrive ? 'TRUE' : 'FALSE'}`);
    } catch (err) {
      setProducts((prev) =>
        prev.map((p) => (p.row === row ? { ...p, in_drive: prevVal } : p))
      );
      showToast(err instanceof Error ? err.message : 'Update failed');
    }
  };

  const handleSetHighlight = async (row: number, hl: boolean) => {
    if (!requireGasUrl()) return;
    const target = products.find((p) => p.row === row);
    if (!target) return;
    const prevVal = target.highlight;
    setProducts((prev) =>
      prev.map((p) => (p.row === row ? { ...p, highlight: hl } : p))
    );
    try {
      const out = await postGasAction({
        action: 'update_highlight',
        row,
        highlight: hl,
      });
      if (!out.ok) throw new Error(out.error || 'Failed to update highlight');
      showToast(
        `${target.code}: ${hl ? '★ Added to Banner Highlight' : 'Removed from Banner Highlight'}`
      );
    } catch (err) {
      setProducts((prev) =>
        prev.map((p) => (p.row === row ? { ...p, highlight: prevVal } : p))
      );
      showToast(err instanceof Error ? err.message : 'Update failed');
    }
  };

  const openAddModal = () => {
    if (!requireGasUrl()) return;
    setForm({
      row: null,
      code: getNextPdtCode(products),
      group: '',
      name: '',
      cost: '',
      daraz_sp: '',
      status: '',
      in_drive: false,
      image_url: '',
    });
    setModalOpen(true);
  };

  const openEditModal = (p: InvProduct) => {
    if (!requireGasUrl()) return;
    setForm({
      row: p.row,
      code: p.code,
      group: p.group,
      name: p.name,
      cost: p.cost,
      daraz_sp: p.daraz_sp,
      status: p.status,
      in_drive: p.in_drive,
      image_url: p.image_url,
    });
    setModalOpen(true);
  };

  const handleSaveModal = async (e: FormEvent) => {
    e.preventDefault();
    const code = form.code.trim();
    const name = form.name.trim();
    if (!code || !name) {
      showToast('Pdt Code and Product Name are required');
      return;
    }
    setSavingProduct(true);
    try {
      const out = await postGasAction({
        action: form.row ? 'edit_product' : 'add_product',
        row: form.row,
        code,
        group: form.group.trim(),
        name,
        cost: form.cost.trim(),
        daraz_sp: form.daraz_sp.trim(),
        status: form.status,
        in_drive: form.in_drive,
        image_url: form.image_url.trim(),
      });
      if (!out.ok) throw new Error(out.error || 'Failed to save product');
      setModalOpen(false);
      showToast(form.row ? `Updated ${code}` : `Added ${code}`);
      await loadProducts();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Save failed');
    } finally {
      setSavingProduct(false);
    }
  };

  const handleDeleteProduct = async (p: InvProduct) => {
    if (!requireGasUrl()) return;
    if (!window.confirm(`Delete "${p.code} — ${p.name}" (Row ${p.row}) from Google Sheet?`)) {
      return;
    }
    try {
      showToast(`Deleting ${p.code}...`);
      const out = await postGasAction({ action: 'delete_product', row: p.row });
      if (!out.ok) throw new Error(out.error || 'Delete failed');
      showToast(`Deleted ${p.code}`);
      await loadProducts();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Delete failed');
    }
  };

  const handleSyncDriveImages = async () => {
    if (!requireGasUrl()) return;
    setSyncingDrive(true);
    try {
      showToast('Syncing Drive folders to Sheet...');
      const out = await postGasAction<{
        updated?: number;
        workflow_triggered?: boolean;
        workflow_error?: string;
      }>({
        action: 'sync_drive_images',
      });
      if (!out.ok) throw new Error(out.error || 'Sync failed');
      const linkedMsg = `Linked ${out.updated ?? 0} product image(s) from Drive`;
      if (out.workflow_triggered) {
        showToast(`${linkedMsg} · Website sync started (~2 min)`);
      } else if (out.workflow_error) {
        showToast(`${linkedMsg} · Website sync skipped (${out.workflow_error})`);
      } else {
        showToast(linkedMsg);
      }
      await loadProducts();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Sync failed');
    } finally {
      setSyncingDrive(false);
    }
  };

  const stepCardImg = (code: string, delta: number, total: number) => {
    if (total <= 1) return;
    setImgIndices((prev) => ({
      ...prev,
      [code]: ((prev[code] || 0) + delta + total) % total,
    }));
  };

  const lbProduct = useMemo(
    () => (lbRow !== null ? products.find((p) => p.row === lbRow) ?? null : null),
    [lbRow, products]
  );

  const openLightbox = (p: InvProduct) => {
    if (!p.fullImgs.length) return;
    setLbRow(p.row);
    setLbIdx(imgIndices[p.code] || 0);
    setLbFallbackTried(false);
    setLbSelectedIds(parseCatalogImageIds(p.catalog_images));
  };

  const toggleCatalogImage = (driveId: string) => {
    if (!driveId) {
      showToast('This photo has no Drive ID — sync Drive first.');
      return;
    }
    setLbSelectedIds((prev) => {
      if (prev.includes(driveId)) {
        return prev.filter((id) => id !== driveId);
      }
      if (prev.length >= 4) {
        showToast('Max 4 images on product page — remove one first.');
        return prev;
      }
      return [...prev, driveId];
    });
  };

  const setCatalogCover = (driveId: string) => {
    if (!driveId) return;
    setLbSelectedIds((prev) => [driveId, ...prev.filter((id) => id !== driveId)].slice(0, 4));
  };

  const handleSaveCatalogImages = async (product: InvProduct) => {
    if (!requireGasUrl()) return;
    setSavingCatalogImgs(true);
    try {
      const out = await postGasAction<{
        catalog_images?: string;
        workflow_triggered?: boolean;
        workflow_error?: string;
      }>({
        action: 'update_catalog_images',
        row: product.row,
        code: product.code,
        ids: lbSelectedIds,
        publish: true,
      });
      if (!out.ok) throw new Error(out.error || 'Save failed');
      const savedCsv = out.catalog_images ?? lbSelectedIds.join(',');
      setProducts((prev) =>
        prev.map((p) =>
          p.row === product.row
            ? {
                ...p,
                catalog_images: savedCsv,
                image_url:
                  lbSelectedIds.length > 0
                    ? `https://drive.google.com/thumbnail?id=${encodeURIComponent(lbSelectedIds[0])}&sz=w800`
                    : p.image_url,
              }
            : p
        )
      );
      const countLabel =
        lbSelectedIds.length > 0
          ? `Saved ${lbSelectedIds.length} product page image(s)`
          : 'Cleared custom selection (auto top 4)';
      if (out.workflow_triggered) {
        showToast(`${countLabel} · Publishing to website (~2 min)`);
      } else if (out.workflow_error) {
        showToast(`${countLabel} · Auto-publish skipped (${out.workflow_error})`);
      } else {
        showToast(countLabel);
      }
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Save failed');
    } finally {
      setSavingCatalogImgs(false);
    }
  };

  const lbStep = useCallback(
    (delta: number) => {
      if (!lbProduct || !lbProduct.fullImgs.length) return;
      setLbIdx(
        (prev) => (prev + delta + lbProduct.fullImgs.length) % lbProduct.fullImgs.length
      );
      setLbFallbackTried(false);
    },
    [lbProduct]
  );

  useEffect(() => {
    if (!lbProduct) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setLbRow(null);
      else if (e.key === 'ArrowLeft') lbStep(-1);
      else if (e.key === 'ArrowRight') lbStep(1);
      else if (e.key.toLowerCase() === 'a') void handleSetStatus(lbProduct.row, 'Available');
      else if (e.key.toLowerCase() === 'n') {
        void handleSetStatus(lbProduct.row, 'Not Available');
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [lbProduct, lbStep, handleSetStatus]);

  return (
    <section aria-label="Sheet1 Inventory Management" className="mt-6 space-y-5">
      {/* Top Toolbar */}
      <div className="rounded-2xl border border-[#E6DFD6] bg-white p-4 sm:p-5 shadow-xs space-y-4">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="font-display text-lg font-semibold text-[#181314]">
                Google Sheet Inventory (Sheet1)
              </h2>
              <span
                className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                  fromGas
                    ? 'bg-[#ECFDF5] text-[#047857]'
                    : 'bg-[#FFFBEB] text-[#B45309]'
                }`}
              >
                {fromGas ? 'Live Sync' : 'CSV Preview'}
              </span>
            </div>
            <p className="mt-0.5 text-xs text-[#61585A]">{connMsg}</p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <a
              href={DRIVE_ROOT_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-[#E6DFD6] bg-[#FAF8F5] px-3 text-xs font-semibold text-[#181314] hover:border-[#6B182C] hover:text-[#6B182C]"
            >
              <FolderOpen className="h-3.5 w-3.5" />
              <span>Drive Folder</span>
            </a>

            <a
              href={`${SHEET_BASE_URL}?gid=${INV_GID}#gid=${INV_GID}`}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-[#A7F3D0] bg-[#ECFDF5] px-3 text-xs font-semibold text-[#047857] hover:bg-[#D1FAE5]"
            >
              <ExternalLink className="h-3.5 w-3.5" />
              <span>Open Sheet1</span>
            </a>

            <a
              href="/sujan-store-inventory/"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-[#E6DFD6] bg-white px-3 text-xs font-semibold text-[#61585A] hover:text-[#181314]"
            >
              <ExternalLink className="h-3.5 w-3.5" />
              <span>Standalone View</span>
            </a>

            <button
              type="button"
              onClick={openAddModal}
              className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-[#1B8A4B] px-3.5 text-xs font-semibold text-white hover:bg-[#146C3A]"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>Add Product</span>
            </button>

            <button
              type="button"
              disabled={syncingDrive}
              onClick={() => void handleSyncDriveImages()}
              className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-[#E6DFD6] bg-white px-3 text-xs font-semibold text-[#181314] hover:border-[#6B182C] hover:text-[#6B182C] disabled:opacity-60"
            >
              <CloudUpload className="h-3.5 w-3.5" />
              <span>{syncingDrive ? 'Syncing...' : 'Sync Drive'}</span>
            </button>

            <button
              type="button"
              onClick={() => void loadProducts()}
              className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-[#6B182C] px-3.5 text-xs font-semibold text-white hover:bg-[#4D0F1E]"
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
              <span>Sheet Setup</span>
            </button>
          </div>
        </div>

        {/* KPI Pills */}
        <div className="flex flex-wrap gap-2 text-xs font-semibold">
          <span className="rounded-full bg-[#FAF8F5] border border-[#E6DFD6] px-3 py-1 text-[#181314]">
            Total: {stats.total}
          </span>
          <span className="rounded-full bg-[#ECFDF5] px-3 py-1 text-[#047857]">
            Available: {stats.avail}
          </span>
          <span className="rounded-full bg-[#FEF2F2] px-3 py-1 text-[#B91C1C]">
            Not Available: {stats.unavail}
          </span>
          <span className="rounded-full bg-[#FFFBEB] px-3 py-1 text-[#B45309]">
            Unmarked: {stats.unmarked}
          </span>
          <span className="rounded-full bg-[#F5F1EB] px-3 py-1 text-[#61585A]">
            In Drive: {stats.inDrive}
          </span>
          <span className="rounded-full bg-[#F9EFF1] px-3 py-1 text-[#6B182C]">
            ★ Highlighted: {stats.highlighted}
          </span>
        </div>

        {/* Search + Mobile Filter Toggle */}
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
          <div className="relative flex-1 max-w-md">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#61585A]" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search Pdt Code, Name, or Group..."
              className="h-10 w-full rounded-xl border border-[#E6DFD6] bg-[#FAF8F5] pl-10 pr-4 text-base sm:text-xs text-[#181314] focus:border-[#6B182C] focus:bg-white focus:outline-none"
            />
          </div>

          <button
            type="button"
            onClick={() => setMobileToolsOpen((v) => !v)}
            className="inline-flex h-10 items-center justify-center gap-1.5 rounded-xl border border-[#E6DFD6] bg-white px-3 text-xs font-semibold text-[#181314] sm:hidden"
          >
            <SlidersHorizontal className="h-3.5 w-3.5" />
            <span>{mobileToolsOpen ? 'Hide Filters ▴' : 'Filters & Group ▾'}</span>
          </button>

          <select
            value={groupFilter}
            onChange={(e) => setGroupFilter(e.target.value)}
            className={`${
              mobileToolsOpen ? 'block' : 'hidden'
            } sm:block h-10 rounded-xl border border-[#E6DFD6] bg-white px-3 text-base sm:text-xs font-semibold text-[#181314] focus:border-[#6B182C] focus:outline-none`}
          >
            <option value="">All Groups</option>
            {groups.map((g) => (
              <option key={g} value={g}>
                {g}
              </option>
            ))}
          </select>
        </div>

        <div
          className={`${
            mobileToolsOpen ? 'flex' : 'hidden'
          } sm:flex flex-col gap-2.5 lg:flex-row lg:items-center lg:justify-between`}
        >
          <div className="no-scrollbar flex items-center gap-1.5 overflow-x-auto pb-1">
            {(
              [
                ['all', 'All'],
                ['Available', 'Available'],
                ['Not Available', 'Not Available'],
                ['unmarked', 'Unmarked'],
              ] as const
            ).map(([key, label]) => (
              <button
                key={key}
                type="button"
                onClick={() => setStatusFilter(key)}
                className={`h-8 rounded-lg px-3 text-xs font-semibold whitespace-nowrap shrink-0 transition-colors ${
                  statusFilter === key
                    ? 'bg-[#6B182C] text-white'
                    : 'border border-[#E6DFD6] bg-[#FAF8F5] text-[#61585A] hover:text-[#181314]'
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          <div className="no-scrollbar flex items-center gap-1.5 overflow-x-auto pb-1">
            {(
              [
                ['all', 'All Drive'],
                ['yes', 'In Drive'],
                ['no', 'Not in Drive'],
                ['highlight', '★ Highlighted'],
              ] as const
            ).map(([key, label]) => (
              <button
                key={key}
                type="button"
                onClick={() => setDriveFilter(key)}
                className={`h-8 rounded-lg px-3 text-xs font-semibold whitespace-nowrap shrink-0 transition-colors ${
                  driveFilter === key
                    ? 'bg-[#4B0E1E] text-[#E6C97E]'
                    : 'border border-[#E6DFD6] bg-white text-[#61585A] hover:text-[#181314]'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Product Grid */}
      {loading && products.length === 0 ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {[0, 1, 2, 3, 4, 5, 6, 7].map((i) => (
            <div
              key={i}
              className="h-80 animate-pulse rounded-2xl border border-[#E6DFD6] bg-white"
            />
          ))}
        </div>
      ) : filteredProducts.length === 0 ? (
        <div className="rounded-2xl border border-[#E6DFD6] bg-white p-12 text-center text-sm text-[#61585A]">
          No matching products found.
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4">
          {filteredProducts.map((p) => {
            const idx = imgIndices[p.code] || 0;
            const hasImgs = p.imgs.length > 0;
            const imgKey = `${p.code}:${idx}`;
            const rawImg = hasImgs ? p.imgs[idx % p.imgs.length] : '';
            const fbImg = hasImgs ? p.fallbackImgs[idx % p.fallbackImgs.length] || '' : '';
            const displaySrc = fallbackTried[imgKey] && fbImg ? fbImg : rawImg;

            const cardBorder =
              p.status === 'Available'
                ? 'border-[#86EFAC]'
                : p.status === 'Not Available'
                  ? 'border-[#FCA5A5] opacity-90'
                  : 'border-[#E6DFD6]';

            return (
              <article
                key={`${p.row}-${p.code}`}
                className={`flex flex-col overflow-hidden rounded-2xl border-2 bg-white shadow-xs transition-shadow hover:shadow-md ${cardBorder}`}
              >
                <div
                  onClick={() => openLightbox(p)}
                  className={`relative aspect-square w-full overflow-hidden bg-[#FAF8F5] flex items-center justify-center ${
                    hasImgs ? 'cursor-zoom-in' : ''
                  }`}
                >
                  <span className="absolute left-2.5 top-2.5 z-10 rounded-md bg-[#181314]/80 px-2 py-0.5 text-[11px] font-bold text-white tabular-nums">
                    {p.code}
                  </span>
                  <span
                    className={`absolute right-2.5 top-2.5 z-10 rounded-md px-2 py-0.5 text-[11px] font-bold ${
                      p.status === 'Available'
                        ? 'bg-[#1B8A4B] text-white'
                        : p.status === 'Not Available'
                          ? 'bg-[#DC2626] text-white'
                          : 'bg-[#FFFBEB] text-[#B45309]'
                    }`}
                  >
                    {p.status || 'Unmarked'}
                  </span>

                  {hasImgs ? (
                    <img
                      src={displaySrc}
                      alt={p.name || p.code}
                      loading="lazy"
                      referrerPolicy="no-referrer"
                      onError={() => {
                        if (!fallbackTried[imgKey] && fbImg && fbImg !== rawImg) {
                          setFallbackTried((prev) => ({ ...prev, [imgKey]: true }));
                        }
                      }}
                      className="h-full w-full object-contain"
                    />
                  ) : (
                    <div className="p-4 text-center text-xs text-[#61585A]">
                      No Drive image
                      <div className="mt-0.5 font-semibold">({p.code})</div>
                    </div>
                  )}

                  {p.imgs.length > 1 && (
                    <div
                      onClick={(e) => e.stopPropagation()}
                      className="absolute bottom-2.5 right-2.5 z-10 flex items-center gap-1 rounded-full bg-[#181314]/75 px-2 py-0.5 text-[11px] font-semibold text-white"
                    >
                      <button
                        type="button"
                        onClick={() => stepCardImg(p.code, -1, p.imgs.length)}
                        className="px-1 hover:text-[#E6C97E]"
                      >
                        ‹
                      </button>
                      <span className="tabular-nums">
                        {(idx % p.imgs.length) + 1}/{p.imgs.length}
                      </span>
                      <button
                        type="button"
                        onClick={() => stepCardImg(p.code, 1, p.imgs.length)}
                        className="px-1 hover:text-[#E6C97E]"
                      >
                        ›
                      </button>
                    </div>
                  )}
                </div>

                <div className="flex flex-1 flex-col gap-2 p-3.5">
                  <div className="flex items-center justify-between text-[11px] text-[#61585A]">
                    <span className="truncate font-medium">
                      {p.group || 'Uncategorized'}
                    </span>
                    <span className="shrink-0">
                      <a
                        href={p.driveFolderUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="font-semibold text-[#6B182C] hover:underline"
                      >
                        📁 Drive
                      </a>{' '}
                      · Row {p.row}
                    </span>
                  </div>

                  <h3 className="line-clamp-2 text-sm font-bold leading-snug text-[#181314]">
                    {p.name || p.code}
                  </h3>

                  <div className="flex flex-wrap gap-x-3 gap-y-1 text-[11px] text-[#61585A] tabular-nums">
                    <span>
                      Daraz SP: <strong className="text-[#181314]">{p.daraz_sp || '-'}</strong>
                    </span>
                    <span>
                      Cost: <strong className="text-[#181314]">{p.cost || '-'}</strong>
                    </span>
                    <span>
                      Profit: <strong className="text-[#181314]">{p.net_profit || '-'}</strong>
                    </span>
                  </div>

                  <div className="mt-auto grid grid-cols-2 gap-1.5 pt-2">
                    <button
                      type="button"
                      onClick={() => void handleSetStatus(p.row, 'Available')}
                      className={`inline-flex h-8 items-center justify-center gap-1 rounded-lg border text-xs font-semibold transition-colors ${
                        p.status === 'Available'
                          ? 'border-[#1B8A4B] bg-[#1B8A4B] text-white'
                          : 'border-[#E6DFD6] bg-white text-[#181314] hover:border-[#1B8A4B] hover:text-[#1B8A4B]'
                      }`}
                    >
                      <Check className="h-3.5 w-3.5" />
                      <span>Available</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => void handleSetStatus(p.row, 'Not Available')}
                      className={`inline-flex h-8 items-center justify-center gap-1 rounded-lg border text-xs font-semibold transition-colors ${
                        p.status === 'Not Available'
                          ? 'border-[#DC2626] bg-[#DC2626] text-white'
                          : 'border-[#E6DFD6] bg-white text-[#181314] hover:border-[#DC2626] hover:text-[#DC2626]'
                      }`}
                    >
                      <X className="h-3.5 w-3.5" />
                      <span>Not Avail</span>
                    </button>
                  </div>

                  <button
                    type="button"
                    onClick={() => void handleSetHighlight(p.row, !p.highlight)}
                    className={`inline-flex h-8 w-full items-center justify-center gap-1 rounded-lg border text-[11px] font-semibold transition-colors ${
                      p.highlight
                        ? 'border-[#C9A24D] bg-[#FBF6E8] text-[#8F6A24]'
                        : 'border-[#E6DFD6] bg-[#FAF8F5] text-[#61585A] hover:text-[#8F6A24]'
                    }`}
                  >
                    <Star className={`h-3 w-3 ${p.highlight ? 'fill-[#C9A24D]' : ''}`} />
                    <span>
                      {p.highlight ? 'Highlighted in Banner' : 'Add to Banner Highlight'}
                    </span>
                  </button>

                  <div className="flex items-center justify-between border-t border-[#EFEAE2] pt-2 text-[11px]">
                    <label className="inline-flex cursor-pointer items-center gap-1.5 font-medium text-[#61585A]">
                      <input
                        type="checkbox"
                        checked={p.in_drive}
                        onChange={(e) => void handleSetInDrive(p.row, e.target.checked)}
                        className="accent-[#6B182C]"
                      />
                      <span>In Drive</span>
                    </label>

                    <div className="flex items-center gap-2 font-semibold">
                      {p.status && (
                        <button
                          type="button"
                          onClick={() => void handleSetStatus(p.row, '')}
                          className="text-[#61585A] hover:text-[#181314]"
                        >
                          Clear
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => openEditModal(p)}
                        className="inline-flex items-center gap-0.5 text-[#6B182C] hover:underline"
                      >
                        <Pencil className="h-3 w-3" />
                        <span>Edit</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => void handleDeleteProduct(p)}
                        className="inline-flex items-center gap-0.5 text-[#B91C1C] hover:underline"
                      >
                        <Trash2 className="h-3 w-3" />
                        <span>Delete</span>
                      </button>
                    </div>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Add / Edit Product Modal (no backdrop outside-click close) */}
      {modalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={form.row ? `Edit ${form.code}` : 'Add Product'}
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
        >
          <div
            className="fixed inset-0 bg-[#181314]/55 backdrop-blur-xs"
            aria-hidden="true"
          />
          <div className="relative z-10 w-full max-w-lg rounded-2xl border border-[#E6DFD6] bg-white p-6 shadow-2xl max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-[#E6DFD6] pb-3.5">
              <h3 className="font-display text-lg font-semibold text-[#181314]">
                {form.row ? `Edit ${form.code}` : 'Add New Product'}
              </h3>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-[#61585A] hover:bg-[#FAF8F5]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={(e) => void handleSaveModal(e)} className="mt-4 space-y-3.5">
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-semibold text-[#181314]">
                    Pdt Code *
                  </label>
                  <input
                    type="text"
                    required
                    value={form.code}
                    onChange={(e) => setForm({ ...form, code: e.target.value })}
                    placeholder="e.g. SS25-269"
                    className="mt-1 h-10 w-full rounded-xl border border-[#E6DFD6] bg-[#FAF8F5] px-3 text-base sm:text-xs"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#181314]">
                    Product Group
                  </label>
                  <input
                    type="text"
                    value={form.group}
                    onChange={(e) => setForm({ ...form, group: e.target.value })}
                    placeholder="e.g. Bag, Mala, Dhago"
                    className="mt-1 h-10 w-full rounded-xl border border-[#E6DFD6] bg-[#FAF8F5] px-3 text-base sm:text-xs"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#181314]">
                  Product Name *
                </label>
                <input
                  type="text"
                  required
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  placeholder="e.g. Makhmal Bag 29"
                  className="mt-1 h-10 w-full rounded-xl border border-[#E6DFD6] bg-[#FAF8F5] px-3 text-base sm:text-xs"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-[#181314]">Cost</label>
                  <input
                    type="text"
                    value={form.cost}
                    onChange={(e) => setForm({ ...form, cost: e.target.value })}
                    placeholder="0"
                    className="mt-1 h-10 w-full rounded-xl border border-[#E6DFD6] bg-[#FAF8F5] px-3 text-base sm:text-xs"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#181314]">Daraz SP</label>
                  <input
                    type="text"
                    value={form.daraz_sp}
                    onChange={(e) => setForm({ ...form, daraz_sp: e.target.value })}
                    placeholder="0"
                    className="mt-1 h-10 w-full rounded-xl border border-[#E6DFD6] bg-[#FAF8F5] px-3 text-base sm:text-xs"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 items-center">
                <div>
                  <label className="block text-xs font-semibold text-[#181314]">Status</label>
                  <select
                    value={form.status}
                    onChange={(e) => setForm({ ...form, status: e.target.value })}
                    className="mt-1 h-10 w-full rounded-xl border border-[#E6DFD6] bg-[#FAF8F5] px-3 text-base sm:text-xs"
                  >
                    <option value="">Unmarked</option>
                    <option value="Available">Available</option>
                    <option value="Not Available">Not Available</option>
                  </select>
                </div>
                <label className="inline-flex cursor-pointer items-center gap-2 pt-4 text-xs font-semibold text-[#181314]">
                  <input
                    type="checkbox"
                    checked={form.in_drive}
                    onChange={(e) => setForm({ ...form, in_drive: e.target.checked })}
                    className="accent-[#6B182C]"
                  />
                  <span>In Drive (Col M)</span>
                </label>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#181314]">
                  Image URL (optional — leave blank to auto-link from Drive)
                </label>
                <input
                  type="text"
                  value={form.image_url}
                  onChange={(e) => setForm({ ...form, image_url: e.target.value })}
                  placeholder="Auto-linked from Drive folder, or paste Drive link"
                  className="mt-1 h-10 w-full rounded-xl border border-[#E6DFD6] bg-[#FAF8F5] px-3 text-base sm:text-xs"
                />
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-[#EFEAE2]">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="inline-flex h-10 items-center justify-center rounded-xl border border-[#E6DFD6] px-4 text-xs font-semibold text-[#181314] hover:bg-[#FAF8F5]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={savingProduct}
                  className="inline-flex h-10 items-center justify-center rounded-xl bg-[#6B182C] px-5 text-xs font-semibold text-white hover:bg-[#4D0F1E] disabled:opacity-60"
                >
                  {savingProduct ? 'Saving...' : 'Save Product'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Photo Lightbox Modal (no backdrop outside-click close) */}
      {lbProduct && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={`${lbProduct.code} image viewer`}
          className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6"
        >
          <div
            className="fixed inset-0 bg-[#181314]/80 backdrop-blur-xs"
            aria-hidden="true"
          />
          <div className="relative z-10 flex w-full max-w-4xl flex-col overflow-hidden rounded-2xl bg-white shadow-2xl max-h-[92vh]">
            <div className="flex items-center justify-between border-b border-[#E6DFD6] px-4 py-3">
              <strong className="text-sm font-bold text-[#181314]">
                {lbProduct.code} — {lbProduct.name}
              </strong>
              <button
                type="button"
                onClick={() => setLbRow(null)}
                className="inline-flex h-8 items-center gap-1 rounded-lg border border-[#E6DFD6] px-2.5 text-xs font-semibold text-[#181314] hover:bg-[#FAF8F5]"
              >
                <X className="h-3.5 w-3.5" />
                <span>Close (Esc)</span>
              </button>
            </div>

            <div className="relative flex flex-1 items-center justify-center bg-[#181314] min-h-[200px] max-h-[54vh]">
              {lbProduct.fullImgs.length > 1 && (
                <button
                  type="button"
                  onClick={() => lbStep(-1)}
                  className="absolute left-3 z-10 inline-flex h-10 w-10 items-center justify-center rounded-full bg-white/15 text-white hover:bg-white/30"
                >
                  <ChevronLeft className="h-5 w-5" />
                </button>
              )}

              <img
                src={
                  lbFallbackTried && lbProduct.fallbackImgs[lbIdx % lbProduct.fullImgs.length]
                    ? lbProduct.fallbackImgs[lbIdx % lbProduct.fullImgs.length]
                    : lbProduct.fullImgs[lbIdx % lbProduct.fullImgs.length]
                }
                alt={lbProduct.name}
                referrerPolicy="no-referrer"
                onError={() => {
                  if (!lbFallbackTried) setLbFallbackTried(true);
                }}
                className="max-h-[52vh] max-w-full object-contain"
              />

              {lbProduct.fullImgs.length > 1 && (
                <button
                  type="button"
                  onClick={() => lbStep(1)}
                  className="absolute right-3 z-10 inline-flex h-10 w-10 items-center justify-center rounded-full bg-white/15 text-white hover:bg-white/30"
                >
                  <ChevronRight className="h-5 w-5" />
                </button>
              )}
            </div>

            <div className="border-t border-[#E6DFD6] bg-[#FAF8F5] px-4 py-2.5">
              {(() => {
                const curIdx = lbIdx % lbProduct.fullImgs.length;
                const curDriveId = lbProduct.imgDriveIds[curIdx] || '';
                const curOrder = curDriveId ? lbSelectedIds.indexOf(curDriveId) : -1;
                const savedIds = parseCatalogImageIds(lbProduct.catalog_images);
                const isDirty = savedIds.join(',') !== lbSelectedIds.join(',');
                const hasSelectableIds = lbProduct.imgDriveIds.some(Boolean);
                return (
                  <div className="space-y-2.5">
                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-semibold text-[#181314]">
                          Product Page Photos ({lbSelectedIds.length}/4):
                        </span>
                        {hasSelectableIds && curDriveId ? (
                          <>
                            <button
                              type="button"
                              onClick={() => toggleCatalogImage(curDriveId)}
                              className={`inline-flex h-8 items-center gap-1 rounded-lg border px-2.5 font-semibold transition-colors ${
                                curOrder >= 0
                                  ? 'border-[#6B182C] bg-[#6B182C] text-white'
                                  : 'border-[#E6DFD6] bg-white text-[#181314] hover:border-[#6B182C]'
                              }`}
                            >
                              <Star className={`h-3.5 w-3.5 ${curOrder >= 0 ? 'fill-[#E6C97E] text-[#E6C97E]' : ''}`} />
                              <span>
                                {curOrder >= 0
                                  ? `Shown (#${curOrder + 1}) — Remove`
                                  : 'Show on Product Page'}
                              </span>
                            </button>
                            {curOrder > 0 && (
                              <button
                                type="button"
                                onClick={() => setCatalogCover(curDriveId)}
                                className="inline-flex h-8 items-center gap-1 rounded-lg border border-[#C9A24D] bg-[#FBF6E8] px-2.5 font-semibold text-[#8F6A24] hover:bg-[#F5E9C8]"
                              >
                                Make #1 Cover
                              </button>
                            )}
                          </>
                        ) : (
                          <span className="text-[#61585A]">
                            Sync Drive first to enable selecting photos
                          </span>
                        )}
                      </div>

                      {hasSelectableIds && (
                        <button
                          type="button"
                          disabled={savingCatalogImgs || (!isDirty && lbSelectedIds.length === 0)}
                          onClick={() => void handleSaveCatalogImages(lbProduct)}
                          className={`inline-flex h-8 items-center gap-1 rounded-lg px-3 font-semibold transition-colors disabled:opacity-55 ${
                            isDirty
                              ? 'bg-[#1B8A4B] text-white hover:bg-[#15723D]'
                              : 'border border-[#E6DFD6] bg-white text-[#181314] hover:border-[#1B8A4B]'
                          }`}
                        >
                          <Check className="h-3.5 w-3.5" />
                          <span>
                            {savingCatalogImgs
                              ? 'Saving...'
                              : isDirty
                                ? 'Save & Publish Selection'
                                : 'Publish Selection'}
                          </span>
                        </button>
                      )}
                    </div>

                    {lbProduct.imgs.length > 1 && (
                      <div className="no-scrollbar flex items-center gap-2 overflow-x-auto pb-0.5">
                        {lbProduct.imgs.map((thumb, i) => {
                          const dId = lbProduct.imgDriveIds[i] || '';
                          const order = dId ? lbSelectedIds.indexOf(dId) : -1;
                          const isCurrent = i === curIdx;
                          return (
                            <button
                              key={`${lbProduct.code}-lb-thumb-${i}`}
                              type="button"
                              onClick={() => {
                                setLbIdx(i);
                                setLbFallbackTried(false);
                              }}
                              className={`relative h-14 w-14 shrink-0 overflow-hidden rounded-lg border-2 bg-white transition-all ${
                                isCurrent
                                  ? 'border-[#6B182C] ring-2 ring-[#6B182C]/25'
                                  : order >= 0
                                    ? 'border-[#C9A24D]'
                                    : 'border-[#E6DFD6] opacity-75 hover:opacity-100'
                              }`}
                            >
                              <img
                                src={thumb}
                                alt={`${lbProduct.code} photo ${i + 1}`}
                                referrerPolicy="no-referrer"
                                className="h-full w-full object-contain"
                              />
                              {order >= 0 && (
                                <span className="absolute left-0.5 top-0.5 inline-flex h-4 min-w-[16px] items-center justify-center rounded bg-[#6B182C] px-1 text-[10px] font-bold text-white">
                                  {order + 1}
                                </span>
                              )}
                            </button>
                          );
                        })}
                      </div>
                    )}
                  </div>
                );
              })()}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#E6DFD6] px-4 py-3 text-xs">
              <div className="text-[#61585A]">
                Photo {(lbIdx % lbProduct.fullImgs.length) + 1} of {lbProduct.fullImgs.length} ·
                Group: {lbProduct.group || '-'} · Daraz SP: {lbProduct.daraz_sp || '-'}
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <a
                  href={lbProduct.driveFolderUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex h-8 items-center gap-1 rounded-lg border border-[#E6DFD6] px-3 font-semibold text-[#181314] hover:border-[#6B182C]"
                >
                  <FolderOpen className="h-3.5 w-3.5" />
                  <span>Drive Folder</span>
                </a>
                <button
                  type="button"
                  onClick={() => void handleSetStatus(lbProduct.row, 'Available')}
                  className={`inline-flex h-8 items-center gap-1 rounded-lg border px-3 font-semibold ${
                    lbProduct.status === 'Available'
                      ? 'border-[#1B8A4B] bg-[#1B8A4B] text-white'
                      : 'border-[#E6DFD6] text-[#181314] hover:border-[#1B8A4B]'
                  }`}
                >
                  ✓ Available (A)
                </button>
                <button
                  type="button"
                  onClick={() => void handleSetStatus(lbProduct.row, 'Not Available')}
                  className={`inline-flex h-8 items-center gap-1 rounded-lg border px-3 font-semibold ${
                    lbProduct.status === 'Not Available'
                      ? 'border-[#DC2626] bg-[#DC2626] text-white'
                      : 'border-[#E6DFD6] text-[#181314] hover:border-[#DC2626]'
                  }`}
                >
                  ✕ Not Available (N)
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      <AdminSetupModal
        open={setupOpen}
        onClose={() => setSetupOpen(false)}
        onSaved={() => void loadProducts()}
        showQrFields={false}
      />

      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-5 right-5 z-50 rounded-xl bg-[#181314] px-4 py-2.5 text-xs font-semibold text-white shadow-xl"
        >
          {toast}
        </div>
      )}
    </section>
  );
}
