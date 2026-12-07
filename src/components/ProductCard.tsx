import { Heart, Minus, Plus } from 'lucide-react';
import { formatPrice, getPrimaryDarazTitle } from '../lib/catalog';
import type { Language, Product } from '../types';
import { ProductImage } from './ProductImage';

interface ProductCardProps {
  product: Product;
  quantity: number;
  isSaved: boolean;
  locale?: Language;
  onOpenDetail: (code: string) => void;
  onUpdateQty: (code: string, delta: number) => void;
  onToggleSaved: (code: string) => void;
}

export function ProductCard({
  product,
  quantity,
  isSaved,
  locale = 'en',
  onOpenDetail,
  onUpdateQty,
  onToggleSaved,
}: ProductCardProps) {
  const primaryImage = product.images[0] ?? '';
  const secondaryImage = product.images[1] ?? '';
  const isNe = locale === 'ne';
  const quietLabel = product.isNew
    ? (isNe ? 'नयाँ' : 'New')
    : product.highlight
      ? (isNe ? 'विशेष' : 'Featured')
      : null;

  return (
    <article className="group flex flex-col overflow-hidden rounded-xl border border-[#E6DFD6] bg-white transition-all duration-200 hover:-translate-y-0.5 hover:border-[#D4C7B8] hover:shadow-md">
      {/* Uniform Neutral Image Pedestal */}
      <div className="relative aspect-square w-full overflow-hidden bg-[#F3EFE8]">
        <a
          href={`/products/${encodeURIComponent(product.code)}/`}
          onClick={(e) => {
            if (!e.metaKey && !e.ctrlKey && !e.shiftKey && !e.altKey && e.button === 0) {
              e.preventDefault();
              onOpenDetail(product.code);
            }
          }}
          className="block h-full w-full text-left focus-visible:outline-2 focus-visible:outline-inset"
          aria-label={`Inspect ${product.name} (${product.code})`}
        >
          <ProductImage
            src={primaryImage}
            alt={`${getPrimaryDarazTitle(product.darazName, product.name)} — ${product.name} (${product.code})`}
            label={product.name}
            className="h-full w-full transition-transform duration-300 group-hover:scale-[1.03]"
          />
          {secondaryImage && (
            <ProductImage
              src={secondaryImage}
              alt=""
              label={product.name}
              className="pointer-events-none absolute inset-0 h-full w-full opacity-0 transition-opacity duration-200 group-hover:opacity-100"
            />
          )}
        </a>

        {/* Single quiet text label (no stacked pill spam) */}
        {quietLabel && (
          <span className="pointer-events-none absolute left-3 top-3 rounded bg-white/92 px-2 py-0.5 text-[11px] font-semibold tracking-wide text-[#6B182C] backdrop-blur-xs">
            {quietLabel}
          </span>
        )}

        {/* Save toggle */}
        <button
          type="button"
          onClick={() => onToggleSaved(product.code)}
          aria-label={isSaved ? `Remove ${product.name} from saved` : `Save ${product.name}`}
          aria-pressed={isSaved}
          className="absolute right-2.5 top-2.5 inline-flex h-10 w-10 items-center justify-center rounded-full bg-white/90 text-[#61585A] transition-colors duration-150 hover:bg-white hover:text-[#6B182C]"
        >
          <Heart
            className={`h-4 w-4 ${isSaved ? 'fill-[#6B182C] text-[#6B182C]' : ''}`}
            aria-hidden="true"
          />
        </button>
      </div>

      {/* Consistent Card Metadata & Baseline Action Row */}
      <div className="flex flex-1 flex-col p-4">
        <div className="flex items-center gap-1.5 text-[11px] font-medium text-[#61585A]">
          <span className="truncate">{product.group}</span>
          <span aria-hidden="true">·</span>
          <span className="shrink-0 tabular-nums">{product.code}</span>
        </div>

        <a
          href={`/products/${encodeURIComponent(product.code)}/`}
          onClick={(e) => {
            if (!e.metaKey && !e.ctrlKey && !e.shiftKey && !e.altKey && e.button === 0) {
              e.preventDefault();
              onOpenDetail(product.code);
            }
          }}
          className="mt-1.5 block text-left focus-visible:outline-2"
        >
          <h3 className="line-clamp-1 text-[15px] font-semibold leading-snug text-[#181314] transition-colors group-hover:text-[#6B182C]">
            {isNe && product.nepaliName ? product.nepaliName : product.name}
          </h3>
          <p className="mt-0.5 line-clamp-1 text-xs font-medium text-[#8F6A24]">
            {isNe && product.nepaliName ? product.name : product.nepaliName || product.group}
          </p>
          {product.darazName && (
            <p
              title={product.darazName}
              className="mt-1.5 line-clamp-2 text-[11.5px] leading-snug text-[#61585A]"
            >
              {product.darazName}
            </p>
          )}
        </a>

        <div className="mt-auto flex items-center justify-between gap-2 pt-4">
          <span className="text-[15px] font-semibold text-[#181314] tabular-nums">
            {formatPrice(product.price)}
          </span>

          {quantity > 0 ? (
            <div className="inline-flex h-9 items-center rounded-lg border border-[#6B182C]/25 bg-[#FAF8F5]">
              <button
                type="button"
                onClick={() => onUpdateQty(product.code, -1)}
                aria-label={`Decrease quantity of ${product.name}`}
                className="inline-flex h-9 w-8 items-center justify-center text-[#181314] transition-colors hover:text-[#6B182C]"
              >
                <Minus className="h-3.5 w-3.5" />
              </button>
              <span className="min-w-[24px] text-center text-xs font-semibold text-[#6B182C] tabular-nums">
                {quantity}
              </span>
              <button
                type="button"
                onClick={() => onUpdateQty(product.code, 1)}
                aria-label={`Increase quantity of ${product.name}`}
                className="inline-flex h-9 w-8 items-center justify-center text-[#181314] transition-colors hover:text-[#6B182C]"
              >
                <Plus className="h-3.5 w-3.5" />
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => onUpdateQty(product.code, 1)}
              className="inline-flex h-9 items-center gap-1 rounded-lg border border-[#E6DFD6] bg-[#FAF8F5] px-3 text-xs font-semibold text-[#181314] transition-colors duration-150 hover:border-[#6B182C] hover:bg-[#6B182C] hover:text-white whitespace-nowrap shrink-0"
            >
              <Plus className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{isNe ? 'थप्नुहोस्' : 'Add'}</span>
            </button>
          )}
        </div>
      </div>
    </article>
  );
}
