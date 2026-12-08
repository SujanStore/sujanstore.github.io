import { Globe, Menu, ShieldAlert, ShoppingBag, X } from 'lucide-react';
import { useState } from 'react';
import { STORE_CONFIG } from '../config/store';
import { type Language, TRANSLATIONS } from '../lib/i18n';
import { NavView } from '../types';

interface HeaderProps {
  activeView: NavView;
  isFeaturedActive: boolean;
  savedCount: number;
  orderCount: number;
  isSignedIn: boolean;
  isAdmin: boolean;
  cartTotalPieces: number;
  locale: Language;
  onToggleLocale: () => void;
  onNavigate: (view: NavView, presetFeatured?: boolean) => void;
  onOpenBag: () => void;
  onOpenTracker?: () => void;
}

export function Header({
  activeView,
  isFeaturedActive,
  savedCount,
  orderCount,
  isSignedIn,
  isAdmin,
  cartTotalPieces,
  locale,
  onToggleLocale,
  onNavigate,
  onOpenBag,
  onOpenTracker,
}: HeaderProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const t = TRANSLATIONS[locale];

  const ordersLabel = isSignedIn
    ? orderCount > 0
      ? `${t.navOrders} (${orderCount})`
      : t.navOrders
    : t.navSignIn;

  const navItems = [
    {
      label: t.navCollection,
      active: activeView === NavView.COLLECTION && !isFeaturedActive,
      onClick: () => {
        onNavigate(NavView.COLLECTION, false);
        setMobileMenuOpen(false);
      },
    },
    {
      label: t.navBundles,
      active: activeView === NavView.BUNDLES,
      onClick: () => {
        onNavigate(NavView.BUNDLES, false);
        setMobileMenuOpen(false);
      },
    },
    {
      label: t.navReviews,
      active: activeView === NavView.REVIEWS,
      onClick: () => {
        onNavigate(NavView.REVIEWS, false);
        setMobileMenuOpen(false);
      },
    },
    {
      label: savedCount > 0 ? `${t.navSaved} (${savedCount})` : t.navSaved,
      active: activeView === NavView.SAVED,
      onClick: () => {
        onNavigate(NavView.SAVED, false);
        setMobileMenuOpen(false);
      },
    },
    {
      label: t.navTrackOrder,
      active: false,
      onClick: () => {
        onOpenTracker?.();
        setMobileMenuOpen(false);
      },
    },
    {
      label: ordersLabel,
      active: activeView === NavView.ORDERS,
      onClick: () => {
        onNavigate(NavView.ORDERS, false);
        setMobileMenuOpen(false);
      },
    },
    ...(isAdmin
      ? [
          {
            label: t.navAdmin,
            active: activeView === NavView.ADMIN,
            onClick: () => {
              onNavigate(NavView.ADMIN, false);
              setMobileMenuOpen(false);
            },
          },
        ]
      : []),
    {
      label: t.navAbout,
      active: activeView === NavView.ABOUT,
      onClick: () => {
        onNavigate(NavView.ABOUT, false);
        setMobileMenuOpen(false);
      },
    },
  ];

  return (
    <header className="sticky top-0 z-30 border-b border-[#E6DFD6] bg-[#FAF8F5]/95 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-[1240px] items-center justify-between gap-6 px-4 sm:px-6">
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
          <span className="font-display text-lg font-semibold tracking-tight text-[#181314] sm:text-xl">
            {t.brandName}
          </span>
        </a>

        {/* Zone 2: Clean single-line text navigation links */}
        <nav
          aria-label="Primary Navigation"
          className="hidden lg:flex items-center gap-6 text-xs font-semibold uppercase tracking-wider text-[#61585A]"
        >
          {navItems.map((item) => (
            <button
              key={item.label}
              type="button"
              onClick={item.onClick}
              className={`relative py-1 whitespace-nowrap shrink-0 transition-colors duration-150 ${
                item.active
                  ? 'text-[#6B182C] after:absolute after:inset-x-0 after:-bottom-0.5 after:h-[2px] after:bg-[#6B182C]'
                  : 'hover:text-[#181314]'
              }`}
            >
              {item.label}
            </button>
          ))}
        </nav>

        {/* Zone 3: Language Switcher + Shopping Bag Action */}
        <div className="flex items-center gap-2.5 shrink-0">
          {/* Bilingual English / Nepali Switcher */}
          <button
            type="button"
            onClick={onToggleLocale}
            className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-[#E6DFD6] bg-white px-2.5 text-xs font-semibold text-[#181314] transition-colors hover:border-[#6B182C]/40 hover:text-[#6B182C] whitespace-nowrap shrink-0"
            title={locale === 'en' ? 'नेपालीमा हेर्नुहोस्' : 'Switch to English'}
          >
            <Globe className="h-3.5 w-3.5 text-[#8F6A24]" aria-hidden="true" />
            <span>{locale === 'en' ? 'नेपाली' : 'English'}</span>
          </button>

          {/* Bag CTA */}
          <button
            type="button"
            onClick={onOpenBag}
            className="inline-flex h-10 items-center gap-2 rounded-lg bg-[#6B182C] px-3.5 text-xs font-semibold text-white transition-colors duration-150 hover:bg-[#4D0F1E] whitespace-nowrap shrink-0"
            aria-label={`Open shopping bag, ${cartTotalPieces} pieces`}
          >
            <ShoppingBag className="h-4 w-4" aria-hidden="true" />
            <span>{t.bag}</span>
            {cartTotalPieces > 0 && (
              <span className="ml-0.5 border-l border-white/25 pl-1.5 text-xs font-bold text-[#F4DFB0] tabular-nums">
                {cartTotalPieces}
              </span>
            )}
          </button>

          {/* Mobile hamburger menu toggle */}
          <button
            type="button"
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-[#E6DFD6] text-[#181314] transition-colors hover:bg-white lg:hidden"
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
          className="border-t border-[#E6DFD6] bg-white px-4 py-3 lg:hidden"
        >
          <div className="flex flex-col gap-1">
            {navItems.map((item) => (
              <button
                key={item.label}
                type="button"
                onClick={item.onClick}
                className={`flex h-11 items-center rounded-lg px-3 text-left text-sm font-semibold transition-colors ${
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
