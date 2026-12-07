import { Settings, Trash2, X } from 'lucide-react';
import { type FormEvent, useEffect, useState } from 'react';
import {
  DEFAULT_QR_DARAZ,
  DEFAULT_QR_LINKS,
  clearGasConfig,
  getGasConfig,
  saveGasConfig,
} from '../../lib/inventoryApi';

interface AdminSetupModalProps {
  open: boolean;
  onClose: () => void;
  onSaved: () => void;
  showQrFields?: boolean;
}

export function AdminSetupModal({
  open,
  onClose,
  onSaved,
  showQrFields = true,
}: AdminSetupModalProps) {
  const [url, setUrl] = useState('');
  const [pin, setPin] = useState('');
  const [qrLinks, setQrLinks] = useState(DEFAULT_QR_LINKS);
  const [qrDaraz, setQrDaraz] = useState(DEFAULT_QR_DARAZ);

  useEffect(() => {
    if (!open) return;
    const cfg = getGasConfig();
    setUrl(cfg.url);
    setPin(cfg.pin);
    setQrLinks(cfg.qrLinks);
    setQrDaraz(cfg.qrDaraz);
  }, [open]);

  if (!open) return null;

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    saveGasConfig({ url, pin, qrLinks, qrDaraz });
    onClose();
    onSaved();
  };

  const handleClear = () => {
    clearGasConfig();
    setUrl('');
    setPin('');
    onSaved();
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Google Sheet & QR Setup"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 admin-no-print"
    >
      {/* Backdrop intentionally does NOT close on outside click */}
      <div
        className="fixed inset-0 bg-[#181314]/55 backdrop-blur-xs"
        aria-hidden="true"
      />

      <div className="relative z-10 w-full max-w-lg rounded-2xl border border-[#E6DFD6] bg-white p-6 shadow-2xl max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between border-b border-[#E6DFD6] pb-3.5">
          <div className="flex items-center gap-2">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#F9EFF1] text-[#6B182C]">
              <Settings className="h-4 w-4" aria-hidden="true" />
            </div>
            <h2 className="font-display text-lg font-semibold text-[#181314]">
              Google Sheet &amp; Apps Script Setup
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close setup modal"
            className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-[#61585A] hover:bg-[#FAF8F5] hover:text-[#181314]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-4 space-y-4">
          <p className="text-xs leading-relaxed text-[#61585A]">
            Settings are saved locally in this browser and shared with{' '}
            <code className="rounded bg-[#FAF8F5] px-1.5 py-0.5 text-[#6B182C]">
              /sujan-store-inventory/
            </code>
            . Without an Apps Script URL, Inventory &amp; Reports load in read-only CSV mode.
          </p>

          <div>
            <label className="block text-xs font-semibold text-[#181314]">
              Apps Script Web App URL
            </label>
            <input
              type="url"
              value={url}
              onChange={(e) => setUrl(e.target.value)}
              placeholder="https://script.google.com/macros/s/.../exec"
              className="mt-1 h-10 w-full rounded-xl border border-[#E6DFD6] bg-[#FAF8F5] px-3 text-base sm:text-xs text-[#181314] focus:border-[#6B182C] focus:bg-white focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#181314]">
              Optional PIN
            </label>
            <input
              type="password"
              value={pin}
              onChange={(e) => setPin(e.target.value)}
              placeholder="Leave blank if no PIN is set in apps_script.gs"
              className="mt-1 h-10 w-full rounded-xl border border-[#E6DFD6] bg-[#FAF8F5] px-3 text-base sm:text-xs text-[#181314] focus:border-[#6B182C] focus:bg-white focus:outline-none"
            />
          </div>

          {showQrFields && (
            <>
              <div>
                <label className="block text-xs font-semibold text-[#181314]">
                  Catalog / Links QR URL (on printed bills)
                </label>
                <input
                  type="url"
                  value={qrLinks}
                  onChange={(e) => setQrLinks(e.target.value)}
                  className="mt-1 h-10 w-full rounded-xl border border-[#E6DFD6] bg-[#FAF8F5] px-3 text-base sm:text-xs text-[#181314] focus:border-[#6B182C] focus:bg-white focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#181314]">
                  Daraz Store QR URL (on printed bills)
                </label>
                <input
                  type="url"
                  value={qrDaraz}
                  onChange={(e) => setQrDaraz(e.target.value)}
                  className="mt-1 h-10 w-full rounded-xl border border-[#E6DFD6] bg-[#FAF8F5] px-3 text-base sm:text-xs text-[#181314] focus:border-[#6B182C] focus:bg-white focus:outline-none"
                />
              </div>
            </>
          )}

          <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-[#EFEAE2]">
            <button
              type="button"
              onClick={handleClear}
              className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-[#FECACA] bg-[#FEF2F2] px-3 text-xs font-semibold text-[#B91C1C] hover:bg-[#FEE2E2]"
            >
              <Trash2 className="h-3.5 w-3.5" />
              <span>Reset Setup</span>
            </button>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onClose}
                className="inline-flex h-10 items-center justify-center rounded-xl border border-[#E6DFD6] px-4 text-xs font-semibold text-[#181314] hover:bg-[#FAF8F5]"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="inline-flex h-10 items-center justify-center rounded-xl bg-[#6B182C] px-5 text-xs font-semibold text-white hover:bg-[#4D0F1E]"
              >
                Save &amp; Connect
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
