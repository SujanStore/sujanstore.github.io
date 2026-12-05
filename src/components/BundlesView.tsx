import {
  Check,
  CheckCircle2,
  ExternalLink,
  MessageCircle,
  Plus,
  ShoppingBag,
  Sparkles,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import { CEREMONY_BUNDLES } from '../data/bundles';
import { formatNpr, formatPrice } from '../lib/catalog';
import { type Language, TRANSLATIONS } from '../lib/i18n';
import { buildWhatsAppUrl } from '../lib/order';
import type { CeremonyBundle, Product } from '../types';
import { ProductImage } from './ProductImage';

interface BundlesViewProps {
  allProducts: Product[];
  locale: Language;
  onAddItemsToCart: (items: { code: string; quantity: number }[]) => void;
  onOpenProduct: (code: string) => void;
  onOpenBag: () => void;
}

export function BundlesView({
  allProducts,
  locale,
  onAddItemsToCart,
  onOpenProduct,
  onOpenBag,
}: BundlesViewProps) {
  const t = TRANSLATIONS[locale];
  const productsByCode = useMemo(
    () => new Map(allProducts.map((p) => [p.code, p])),
    [allProducts]
  );

  // Track checked items for each bundle: bundleId -> Set of productCodes
  const [selectedItemsByBundle, setSelectedItemsByBundle] = useState<
    Record<string, Set<string>>
  >(() => {
    const initial: Record<string, Set<string>> = {};
    for (const b of CEREMONY_BUNDLES) {
      initial[b.id] = new Set(b.productCodes);
    }
    return initial;
  });

  const toggleItemInBundle = (bundleId: string, code: string) => {
    setSelectedItemsByBundle((prev) => {
      const currentSet = new Set(prev[bundleId] ?? []);
      if (currentSet.has(code)) {
        // Keep at least 1 item checked
        if (currentSet.size > 1) {
          currentSet.delete(code);
        }
      } else {
        currentSet.add(code);
      }
      return { ...prev, [bundleId]: currentSet };
    });
  };

  const handleAddBundleToBag = (bundle: CeremonyBundle) => {
    const selected = selectedItemsByBundle[bundle.id] ?? new Set(bundle.productCodes);
    const toAdd = Array.from(selected).map((code) => ({ code, quantity: 1 }));
    onAddItemsToCart(toAdd);
    onOpenBag();
  };

  const getBundleWhatsAppUrl = (
    bundle: CeremonyBundle,
    selectedProducts: Product[],
    totalNpr: number
  ) => {
    const lines = [
      `Namaste New Sujan Store,`,
      `I would like to order / inquire about the ${bundle.title}:`,
      '',
      'Selected Items:',
      ...selectedProducts.map(
        (p, i) => `${i + 1}. ${p.name} (${p.code}) — ${formatPrice(p.price)}`
      ),
      '',
      `Estimated Total: ${formatNpr(totalNpr)}`,
      `Link: https://sujanstore.com.np/?bundle=${bundle.id}`,
    ];
    return buildWhatsAppUrl(lines.join('\n'));
  };

  return (
    <div className="mx-auto max-w-[1200px] px-4 pb-24 pt-8 sm:px-6">
      {/* Editorial Header */}
      <div className="mb-10 text-center">
        <div className="inline-flex items-center gap-2 rounded-full bg-[#F3EFE8] px-4 py-1.5 text-xs font-semibold text-[#8F6A24]">
          <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
          <span>{locale === 'ne' ? 'धार्मिक संस्कार प्याकेज' : 'Curated Ceremony Packages'}</span>
        </div>
        <h1 className="mt-3 font-display text-3xl font-semibold text-[#181314] sm:text-4xl">
          {t.bundlesHeading}
        </h1>
        <p className="mx-auto mt-2.5 max-w-2xl text-sm leading-relaxed text-[#61585A] sm:text-base">
          {t.bundlesSub}
        </p>
      </div>

      {/* Bundles Grid */}
      <div className="space-y-10">
        {CEREMONY_BUNDLES.map((bundle) => {
          const selectedSet =
            selectedItemsByBundle[bundle.id] ?? new Set(bundle.productCodes);
          const bundleProducts = bundle.productCodes
            .map((c) => productsByCode.get(c))
            .filter((p): p is Product => Boolean(p));

          const activeProducts = bundleProducts.filter((p) => selectedSet.has(p.code));
          const totalNpr = activeProducts.reduce((sum, p) => sum + (p.price || 0), 0);
          const allSelected = selectedSet.size === bundle.productCodes.length;

          const title = locale === 'ne' ? bundle.nepaliTitle : bundle.title;
          const tagline = locale === 'ne' ? bundle.nepaliTagline : bundle.tagline;
          const description =
            locale === 'ne' ? bundle.nepaliDescription : bundle.description;

          const whatsAppUrl = getBundleWhatsAppUrl(bundle, activeProducts, totalNpr);

          return (
            <article
              key={bundle.id}
              className="overflow-hidden rounded-2xl border border-[#E6DFD6] bg-white shadow-sm transition-all hover:border-[#D4C7B8]"
            >
              <div className="grid lg:grid-cols-12 lg:items-stretch">
                {/* Left 5 cols: Ceremony Overview & Actions */}
                <div className="flex flex-col justify-between border-b border-[#E6DFD6] bg-[#FAF8F5] p-6 lg:col-span-5 lg:border-b-0 lg:border-r">
                  <div>
                    <span className="text-xs font-semibold tracking-wider text-[#8F6A24] uppercase">
                      {tagline}
                    </span>
                    <h2 className="mt-1.5 font-display text-2xl font-semibold text-[#181314]">
                      {title}
                    </h2>
                    <p className="mt-3 text-sm leading-relaxed text-[#61585A]">
                      {description}
                    </p>

                    {/* Ritual Significance Checklist */}
                    <div className="mt-5 rounded-xl border border-[#E6DFD6] bg-white p-4">
                      <h3 className="text-xs font-semibold text-[#181314]">
                        {locale === 'ne' ? 'धार्मिक सामग्री चेकलिस्ट' : 'Ritual Significance Checklist'}
                      </h3>
                      <ul className="mt-2.5 space-y-2 text-xs text-[#61585A]">
                        {bundle.ritualChecklist.map((item, idx) => (
                          <li key={idx} className="flex items-start gap-2">
                            <CheckCircle2
                              className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#1B8A4B]"
                              aria-hidden="true"
                            />
                            <span>{locale === 'ne' ? item.ne : item.en}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  </div>

                  {/* Pricing & Add to Bag Actions */}
                  <div className="mt-6 border-t border-[#E6DFD6] pt-5">
                    <div className="flex items-baseline justify-between">
                      <div>
                        <span className="text-xs text-[#61585A]">
                          {locale === 'ne'
                            ? `छानिएका ${activeProducts.length} सामग्री:`
                            : `Bundle Total (${activeProducts.length} items):`}
                        </span>
                        <p className="text-2xl font-bold text-[#6B182C] tabular-nums">
                          {formatNpr(totalNpr)}
                        </p>
                      </div>
                      <span className="text-xs font-semibold text-[#1B8A4B]">
                        {locale === 'ne' ? 'उपत्यकामा निःशुल्क डेलिभरी' : 'Free Valley Delivery'}
                      </span>
                    </div>

                    <div className="mt-4 space-y-2.5">
                      <button
                        type="button"
                        onClick={() => handleAddBundleToBag(bundle)}
                        className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-[#6B182C] px-5 text-sm font-semibold text-white transition-colors hover:bg-[#4D0F1E]"
                      >
                        <ShoppingBag className="h-4 w-4" aria-hidden="true" />
                        <span>
                          {allSelected ? t.addBundleToBag : t.addSelectedToBag}
                        </span>
                      </button>

                      <a
                        href={whatsAppUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-xl border border-[#1B8A4B]/30 bg-[#F2FAF5] px-5 text-xs font-semibold text-[#146C3A] transition-colors hover:bg-[#E4F4EA]"
                      >
                        <MessageCircle className="h-4 w-4" aria-hidden="true" />
                        <span>{t.inquireBundleWhatsApp}</span>
                        <ExternalLink className="h-3 w-3" aria-hidden="true" />
                      </a>
                    </div>
                  </div>
                </div>

                {/* Right 7 cols: Interactive Product Checklist */}
                <div className="p-6 lg:col-span-7">
                  <div className="mb-3 flex items-center justify-between text-xs text-[#61585A]">
                    <span className="font-semibold text-[#181314]">
                      {locale === 'ne'
                        ? 'सामग्री छान्नुहोस् वा थपघट गर्नुहोस्:'
                        : 'Customize included items in this bundle:'}
                    </span>
                    <span className="tabular-nums">
                      {activeProducts.length} / {bundleProducts.length}{' '}
                      {locale === 'ne' ? 'छानियो' : 'selected'}
                    </span>
                  </div>

                  <div className="divide-y divide-[#EFEAE2]">
                    {bundleProducts.map((product) => {
                      const isChecked = selectedSet.has(product.code);
                      return (
                        <div
                          key={product.code}
                          className="flex items-center gap-3.5 py-3.5 first:pt-0 last:pb-0"
                        >
                          <label className="flex cursor-pointer items-center pr-1">
                            <input
                              type="checkbox"
                              checked={isChecked}
                              onChange={() => toggleItemInBundle(bundle.id, product.code)}
                              className="h-4 w-4 rounded border-[#E6DFD6] text-[#6B182C] focus:ring-[#6B182C]"
                            />
                            <span className="sr-only">Toggle {product.name}</span>
                          </label>

                          <button
                            type="button"
                            onClick={() => onOpenProduct(product.code)}
                            className="h-16 w-16 shrink-0 overflow-hidden rounded-xl bg-[#F3EFE8]"
                          >
                            <ProductImage
                              src={product.images[0] ?? ''}
                              alt={product.name}
                              label={product.name}
                              className="h-full w-full"
                            />
                          </button>

                          <div className="min-w-0 flex-1">
                            <button
                              type="button"
                              onClick={() => onOpenProduct(product.code)}
                              className="line-clamp-1 text-left text-sm font-semibold text-[#181314] hover:text-[#6B182C]"
                            >
                              {locale === 'ne' && product.nepaliName
                                ? product.nepaliName
                                : product.name}
                            </button>
                            <p className="mt-0.5 line-clamp-1 text-xs text-[#61585A]">
                              {product.code} · {product.section}
                            </p>
                          </div>

                          <div className="text-right shrink-0">
                            <p className="text-sm font-bold text-[#181314] tabular-nums">
                              {formatPrice(product.price)}
                            </p>
                            <span
                              className={`text-[11px] font-medium ${
                                isChecked ? 'text-[#1B8A4B]' : 'text-[#61585A] line-through'
                              }`}
                            >
                              {isChecked
                                ? locale === 'ne'
                                  ? 'समावेश'
                                  : 'Included'
                                : locale === 'ne'
                                  ? 'हटाइयो'
                                  : 'Excluded'}
                            </span>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>
            </article>
          );
        })}
      </div>
    </div>
  );
}
