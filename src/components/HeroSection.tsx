import { ArrowRight } from 'lucide-react';
import { formatPrice } from '../lib/catalog';
import type { Product } from '../types';
import { ProductImage } from './ProductImage';

interface HeroSectionProps {
  featuredProducts: Product[];
  totalCount: number;
  onExploreFeatured: () => void;
  onExploreBridal: () => void;
  onOpenProduct: (code: string) => void;
}

export function HeroSection({
  featuredProducts,
  totalCount,
  onExploreFeatured,
  onExploreBridal,
  onOpenProduct,
}: HeroSectionProps) {
  const showcase = featuredProducts.slice(0, 3);

  return (
    <section
      aria-label="Featured Ceremonial Collection"
      className="mb-10 overflow-hidden rounded-2xl bg-[#4B0E1E] text-white"
    >
      <div className="grid items-stretch gap-8 px-6 py-8 sm:px-10 sm:py-11 lg:grid-cols-12 lg:gap-10">
        {/* Left Editorial Narrative */}
        <div className="flex min-w-0 flex-col justify-between lg:col-span-7">
          <div>
            <p className="text-xs font-medium tracking-[0.14em] text-[#E6C97E]">
              Kathmandu Ceremonial Boutique · Chamati
            </p>
            <h1
              className="mt-3 max-w-xl font-display text-[32px] font-semibold leading-[1.14] tracking-tight text-white sm:text-[42px] lg:text-[48px]"
              style={{ textWrap: 'balance' }}
            >
              Heirloom Craft for Sacred Celebrations
            </h1>
            <p className="mt-4 max-w-lg text-[15px] leading-relaxed text-white/85 sm:text-base">
              Handcrafted Annaprasan Jari Malas, embroidered Makhmal clutches, bridal Ghumto,
              Nariwol sagun sets, and festive essentials curated in Kathmandu for weddings, Pasni,
              and family rituals.
            </p>

            <div className="mt-7 flex flex-wrap items-center gap-4">
              <button
                type="button"
                onClick={onExploreFeatured}
                className="inline-flex h-11 items-center gap-2 rounded-lg bg-[#E6C97E] px-5 text-sm font-semibold text-[#181314] transition-colors duration-150 hover:bg-[#F0D99B] whitespace-nowrap shrink-0"
              >
                <span>Explore Featured</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </button>

              <button
                type="button"
                onClick={onExploreBridal}
                className="inline-flex h-11 items-center rounded-lg border border-white/25 px-5 text-sm font-medium text-white transition-colors duration-150 hover:bg-white/10 whitespace-nowrap shrink-0"
              >
                Bridal &amp; Nariwol Sets
              </button>
            </div>
          </div>

          <div className="mt-8 flex flex-wrap items-center gap-x-3 gap-y-1.5 border-t border-white/15 pt-5 text-xs text-[#F3DFB0]">
            <span className="tabular-nums">{totalCount} Curated Pieces</span>
            <span aria-hidden="true">·</span>
            <span>Free Kathmandu Valley Delivery</span>
            <span aria-hidden="true">·</span>
            <span>Nationwide Shipping</span>
            <span aria-hidden="true">·</span>
            <span>Cash &amp; Digital Payment</span>
          </div>
        </div>

        {/* Right Signature Showcase */}
        <div className="flex min-w-0 flex-col justify-between gap-4 lg:col-span-5">
          <div className="flex items-center justify-between border-b border-white/15 pb-3 text-xs text-[#E6C97E]">
            <span className="font-medium">Curated Signatures</span>
            <span className="text-white/70">Select to inspect</span>
          </div>

          {showcase.length > 0 ? (
            <div className="grid grid-cols-3 gap-3 lg:flex-1">
              {showcase.map((item) => (
                <button
                  key={item.code}
                  type="button"
                  onClick={() => onOpenProduct(item.code)}
                  className="group relative flex flex-col overflow-hidden rounded-xl bg-[#360915] text-left transition-transform duration-200 hover:-translate-y-0.5 focus-visible:outline-2 focus-visible:outline-[#E6C97E]"
                >
                  <div className="relative aspect-[4/5] w-full flex-1 overflow-hidden bg-[#F2ECE3]">
                    <ProductImage
                      src={item.images[0] ?? ''}
                      alt={item.name}
                      label={item.name}
                      loading="eager"
                      className="h-full w-full transition-transform duration-300 group-hover:scale-105"
                    />
                    <div className="pointer-events-none absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/80 via-black/35 to-transparent p-2.5 pt-8">
                      <p className="line-clamp-1 text-xs font-semibold text-white">{item.name}</p>
                      <p className="mt-0.5 text-[11px] font-medium text-[#E6C97E] tabular-nums">
                        {formatPrice(item.price)}
                      </p>
                    </div>
                  </div>
                </button>
              ))}
            </div>
          ) : (
            <div className="flex flex-1 items-center justify-center rounded-xl bg-white/5 p-8">
              <img
                src="/sujan_store_logo.png"
                alt="Sujan Store Emblem"
                className="h-24 w-24 object-contain"
              />
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
