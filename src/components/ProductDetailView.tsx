/**
 * Revision History:
 * - Build 2 (2026-12-14): Added product-aware Return & Exchange Policy notice in Service Assurances.
 */
import {
  ArrowLeft,
  Check,
  ChevronLeft,
  ChevronRight,
  Copy,
  Heart,
  MessageCircle,
  Minus,
  Plus,
  Share2,
  ShoppingBag,
  X,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
/**
 * Revision History:
 * - Build 2 (2026-12-14): Added product-aware Return & Exchange Policy notice in Service Assurances.
 */
import { useCallback, useEffect, useState } from 'react';
/**
 * Revision History:
 * - Build 2 (2026-12-14): Added product-aware Return & Exchange Policy notice in Service Assurances.
 */
import { formatPrice, getPrimaryDarazTitle, parseProductHighlights } from '../lib/catalog';
/**
 * Revision History:
 * - Build 2 (2026-12-14): Added product-aware Return & Exchange Policy notice in Service Assurances.
 */
import { buildQuickProductWhatsAppUrl } from '../lib/order';
import type { Language, Product } from '../types';
/**
 * Revision History:
 * - Build 2 (2026-12-14): Added product-aware Return & Exchange Policy notice in Service Assurances.
 */
import { ProductCard } from './ProductCard';
/**
 * Revision History:
 * - Build 2 (2026-12-14): Added product-aware Return & Exchange Policy notice in Service Assurances.
 */
import { ProductImage } from './ProductImage';

interface ProductDetailViewProps {
  product: Product;
  relatedProducts: Product[];
  quantity: number;
  isSaved: boolean;
  locale?: Language;
  cart: Record<string, number>;
  savedSet: Set<string>;
  onBack: () => void;
  onSelectSection: (section: string) => void;
  onOpenProduct: (code: string) => void;
  onUpdateQty: (code: string, delta: number) => void;
  onToggleSaved: (code: string) => void;
  onCopyCode: (code: string) => void;
  onShareProduct: (product: Product) => void;
  onOpenBag: () => void;
  onOpenReturnPolicy?: () => void;
}

export function ProductDetailView({
  product,
  relatedProducts,
  quantity,
  isSaved,
  locale = 'en',
  cart,
  savedSet,
  onBack,
  onSelectSection,
  onOpenProduct,
  onUpdateQty,
  onToggleSaved,
  onCopyCode,
  onShareProduct,
  onOpenBag,
  onOpenReturnPolicy,
}: ProductDetailViewProps) {
  const images = product.images.length > 0 ? product.images : [''];
  const [activeIndex, setActiveIndex] = useState(0);
  const [lightboxOpen, setLightboxOpen] = useState(false);
  const [zoomed, setZoomed] = useState(false);
  const [copiedCode, setCopiedCode] = useState(false);
  const isNe = locale === 'ne';

  useEffect(() => {
    setActiveIndex(0);
    setLightboxOpen(false);
    setZoomed(false);
  }, [product.code]);

  const goPrev = useCallback(() => {
    setActiveIndex((prev) => (prev - 1 + images.length) % images.length);
    setZoomed(false);
  }, [images.length]);

  const goNext = useCallback(() => {
    setActiveIndex((prev) => (prev + 1) % images.length);
    setZoomed(false);
  }, [images.length]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && lightboxOpen) {
        setLightboxOpen(false);
        setZoomed(false);
      } else if (e.key === 'ArrowLeft' && images.length > 1) {
        goPrev();
      } else if (e.key === 'ArrowRight' && images.length > 1) {
        goNext();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [goNext, goPrev, images.length, lightboxOpen]);

  const highlights = parseProductHighlights(product.darazName);
  const primaryTitle = getPrimaryDarazTitle(product.darazName, product.name);
  const whatsAppHref = buildQuickProductWhatsAppUrl(product, Math.max(1, quantity));

  const handleCopyCode = () => {
    onCopyCode(product.code);
    setCopiedCode(true);
    window.setTimeout(() => setCopiedCode(false), 1800);
  };

  return (
    <div className="mx-auto max-w-[1200px] px-4 pb-24 pt-6 sm:px-6 sm:pt-8">
      {/* Top Breadcrumb & Actions */}
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3 border-b border-[#E6DFD6] pb-4">
        <div className="flex min-w-0 items-center gap-2 text-xs text-[#61585A]">
          <button
            type="button"
            onClick={onBack}
            className="inline-flex h-9 items-center gap-1.5 rounded-lg pr-2 font-semibold text-[#181314] transition-colors hover:text-[#6B182C] whitespace-nowrap shrink-0"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            <span>Collection</span>
          </button>
          <span aria-hidden="true">/</span>
          <button
            type="button"
            onClick={() => {
              onSelectSection(product.section);
              onBack();
            }}
            className="truncate hover:text-[#6B182C]"
          >
            {product.section}
          </button>
          <span aria-hidden="true">/</span>
          <span className="truncate font-medium text-[#181314]">{primaryTitle}</span>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => onShareProduct(product)}
            className="inline-flex h-10 items-center gap-1.5 rounded-lg border border-[#E6DFD6] bg-white px-3.5 text-xs font-semibold text-[#181314] transition-colors hover:border-[#6B182C]/40 hover:text-[#6B182C] whitespace-nowrap shrink-0"
          >
            <Share2 className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Share</span>
          </button>

          <button
            type="button"
            onClick={() => onToggleSaved(product.code)}
            aria-pressed={isSaved}
            className={`inline-flex h-10 items-center gap-1.5 rounded-lg border px-3.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
              isSaved
                ? 'border-[#6B182C]/30 bg-[#F9EFF1] text-[#6B182C]'
                : 'border-[#E6DFD6] bg-white text-[#181314] hover:border-[#6B182C]/40 hover:text-[#6B182C]'
            }`}
          >
            <Heart
              className={`h-3.5 w-3.5 ${isSaved ? 'fill-[#6B182C] text-[#6B182C]' : ''}`}
              aria-hidden="true"
            />
            <span>{isSaved ? 'Saved' : 'Save'}</span>
          </button>
        </div>
      </div>

      {/* Main Sticky Split PDP */}
      <div className="grid gap-8 lg:grid-cols-12 lg:items-start lg:gap-10">
        {/* Left Sticky Gallery */}
        <div className="min-w-0 space-y-3 lg:sticky lg:top-24 lg:col-span-7">
          <div className="relative aspect-square w-full overflow-hidden rounded-2xl border border-[#E6DFD6] bg-[#F3EFE8]">
            <button
              type="button"
              onClick={() => setLightboxOpen(true)}
              className="block h-full w-full cursor-zoom-in p-3 sm:p-5 focus-visible:outline-2"
              aria-label="Inspect full-screen product photo"
            >
              <ProductImage
                src={images[activeIndex] ?? ''}
                alt={`${primaryTitle} — ${product.name} (${product.code}) photo ${activeIndex + 1}`}
                label={product.name}
                fit="contain"
                loading="eager"
                className="h-full w-full rounded-xl"
              />
            </button>

            {images.length > 1 && (
              <>
                <button
                  type="button"
                  onClick={goPrev}
                  aria-label="Previous photo"
                  className="absolute left-3 top-1/2 inline-flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full bg-white/92 text-[#181314] shadow-sm transition-colors hover:bg-white"
                >
                  <ChevronLeft className="h-5 w-5" />
                </button>
                <button
                  type="button"
                  onClick={goNext}
                  aria-label="Next photo"
                  className="absolute right-3 top-1/2 inline-flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full bg-white/92 text-[#181314] shadow-sm transition-colors hover:bg-white"
                >
                  <ChevronRight className="h-5 w-5" />
                </button>
              </>
            )}

            <div className="pointer-events-none absolute bottom-3 left-3 rounded-md bg-[#181314]/80 px-2.5 py-1 text-xs font-medium text-white tabular-nums">
              {activeIndex + 1} / {images.length}
            </div>

            <button
              type="button"
              onClick={() => setLightboxOpen(true)}
              className="absolute bottom-3 right-3 inline-flex h-9 items-center gap-1.5 rounded-lg bg-white/95 px-3 text-xs font-semibold text-[#181314] shadow-sm transition-colors hover:bg-white"
            >
              <ZoomIn className="h-3.5 w-3.5 text-[#6B182C]" aria-hidden="true" />
              <span>Inspect</span>
            </button>
          </div>

          {images.length > 1 && (
            <div className="no-scrollbar flex items-center gap-2.5 overflow-x-auto pb-1">
              {images.map((img, idx) => (
                <button
                  key={`${product.code}-thumb-${idx}`}
                  type="button"
                  onClick={() => setActiveIndex(idx)}
                  aria-label={`View photo ${idx + 1}`}
                  className={`h-16 w-16 shrink-0 overflow-hidden rounded-xl border-2 bg-[#F3EFE8] transition-opacity ${
                    idx === activeIndex
                      ? 'border-[#6B182C] opacity-100'
                      : 'border-[#E6DFD6] opacity-70 hover:opacity-100'
                  }`}
                >
                  <ProductImage
                    src={img}
                    alt=""
                    label={product.name}
                    className="h-full w-full"
                  />
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Right Contiguous Sticky Purchase Module */}
        <div className="min-w-0 lg:sticky lg:top-24 lg:col-span-5">
          <div className="rounded-2xl border border-[#E6DFD6] bg-white p-6">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
              <div className="flex items-center gap-1.5 font-medium text-[#8F6A24]">
                <span>{product.section}</span>
                <span aria-hidden="true">·</span>
                <span>{product.group}</span>
              </div>

              <button
                type="button"
                onClick={handleCopyCode}
                className="inline-flex items-center gap-1.5 rounded-md border border-[#E6DFD6] bg-[#FAF8F5] px-2.5 py-1 text-xs font-semibold text-[#181314] tabular-nums transition-colors hover:border-[#6B182C]/40 hover:text-[#6B182C]"
                title="Copy product code"
              >
                <span>{product.code}</span>
                {copiedCode ? (
                  <Check className="h-3.5 w-3.5 text-[#1B8A4B]" aria-hidden="true" />
                ) : (
                  <Copy className="h-3.5 w-3.5 text-[#61585A]" aria-hidden="true" />
                )}
              </button>
            </div>

            <h1 className="mt-3 font-display text-xl font-semibold leading-snug text-[#181314] sm:text-2xl">
              {primaryTitle}
            </h1>
            <p className="mt-1.5 text-sm font-medium text-[#8F6A24]">
              {product.name}
              {product.nepaliName ? ` · ${product.nepaliName}` : ''}
            </p>
            {product.darazName && (
              <p className="mt-2 text-xs leading-relaxed text-[#61585A]">
                {product.darazName}
              </p>
            )}

            <div className="mt-5 flex items-baseline justify-between border-y border-[#E6DFD6] py-4">
              <span className="text-2xl font-bold text-[#6B182C] tabular-nums">
                {formatPrice(product.price)}
              </span>
              <span className="text-xs font-medium text-[#1B8A4B]">In Stock · Ready to Ship</span>
            </div>

            {/* Purchase Controls */}
            <div className="mt-5 space-y-3">
              {quantity > 0 ? (
                <div className="flex items-center gap-3">
                  <div className="inline-flex h-12 items-center rounded-xl border border-[#E6DFD6] bg-[#FAF8F5]">
                    <button
                      type="button"
                      onClick={() => onUpdateQty(product.code, -1)}
                      aria-label="Decrease quantity"
                      className="inline-flex h-12 w-11 items-center justify-center text-[#181314] hover:text-[#6B182C]"
                    >
                      <Minus className="h-4 w-4" />
                    </button>
                    <span className="min-w-[34px] text-center text-sm font-bold text-[#181314] tabular-nums">
                      {quantity}
                    </span>
                    <button
                      type="button"
                      onClick={() => onUpdateQty(product.code, 1)}
                      aria-label="Increase quantity"
                      className="inline-flex h-12 w-11 items-center justify-center text-[#181314] hover:text-[#6B182C]"
                    >
                      <Plus className="h-4 w-4" />
                    </button>
                  </div>

                  <button
                    type="button"
                    onClick={onOpenBag}
                    className="inline-flex h-12 flex-1 items-center justify-center gap-2 rounded-xl bg-[#6B182C] px-5 text-sm font-semibold text-white transition-colors hover:bg-[#4D0F1E] whitespace-nowrap"
                  >
                    <ShoppingBag className="h-4 w-4" aria-hidden="true" />
                    <span>Review Bag ({quantity})</span>
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => onUpdateQty(product.code, 1)}
                  className="inline-flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-[#6B182C] px-5 text-sm font-semibold text-white transition-colors hover:bg-[#4D0F1E]"
                >
                  <ShoppingBag className="h-4 w-4" aria-hidden="true" />
                  <span>Add to Bag</span>
                </button>
              )}

              <a
                href={whatsAppHref}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-xl border border-[#1B8A4B]/30 bg-[#F2FAF5] px-5 text-sm font-semibold text-[#146C3A] transition-colors hover:bg-[#E4F4EA]"
              >
                <MessageCircle className="h-4 w-4" aria-hidden="true" />
                <span>Order or Inquire on WhatsApp</span>
              </a>
            </div>

            {/* Craft & Details */}
            {highlights.length > 0 && (
              <div className="mt-6 border-t border-[#E6DFD6] pt-5">
                <h2 className="font-sans text-xs font-semibold tracking-wide text-[#61585A]">
                  Craftsmanship &amp; Details
                </h2>
                <ul className="mt-3 space-y-2 text-sm leading-relaxed text-[#181314]">
                  {highlights.map((line) => (
                    <li key={line} className="flex items-start gap-2.5">
                      <span
                        aria-hidden="true"
                        className="mt-2 h-1 w-1 shrink-0 rounded-full bg-[#B08938]"
                      />
                      <span>{line}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {/* Service Assurances */}
            <div className="mt-6 space-y-1.5 border-t border-[#E6DFD6] pt-4 text-xs text-[#61585A]">
              <p className="font-medium text-[#181314]">
                Free delivery inside Kathmandu Valley · Nationwide shipping across Nepal
              </p>
              <p>Cash on Delivery, eSewa, Fonepay &amp; Bank Transfer accepted</p>
              <p className="pt-1 text-[#181314]">
                {product.section === 'Footwear' || /shoe|jutti/i.test(`${product.group} ${product.name}`) ? (
                  <span className="font-medium text-[#146C3A]">
                    Shoe Size Exchange Eligible: Exchange accepted if shoe size is not correct (no
                    returns/refunds).
                  </span>
                ) : (
                  <span>
                    No Return or Exchange (Shoe size exchange only on Footwear).
                  </span>
                )}{' '}
                {onOpenReturnPolicy && (
                  <button
                    type="button"
                    onClick={onOpenReturnPolicy}
                    className="font-semibold text-[#6B182C] hover:underline"
                  >
                    Return Policy
                  </button>
                )}
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Related Pieces */}
      {relatedProducts.length > 0 && (
        <section className="mt-14 border-t border-[#E6DFD6] pt-10">
          <div className="mb-6 flex items-baseline justify-between gap-4">
            <h2 className="font-display text-2xl font-semibold text-[#181314]">
              More from {product.section}
            </h2>
            <button
              type="button"
              onClick={() => {
                onSelectSection(product.section);
                onBack();
              }}
              className="text-xs font-semibold text-[#6B182C] hover:underline whitespace-nowrap shrink-0"
            >
              View All
            </button>
          </div>
          <div className="grid grid-cols-2 gap-4 sm:gap-6 lg:grid-cols-3">
            {relatedProducts.slice(0, 3).map((item) => (
              <ProductCard
                key={item.code}
                product={item}
                quantity={cart[item.code] ?? 0}
                isSaved={savedSet.has(item.code)}
                locale={locale}
                onOpenDetail={onOpenProduct}
                onUpdateQty={onUpdateQty}
                onToggleSaved={onToggleSaved}
              />
            ))}
          </div>
        </section>
      )}

      {/* Full-Screen Zoom Lightbox */}
      {lightboxOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={`Full-screen photo of ${product.name}`}
          className="fixed inset-0 z-50 flex flex-col bg-[#120E0F]/95 text-white backdrop-blur-sm"
        >
          <div className="flex items-center justify-between border-b border-white/10 px-4 py-3 sm:px-6">
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold">{product.name}</p>
              <p className="text-xs text-white/70 tabular-nums">
                {product.code} · Photo {activeIndex + 1} of {images.length}
              </p>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => setZoomed((z) => !z)}
                className="inline-flex h-10 items-center gap-1.5 rounded-lg border border-white/20 px-3 text-xs font-medium text-white hover:bg-white/10"
              >
                {zoomed ? <ZoomOut className="h-4 w-4" /> : <ZoomIn className="h-4 w-4" />}
                <span>{zoomed ? 'Reset' : 'Zoom'}</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setLightboxOpen(false);
                  setZoomed(false);
                }}
                aria-label="Close photo viewer"
                className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-white/20 text-white hover:bg-white/10"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
          </div>

          <div className="relative flex flex-1 items-center justify-center overflow-auto p-4 sm:p-8">
            <div
              onClick={() => setZoomed((z) => !z)}
              className={`transition-transform duration-200 ${
                zoomed ? 'scale-150 cursor-zoom-out' : 'max-h-[78vh] max-w-[90vw] cursor-zoom-in'
              }`}
            >
              <ProductImage
                src={images[activeIndex] ?? ''}
                alt={`${primaryTitle} — ${product.name} (${product.code}) photo ${activeIndex + 1}`}
                label={product.name}
                fit="contain"
                loading="eager"
                className="max-h-[76vh] max-w-[88vw] rounded-lg"
              />
            </div>

            {images.length > 1 && (
              <>
                <button
                  type="button"
                  onClick={goPrev}
                  aria-label="Previous photo"
                  className="absolute left-4 top-1/2 inline-flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full bg-white/15 text-white hover:bg-white/25"
                >
                  <ChevronLeft className="h-5 w-5" />
                </button>
                <button
                  type="button"
                  onClick={goNext}
                  aria-label="Next photo"
                  className="absolute right-4 top-1/2 inline-flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full bg-white/15 text-white hover:bg-white/25"
                >
                  <ChevronRight className="h-5 w-5" />
                </button>
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
