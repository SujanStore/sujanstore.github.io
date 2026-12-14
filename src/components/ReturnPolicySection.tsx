/**
 * Revision History:
 * - Build 1 (2026-12-14): Created dedicated Return & Exchange Policy section (bilingual en/ne).
 *   States no returns/exchanges on ceremonial/handcrafted items, with shoe size exchange exception only.
 */
import { ArrowLeft, ArrowUpRight, Ban, CheckCircle2, Mail, MessageCircle, RefreshCw, ShieldCheck } from 'lucide-react';
import { STORE_CONFIG } from '../config/store';
import type { Language } from '../types';

interface ReturnPolicySectionProps {
  locale?: Language;
  onBrowseCollection: () => void;
  onBrowseShoes: () => void;
}

export function ReturnPolicySection({
  locale = 'en',
  onBrowseCollection,
  onBrowseShoes,
}: ReturnPolicySectionProps) {
  const isNe = locale === 'ne';

  const exchangeWhatsAppUrl = `https://wa.me/${STORE_CONFIG.WHATSAPP_NUMBER}?text=${encodeURIComponent(
    isNe
      ? 'नमस्ते नयाँ सुजन स्टोर! म जुत्ताको साइज साटफेर (Shoe Size Exchange) को लागि सम्पर्क गर्न चाहन्छु।'
      : 'Namaste New Sujan Store! I would like to request a shoe size exchange for my order.'
  )}`;

  return (
    <div className="mx-auto max-w-[1000px] px-4 pb-20 pt-8 sm:px-6">
      {/* Editorial Header Banner */}
      <section className="overflow-hidden rounded-2xl bg-[#4B0E1E] px-6 py-10 text-center text-white sm:px-12 sm:py-12">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-white/10 text-[#E6C97E]">
          <ShieldCheck className="h-7 w-7" aria-hidden="true" />
        </div>
        <p className="mt-4 text-xs font-medium tracking-[0.14em] text-[#E6C97E] uppercase">
          {STORE_CONFIG.STORE_NAME} · {STORE_CONFIG.LOCATION_SHORT}
        </p>
        <h1 className="mt-2 font-display text-3xl font-semibold tracking-tight text-white sm:text-4xl">
          {isNe ? 'फिर्ता तथा साटफेर नीति' : 'Return & Exchange Policy'}
        </h1>
        <div className="mx-auto my-5 h-px w-20 bg-[#C9A24D]/60" />
        <p className="mx-auto max-w-xl text-sm leading-relaxed text-white/85">
          {isNe
            ? 'हस्तनिर्मित धार्मिक तथा सांस्कृतिक सामग्रीहरूको पवित्रता र गुणस्तर कायम राख्नका लागि हाम्रो स्पष्ट नीति।'
            : 'Clear guidelines for our handcrafted ceremonial wear, bridal accessories, and Makhmal footwear.'}
        </p>
      </section>

      {/* 2-Card Policy Summary */}
      <div className="mt-8 grid gap-6 md:grid-cols-2">
        {/* Card 1: No Return / No Exchange */}
        <section className="rounded-2xl border border-[#E6DFD6] bg-white p-6">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#F9EFF1] text-[#6B182C]">
              <Ban className="h-5 w-5" aria-hidden="true" />
            </div>
            <h2 className="font-display text-xl font-semibold text-[#6B182C]">
              {isNe ? 'फिर्ता र साटफेर नहुने (Final Sale)' : 'No Returns or Exchanges'}
            </h2>
          </div>
          <p className="mt-4 text-sm leading-relaxed text-[#61585A]">
            {isNe
              ? 'हाम्रा जरी माला, मखमली पोटली ब्याग, दुलही घुम्टो, नरिवल सगुन सेट, सिन्दूर चोप्ने, लच्छा धागो र अन्य पूजा तथा विवाह सामग्रीहरू पवित्र संस्कारका लागि तयार पारिने हुँदा डेलिभरी भइसकेपछि फिर्ता (Return), रकम फिर्ता (Refund) वा सामान्य साटफेर (Exchange) गरिने छैन।'
              : 'Because our Jari Malas, Makhmal Potli Bags, Bridal Ghumto, Nariwol Sagun Sets, Sindur Chopne, Lachha Dhago, and ceremonial items are handcrafted for sacred rituals and personal celebrations, we do not accept returns, refunds, or general exchanges once an order is delivered.'}
          </p>
          <p className="mt-3 text-xs leading-relaxed text-[#61585A]">
            {isNe
              ? 'अर्डर गर्नुअघि कृपया सबै फोटोहरू र विवरण राम्ररी हेर्नुहोस्, वा डेलिभरीको समयमा नै सामग्री जाँच गर्नुहोस्।'
              : 'We encourage customers to inspect multi-angle product photos before ordering and check items upon delivery.'}
          </p>
        </section>

        {/* Card 2: Footwear Size Exchange Exception */}
        <section className="rounded-2xl border border-[#1B8A4B]/30 bg-white p-6">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#F2FAF5] text-[#146C3A]">
              <RefreshCw className="h-5 w-5" aria-hidden="true" />
            </div>
            <h2 className="font-display text-xl font-semibold text-[#146C3A]">
              {isNe ? 'जुत्ताको साइज साटफेर मात्र (Footwear Only)' : 'Shoe Size Exchange Only'}
            </h2>
          </div>
          <p className="mt-4 text-sm leading-relaxed text-[#61585A]">
            {isNe
              ? 'हामी केवल जुत्ता (Makhmal Bridal Shoes / Footwear) मा साइज नमिलेको खण्डमा मात्र साइज साटफेर स्वीकार गर्दछौं। अन्य कुनै पनि सामग्रीमा साटफेर वा फिर्ता हुँदैन।'
              : 'We only accept exchanges on shoes (Makhmal Bridal Shoes / Footwear) if the size is not correct. No cash refunds or returns are offered—size exchange on shoes only.'}
          </p>
          <ul className="mt-4 space-y-2 text-xs text-[#181314]">
            <li className="flex items-start gap-2">
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#1B8A4B]" aria-hidden="true" />
              <span>
                {isNe
                  ? 'जुत्ता नलगाइएको, सफा र मौलिक अवस्थामा हुनुपर्नेछ।'
                  : 'Shoes must be completely unworn, clean, and in original condition.'}
              </span>
            </li>
            <li className="flex items-start gap-2">
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#1B8A4B]" aria-hidden="true" />
              <span>
                {isNe
                  ? 'डेलिभरी पाएको २४–४८ घण्टाभित्र अर्डर नम्बरसहित ह्वाट्सएपमा सम्पर्क गर्नुहोस्।'
                  : 'Contact us within 24–48 hours of delivery with your order reference.'}
              </span>
            </li>
            <li className="flex items-start gap-2">
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#1B8A4B]" aria-hidden="true" />
              <span>
                {isNe
                  ? 'उपलब्धता अनुसार सही साइजको जुत्ता साटफेर गरिनेछ।'
                  : 'Replacement size is subject to stock availability.'}
              </span>
            </li>
          </ul>
        </section>
      </div>

      {/* Contact & Navigation Actions */}
      <section className="mt-6 rounded-2xl border border-[#E6DFD6] bg-white p-6">
        <h2 className="font-display text-xl font-semibold text-[#181314]">
          {isNe ? 'जुत्ताको साइज साटफेरको लागि सम्पर्क' : 'Need a Shoe Size Exchange?'}
        </h2>
        <p className="mt-2 text-sm text-[#61585A]">
          {isNe
            ? 'यदि तपाईंले मगाउनुभएको जुत्ताको साइज मिलेन भने कृपया तलको ह्वाट्सएप वा इमेल मार्फत तुरुन्तै सम्पर्क गर्नुहोस्।'
            : 'If your Makhmal bridal shoes do not fit, reach out to our Chamati, Kathmandu team with your order ID and required size.'}
        </p>

        <div className="mt-5 flex flex-wrap items-center gap-3">
          <a
            href={exchangeWhatsAppUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex h-11 items-center gap-2 rounded-xl bg-[#1B8A4B] px-5 text-sm font-semibold text-white transition-colors hover:bg-[#146C3A]"
          >
            <MessageCircle className="h-4 w-4" aria-hidden="true" />
            <span>{isNe ? 'ह्वाट्सएपमा सम्पर्क गर्नुहोस्' : 'WhatsApp for Shoe Size Exchange'}</span>
            <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
          </a>

          <a
            href={`mailto:${STORE_CONFIG.CONTACT_EMAIL}?subject=${encodeURIComponent('Shoe Size Exchange Request - New Sujan Store')}`}
            className="inline-flex h-11 items-center gap-2 rounded-xl border border-[#E6DFD6] bg-[#FAF8F5] px-5 text-sm font-semibold text-[#181314] transition-colors hover:border-[#6B182C]/40 hover:text-[#6B182C]"
          >
            <Mail className="h-4 w-4 text-[#6B182C]" aria-hidden="true" />
            <span>{STORE_CONFIG.CONTACT_EMAIL}</span>
          </a>

          <button
            type="button"
            onClick={onBrowseShoes}
            className="inline-flex h-11 items-center rounded-xl border border-[#6B182C]/30 bg-[#F9EFF1] px-5 text-sm font-semibold text-[#6B182C] transition-colors hover:bg-[#F2DFE3]"
          >
            {isNe ? 'जुत्ता सङ्ग्रह हेर्नुहोस्' : 'Browse Footwear Collection'}
          </button>

          <button
            type="button"
            onClick={onBrowseCollection}
            className="inline-flex h-11 items-center gap-1.5 rounded-xl px-4 text-sm font-semibold text-[#61585A] transition-colors hover:text-[#181314]"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            <span>{isNe ? 'सङ्ग्रहमा फर्कनुहोस्' : 'Back to Collection'}</span>
          </button>
        </div>
      </section>
    </div>
  );
}
