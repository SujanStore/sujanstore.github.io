import { Menu, ShoppingBag, X } from 'lucide-react';
import { useState } from 'react';
import { STORE_CONFIG } from '../config/store';
import { NavView } from '../types';

interface HeaderProps {
  activeView: NavView;
  isFeaturedActive: boolean;
  savedCount: number;
  cartTotalPieces: number;
  onNavigate: (view: NavView, presetFeatured?: boolean) => void;
  onOpenBag: () => void;
}

export function Header({
  activeView,
  isFeaturedActive,
  savedCount,
  cartTotalPieces,
  onNavigate,
  onOpenBag,
}: HeaderProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const navItems = [
    {
      label: 'Collection',
      active: activeView === NavView.COLLECTION && !isFeaturedActive,
      onClick: () => {
        onNavigate(NavView.COLLECTION, false);
        setMobileMenuOpen(false);
      },
    },
    {
      label: 'Featured',
      active: activeView === NavView.COLLECTION && isFeaturedActive,
      onClick: () => {
        onNavigate(NavView.COLLECTION, true);
        setMobileMenuOpen(false);
      },
    },
    {
      label: savedCount > 0 ? `Saved (${savedCount})` : 'Saved',
      active: activeView === NavView.SAVED,
      onClick: () => {
        onNavigate(NavView.SAVED, false);
        setMobileMenuOpen(false);
      },
    },
    {
      label: 'About',
      active: activeView === NavView.ABOUT,
      onClick: () => {
        onNavigate(NavView.ABOUT, false);
        setMobileMenuOpen(false);
      },
    },
  ];

  return (
    <header className="sticky top-0 z-30 border-b border-[#E6DFD6] bg-[#FAF8F5]/95 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-[1200px] items-center justify-between gap-8 px-4 sm:px-6">
        {/* Zone 1: Single-line Brand Wordmark */}
        <a
          href="/"
          onClick={(e) => {
            e.preventDefault();
            onNavigate(NavView.COLLECTION, false);
          }}
          className="inline-flex items-center gap-2.5 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-4"
        >
          <img
            src="/sujan_store_logo.png"
            alt=""
            aria-hidden="true"
            className="h-8 w-8 rounded-full bg-[#4B0E1E] p-1 object-contain"
          />
          <span className="font-display text-xl font-semibold tracking-tight text-[#181314]">
            {STORE_CONFIG.STORE_NAME}
          </span>
        </a>

        {/* Zone 2: Clean single-line text navigation links */}
        <nav
          aria-label="Primary Navigation"
          className="hidden md:flex items-center gap-8 text-sm font-medium"
        >
          {navItems.map((item) => (
            <button
              key={item.label}
              type="button"
              onClick={item.onClick}
              className={`relative py-1 whitespace-nowrap shrink-0 transition-colors duration-150 ${
                item.active
                  ? 'text-[#6B182C] after:absolute after:inset-x-0 after:-bottom-0.5 after:h-[1.5px] after:bg-[#6B182C]'
                  : 'text-[#61585A] hover:text-[#181314]'
              }`}
            >
              {item.label}
            </button>
          ))}
        </nav>

        {/* Zone 3: Single Primary Action (+ compact mobile menu button below md) */}
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={onOpenBag}
            className="inline-flex h-10 items-center gap-2 rounded-lg bg-[#6B182C] px-4 text-sm font-medium text-white transition-colors duration-150 hover:bg-[#4D0F1E] whitespace-nowrap shrink-0"
            aria-label={`Open shopping bag, ${cartTotalPieces} pieces`}
          >
            <ShoppingBag className="h-4 w-4" aria-hidden="true" />
            <span>Bag</span>
            {cartTotalPieces > 0 && (
              <span className="ml-0.5 border-l border-white/25 pl-2 text-xs font-semibold text-[#F4DFB0] tabular-nums">
                {cartTotalPieces}
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-[#E6DFD6] text-[#181314] transition-colors hover:bg-white md:hidden"
            aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={mobileMenuOpen}
          >
            {mobileMenuOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
          </button>
        </div>
      </div>

      {/* Mobile Navigation Drawer */}
      {mobileMenuOpen && (
        <nav
          aria-label="Mobile Navigation"
          className="border-t border-[#E6DFD6] bg-white px-4 py-3 md:hidden"
        >
          <div className="flex flex-col gap-1">
            {navItems.map((item) => (
              <button
                key={item.label}
                type="button"
                onClick={item.onClick}
                className={`flex h-11 items-center rounded-lg px-3 text-left text-sm font-medium transition-colors ${
                  item.active
                    ? 'bg-[#F9EFF1] text-[#6B182C]'
                    : 'text-[#181314] hover:bg-[#FAF8F5]'
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>
        </nav>
      )}
    </header>
  );
}
