/**
 * Revision History:
 * - Build 2 (2026-12-14): Added Return & Exchange Policy summary card with link to full policy.
 */
import { ArrowUpRight, Mail, MapPin, MessageCircle, QrCode, ShieldCheck } from 'lucide-react';
import { STORE_CONFIG } from '../config/store';

interface AboutSectionProps {
  productCount: number;
  onBrowseCollection: () => void;
  onOpenReturnPolicy?: () => void;
}

export function AboutSection({
  productCount,
  onBrowseCollection,
  onOpenReturnPolicy,
}: AboutSectionProps) {
  return (
    <div className="mx-auto max-w-[1000px] px-4 pb-20 pt-8 sm:px-6">
      {/* Boutique Header Banner */}
      <section className="overflow-hidden rounded-2xl bg-[#4B0E1E] px-6 py-10 text-center text-white sm:px-12 sm:py-12">
        <img
          src="/sujan_store_logo.png"
          alt="New Sujan Store Emblem"
          className="mx-auto h-20 w-20 object-contain"
        />
        <p className="mt-4 text-xs font-medium tracking-[0.14em] text-[#E6C97E]">
          {STORE_CONFIG.LOCATION_SHORT} · Nepal
        </p>
        <h1 className="mt-2 font-display text-3xl font-semibold tracking-tight text-white sm:text-4xl">
          {STORE_CONFIG.STORE_NAME}
        </h1>
        <p className="mt-1.5 text-sm text-[#F3DFB0]">{STORE_CONFIG.BRAND_TAGLINE}</p>
        <div className="mx-auto my-5 h-px w-20 bg-[#C9A24D]/60" />
        <p className="mx-auto max-w-lg text-sm leading-relaxed text-white/85 tabular-nums">
          {productCount} handcrafted pieces curated for Nepali Weddings, Pasni (Annaprashan),
          Bratabandha, Teej, Tihar, and family celebrations.
        </p>
      </section>

      {/* Story & Contact Grid */}
      <div className="mt-8 grid gap-6 md:grid-cols-12">
        <section className="rounded-2xl border border-[#E6DFD6] bg-white p-6 md:col-span-7">
          <h2 className="font-display text-2xl font-semibold text-[#6B182C]">Our Heritage</h2>
          <p className="mt-3 text-[15px] leading-relaxed text-[#61585A]">
            Rooted in Kathmandu, {STORE_CONFIG.STORE_NAME} specializes
            in authentic Nepali ceremonial attire, handcrafted Annaprasan Jari Malas, bridal Ghumto,
            embroidered velvet Makhmal potli clutches, decorated Nariwol sagun platters, traditional
            Lachha Dhago, and festive essentials.
          </p>
          <p className="mt-3 text-[15px] leading-relaxed text-[#61585A]">
            Every piece is photographed from multiple angles so families across Nepal and abroad can
            inspect intricate beadwork, embroidery, and finishes with complete confidence before
            ordering.
          </p>

          <div className="mt-6 flex flex-wrap items-center gap-x-3 gap-y-1.5 border-t border-[#E6DFD6] pt-4 text-xs font-medium text-[#181314]">
            <span>Free Delivery in Kathmandu Valley</span>
            <span aria-hidden="true" className="text-[#B08938]">
              ·
            </span>
            <span>Nationwide Shipping</span>
            <span aria-hidden="true" className="text-[#B08938]">
              ·
            </span>
            <span>Cash on Delivery &amp; Digital Payment</span>
          </div>

          <button
            type="button"
            onClick={onBrowseCollection}
            className="mt-6 inline-flex h-11 items-center rounded-lg bg-[#6B182C] px-5 text-sm font-semibold text-white transition-colors hover:bg-[#4D0F1E]"
          >
            Browse Full Collection
          </button>
        </section>

        <section className="rounded-2xl border border-[#E6DFD6] bg-white p-6 md:col-span-5">
          <h2 className="font-display text-2xl font-semibold text-[#6B182C]">Direct Contact</h2>
          <div className="mt-4 space-y-3">
            <a
              href={`https://wa.me/${STORE_CONFIG.WHATSAPP_NUMBER}`}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center gap-3 rounded-xl bg-[#FAF8F5] p-3.5 transition-colors hover:bg-[#F3EFE8]"
            >
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-white text-[#1B8A4B]">
                <MessageCircle className="h-5 w-5" aria-hidden="true" />
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-xs text-[#61585A]">WhatsApp &amp; Phone</p>
                <p className="truncate text-sm font-semibold text-[#181314] tabular-nums">
                  {STORE_CONFIG.DISPLAY_PHONE}
                </p>
              </div>
              <ArrowUpRight className="h-4 w-4 shrink-0 text-[#61585A]" aria-hidden="true" />
            </a>

            <a
              href={`mailto:${STORE_CONFIG.CONTACT_EMAIL}`}
              className="flex items-center gap-3 rounded-xl bg-[#FAF8F5] p-3.5 transition-colors hover:bg-[#F3EFE8]"
            >
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-white text-[#6B182C]">
                <Mail className="h-5 w-5" aria-hidden="true" />
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-xs text-[#61585A]">Email</p>
                <p className="truncate text-sm font-semibold text-[#181314]">
                  {STORE_CONFIG.CONTACT_EMAIL}
                </p>
              </div>
              <ArrowUpRight className="h-4 w-4 shrink-0 text-[#61585A]" aria-hidden="true" />
            </a>

            <div className="flex items-center gap-3 rounded-xl bg-[#FAF8F5] p-3.5">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-white text-[#8F6A24]">
                <MapPin className="h-5 w-5" aria-hidden="true" />
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-xs text-[#61585A]">Boutique &amp; Delivery</p>
                <p className="text-sm font-semibold text-[#181314]">
                  Chamati, Kathmandu · All Nepal Delivery
                </p>
              </div>
            </div>

            <div className="flex items-center gap-3 rounded-xl bg-[#FAF8F5] p-3.5 border border-[#E6DFD6]">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-white text-[#C4161C] border border-[#E6DFD6]">
                <QrCode className="h-5 w-5" aria-hidden="true" />
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-1.5">
                  <span className="text-xs font-semibold text-[#181314]">Fonepay Digital Payments</span>
                  <span className="rounded bg-[#C4161C] px-1.5 py-0.2 text-[9px] font-bold text-white uppercase">NRB</span>
                </div>
                <p className="text-[11px] text-[#61585A] mt-0.5">
                  Terminal: <span className="font-mono text-[#181314] font-semibold">2222110019624167</span> · Nayabazar
                </p>
              </div>
            </div>
          </div>
        </section>
      </div>

      {/* Return & Exchange Policy Summary */}
      <section className="mt-6 rounded-2xl border border-[#E6DFD6] bg-white p-6">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div className="flex items-start gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#F9EFF1] text-[#6B182C]">
              <ShieldCheck className="h-5 w-5" aria-hidden="true" />
            </div>
            <div>
              <h2 className="font-display text-lg font-semibold text-[#181314]">
                Return &amp; Exchange Policy
              </h2>
              <p className="mt-1 text-sm text-[#61585A]">
                All ceremonial &amp; handcrafted items are final sale (no return or exchange). Size
                exchange is accepted on shoes (Footwear) only if the size is not correct.
              </p>
            </div>
          </div>
          {onOpenReturnPolicy && (
            <button
              type="button"
              onClick={onOpenReturnPolicy}
              className="inline-flex h-10 shrink-0 items-center rounded-lg border border-[#6B182C]/30 bg-[#F9EFF1] px-4 text-xs font-semibold text-[#6B182C] transition-colors hover:bg-[#F2DFE3] whitespace-nowrap"
            >
              Read Full Policy
            </button>
          )}
        </div>
      </section>

      {/* Verified Online Channels */}
      <section className="mt-6 rounded-2xl border border-[#E6DFD6] bg-white p-6">
        <h2 className="font-display text-xl font-semibold text-[#181314]">
          Official Channels &amp; Marketplaces
        </h2>
        <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
          {STORE_CONFIG.SOCIAL_LINKS.map((link) => (
            <a
              key={link.label}
              href={link.url}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center justify-between rounded-xl border border-[#E6DFD6] bg-[#FAF8F5] px-4 py-3 text-sm font-semibold text-[#181314] transition-colors hover:border-[#6B182C]/40 hover:text-[#6B182C]"
            >
              <span className="truncate">{link.label}</span>
              <ArrowUpRight className="h-4 w-4 shrink-0 text-[#6B182C]" aria-hidden="true" />
            </a>
          ))}
        </div>
      </section>
    </div>
  );
}
