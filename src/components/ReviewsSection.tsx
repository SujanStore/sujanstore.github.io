import {
  Camera,
  CheckCircle2,
  Heart,
  MessageSquare,
  Sparkles,
  Star,
  X,
} from 'lucide-react';
import { type FormEvent, useState } from 'react';
import { REVIEWS_DATA } from '../data/reviews';
import { type Language, TRANSLATIONS } from '../lib/i18n';
import type { ReviewItem } from '../types';

interface ReviewsSectionProps {
  customReviews: ReviewItem[];
  locale: Language;
  onAddReview: (review: {
    authorName: string;
    city: string;
    ceremony: string;
    rating: number;
    comment: string;
  }) => Promise<void>;
  onOpenProduct: (code: string) => void;
}

const CEREMONY_EVENT_PHOTOS = [
  {
    image: '/images/SS25-259_1.jpg',
    code: 'SS25-259',
    caption: 'Annaprashan Jari Mala (First Rice Feeding)',
    nepaliCaption: 'अन्नप्राशन (पास्नी) जरी माला',
    location: 'Chamati, Kathmandu',
  },
  {
    image: '/images/SS25-255_1.jpg',
    code: 'SS25-255',
    caption: 'Shubh Vivah Sagun Platter & Decorated Nariwal',
    nepaliCaption: 'शुभ विवाह सगुन थाली तथा नरिवल सेट',
    location: 'Patan, Lalitpur',
  },
  {
    image: '/images/SS25-016_1.jpg',
    code: 'SS25-016',
    caption: 'Bridal Ghumto Veil & Sindur Chopne',
    nepaliCaption: 'दुलही घुम्टो तथा सिन्दूर चोप्ने',
    location: 'Baluwatar, Kathmandu',
  },
  {
    image: '/images/SS25-227_1.jpg',
    code: 'SS25-227',
    caption: 'Handcrafted Dubo Jari Mala for Wedding',
    nepaliCaption: 'विवाहको लागि दुबो जरी माला',
    location: 'Bhaktapur',
  },
];

export function ReviewsSection({
  customReviews,
  locale,
  onAddReview,
  onOpenProduct,
}: ReviewsSectionProps) {
  const t = TRANSLATIONS[locale];
  const allReviews = [...customReviews, ...REVIEWS_DATA];

  const [activeFilter, setActiveFilter] = useState<string>('all');
  const [modalOpen, setModalOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const [draftName, setDraftName] = useState('');
  const [draftCity, setDraftCity] = useState('');
  const [draftCeremony, setDraftCeremony] = useState('Wedding / Swayambar');
  const [draftRating, setDraftRating] = useState(5);
  const [draftComment, setDraftComment] = useState('');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const filteredReviews = allReviews.filter((r) => {
    if (activeFilter === 'all') return true;
    if (activeFilter === 'pasni')
      return r.ceremony.toLowerCase().includes('pasni') || r.ceremony.toLowerCase().includes('annaprashan');
    if (activeFilter === 'marriage')
      return r.ceremony.toLowerCase().includes('wedding') || r.ceremony.toLowerCase().includes('marriage') || r.ceremony.toLowerCase().includes('swayambar');
    if (activeFilter === 'festive')
      return r.ceremony.toLowerCase().includes('tihar') || r.ceremony.toLowerCase().includes('bhai') || r.ceremony.toLowerCase().includes('puja');
    return true;
  });

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!draftName.trim()) {
      setErrorMsg(locale === 'ne' ? 'कृपया आफ्नो नाम लेख्नुहोस्।' : 'Please enter your name.');
      return;
    }
    if (!draftCity.trim()) {
      setErrorMsg(locale === 'ne' ? 'कृपया सहर वा ठेगाना लेख्नुहोस्।' : 'Please enter your city.');
      return;
    }
    if (!draftComment.trim() || draftComment.trim().length < 5) {
      setErrorMsg(
        locale === 'ne'
          ? 'कृपया कम्तीमा ५ अक्षरको प्रतिक्रिया लेख्नुहोस्।'
          : 'Please enter a review of at least 5 characters.'
      );
      return;
    }

    setSubmitting(true);
    setErrorMsg(null);
    try {
      await onAddReview({
        authorName: draftName.trim(),
        city: draftCity.trim(),
        ceremony: draftCeremony.trim(),
        rating: draftRating,
        comment: draftComment.trim(),
      });
      setModalOpen(false);
      setDraftName('');
      setDraftCity('');
      setDraftComment('');
    } catch {
      setErrorMsg(locale === 'ne' ? 'प्रतिक्रिया पठाउन सकिएन।' : 'Failed to submit review.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto max-w-[1200px] px-4 pb-24 pt-8 sm:px-6">
      {/* Editorial Header */}
      <div className="mb-10 text-center">
        <div className="inline-flex items-center gap-2 rounded-full bg-[#F3EFE8] px-4 py-1.5 text-xs font-semibold text-[#8F6A24]">
          <Heart className="h-3.5 w-3.5 fill-[#8F6A24]" aria-hidden="true" />
          <span>{locale === 'ne' ? '१३०+ नेपाली परिवारको विश्वास' : 'Trusted by 130+ Families'}</span>
        </div>
        <h1 className="mt-3 font-display text-3xl font-semibold text-[#181314] sm:text-4xl">
          {t.reviewsHeading}
        </h1>
        <p className="mx-auto mt-2.5 max-w-2xl text-sm leading-relaxed text-[#61585A] sm:text-base">
          {t.reviewsSub}
        </p>
      </div>

      {/* Aggregate Rating & Verification Card */}
      <section className="mb-10 rounded-2xl border border-[#E6DFD6] bg-white p-6 sm:p-8">
        <div className="flex flex-col items-center justify-between gap-6 md:flex-row md:items-center">
          <div className="flex flex-col items-center gap-4 text-center sm:flex-row sm:text-left">
            <div className="flex h-20 w-20 shrink-0 items-center justify-center rounded-2xl bg-[#4B0E1E] text-white">
              <span className="font-display text-3xl font-bold text-[#E6C97E] tabular-nums">
                4.9
              </span>
            </div>
            <div>
              <div className="flex items-center justify-center gap-1 text-[#D97706] sm:justify-start">
                {[1, 2, 3, 4, 5].map((s) => (
                  <Star key={s} className="h-4 w-4 fill-[#D97706]" aria-hidden="true" />
                ))}
              </div>
              <p className="mt-1 font-display text-lg font-semibold text-[#181314]">
                {locale === 'ne' ? 'उत्कृष्ट ग्राहक सन्तुष्टि' : 'Exceptional Ceremonial Trust'}
              </p>
              <p className="text-xs text-[#61585A]">
                {locale === 'ne'
                  ? '१३०+ विवाह, पास्नी तथा पारिवारिक उत्सवहरूमा प्रमाणित'
                  : 'Verified across 138+ Weddings, Pasni & Family Celebrations in Nepal & Abroad'}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-3">
            <button
              type="button"
              onClick={() => setModalOpen(true)}
              className="inline-flex h-11 items-center gap-2 rounded-xl bg-[#6B182C] px-5 text-sm font-semibold text-white transition-colors hover:bg-[#4D0F1E] whitespace-nowrap"
            >
              <MessageSquare className="h-4 w-4" aria-hidden="true" />
              <span>{t.writeReview}</span>
            </button>
          </div>
        </div>
      </section>

      {/* Real Ceremony Event Photos Showcase */}
      <section className="mb-12">
        <div className="mb-4 flex items-center justify-between">
          <div className="flex items-center gap-2 text-xs font-semibold text-[#8F6A24]">
            <Camera className="h-4 w-4" aria-hidden="true" />
            <span>{locale === 'ne' ? 'वास्तविक उत्सवका झलकहरू' : 'Real Ceremony Event Moments'}</span>
          </div>
          <span className="text-xs text-[#61585A]">
            {locale === 'ne' ? 'काठमाडौँ उपत्यका' : 'Kathmandu Valley & Beyond'}
          </span>
        </div>

        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 sm:gap-4">
          {CEREMONY_EVENT_PHOTOS.map((photo, idx) => (
            <button
              key={idx}
              type="button"
              onClick={() => onOpenProduct(photo.code)}
              className="group relative flex flex-col overflow-hidden rounded-xl border border-[#E6DFD6] bg-[#F3EFE8] text-left transition-transform duration-200 hover:-translate-y-0.5"
            >
              <div className="relative aspect-square w-full overflow-hidden">
                <img
                  src={photo.image}
                  alt={photo.caption}
                  className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                />
                <div className="pointer-events-none absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/85 via-black/40 to-transparent p-3 pt-8">
                  <p className="line-clamp-1 text-xs font-semibold text-white">
                    {locale === 'ne' ? photo.nepaliCaption : photo.caption}
                  </p>
                  <p className="text-[11px] text-[#E6C97E]">{photo.location}</p>
                </div>
              </div>
            </button>
          ))}
        </div>
      </section>

      {/* Ceremony Filter Tabs */}
      <div className="mb-6 flex flex-wrap items-center gap-2">
        {[
          { key: 'all', label: locale === 'ne' ? 'सबै प्रतिक्रिया' : 'All Reviews' },
          { key: 'pasni', label: locale === 'ne' ? 'पास्नी (अन्नप्राशन)' : 'Annaprashan (Pasni)' },
          { key: 'marriage', label: locale === 'ne' ? 'विवाह तथा स्वयम्बर' : 'Wedding & Swayambar' },
          { key: 'festive', label: locale === 'ne' ? 'तिहार तथा चाडपर्व' : 'Festive & Bhai Tika' },
        ].map((tab) => (
          <button
            key={tab.key}
            type="button"
            onClick={() => setActiveFilter(tab.key)}
            className={`h-9 rounded-lg px-4 text-xs font-semibold transition-colors ${
              activeFilter === tab.key
                ? 'bg-[#6B182C] text-white'
                : 'bg-white border border-[#E6DFD6] text-[#61585A] hover:border-[#6B182C]/40 hover:text-[#181314]'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Reviews Cards List */}
      <div className="grid gap-5 md:grid-cols-2">
        {filteredReviews.map((review) => (
          <article
            key={review.id}
            className="flex flex-col justify-between rounded-2xl border border-[#E6DFD6] bg-white p-6 shadow-xs"
          >
            <div>
              <div className="flex items-start justify-between gap-3">
                <div>
                  <div className="flex items-center gap-2">
                    <h3 className="text-base font-semibold text-[#181314]">
                      {review.authorName}
                    </h3>
                    {review.verifiedPurchase && (
                      <span className="inline-flex items-center gap-1 rounded bg-[#E4F4EA] px-2 py-0.5 text-[11px] font-semibold text-[#146C3A]">
                        <CheckCircle2 className="h-3 w-3" aria-hidden="true" />
                        <span>{locale === 'ne' ? 'प्रमाणित खरिद' : 'Verified'}</span>
                      </span>
                    )}
                  </div>
                  <p className="mt-0.5 text-xs text-[#61585A]">
                    {review.city} · {review.ceremony}
                  </p>
                </div>

                <div className="flex items-center gap-0.5 text-[#D97706] shrink-0">
                  {Array.from({ length: review.rating }).map((_, i) => (
                    <Star key={i} className="h-3.5 w-3.5 fill-[#D97706]" aria-hidden="true" />
                  ))}
                </div>
              </div>

              <p className="mt-4 text-sm leading-relaxed text-[#181314]">
                “{locale === 'ne' && review.nepaliComment ? review.nepaliComment : review.comment}”
              </p>
            </div>

            <div className="mt-5 flex items-center justify-between border-t border-[#EFEAE2] pt-3 text-[11px] text-[#61585A]">
              <span>{review.date}</span>
              <span className="font-medium text-[#8F6A24]">
                {locale === 'ne' ? 'नयाँ सुजन स्टोर ग्राहक' : 'New Sujan Store Shopper'}
              </span>
            </div>
          </article>
        ))}
      </div>

      {/* Write a Review Modal */}
      {modalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
        >
          <div
            className="fixed inset-0 bg-[#181314]/50 backdrop-blur-xs"
            onClick={() => setModalOpen(false)}
            aria-hidden="true"
          />

          <div className="relative z-10 w-full max-w-lg rounded-2xl border border-[#E6DFD6] bg-white p-6 shadow-2xl">
            <div className="flex items-center justify-between border-b border-[#E6DFD6] pb-3">
              <h2 className="font-display text-xl font-semibold text-[#181314]">
                {t.writeReview}
              </h2>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-[#61585A] hover:bg-[#FAF8F5] hover:text-[#181314]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={(e) => void handleSubmit(e)} className="mt-4 space-y-3.5">
              <div>
                <label className="block text-xs font-semibold text-[#181314]">
                  {locale === 'ne' ? 'तपाईंको मूल्याङ्कन' : 'Rating'}
                </label>
                <div className="mt-1 flex items-center gap-1.5">
                  {[1, 2, 3, 4, 5].map((star) => (
                    <button
                      key={star}
                      type="button"
                      onClick={() => setDraftRating(star)}
                      className="p-1 focus:outline-none"
                    >
                      <Star
                        className={`h-6 w-6 ${
                          star <= draftRating
                            ? 'fill-[#D97706] text-[#D97706]'
                            : 'text-[#D4C7B8]'
                        }`}
                      />
                    </button>
                  ))}
                  <span className="ml-2 text-xs font-semibold text-[#181314]">
                    {draftRating} / 5 Stars
                  </span>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#181314]">
                  {locale === 'ne' ? 'तपाईंको पूरा नाम *' : 'Your Full Name *'}
                </label>
                <input
                  type="text"
                  value={draftName}
                  onChange={(e) => setDraftName(e.target.value)}
                  placeholder="e.g. Anjali Shakya"
                  className="mt-1 h-10 w-full rounded-lg border border-[#E6DFD6] bg-[#FAF8F5] px-3 text-sm text-[#181314] focus:border-[#6B182C] focus:bg-white focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-[#181314]">
                    {locale === 'ne' ? 'ठेगाना / सहर *' : 'City / Location *'}
                  </label>
                  <input
                    type="text"
                    value={draftCity}
                    onChange={(e) => setDraftCity(e.target.value)}
                    placeholder="e.g. Patan, Lalitpur"
                    className="mt-1 h-10 w-full rounded-lg border border-[#E6DFD6] bg-[#FAF8F5] px-3 text-sm text-[#181314] focus:border-[#6B182C] focus:bg-white focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#181314]">
                    {locale === 'ne' ? 'संस्कार / उत्सव' : 'Ceremony Type'}
                  </label>
                  <select
                    value={draftCeremony}
                    onChange={(e) => setDraftCeremony(e.target.value)}
                    className="mt-1 h-10 w-full rounded-lg border border-[#E6DFD6] bg-[#FAF8F5] px-2.5 text-xs text-[#181314] focus:border-[#6B182C] focus:bg-white focus:outline-none"
                  >
                    <option value="Annaprashan (Pasni)">Annaprashan (Pasni)</option>
                    <option value="Wedding / Swayambar">Wedding / Swayambar</option>
                    <option value="Bratabandha">Bratabandha</option>
                    <option value="Bhai Tika / Tihar">Bhai Tika / Tihar</option>
                    <option value="Festive Pooja">Festive Pooja</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#181314]">
                  {locale === 'ne' ? 'तपाईंको अनुभव / प्रतिक्रिया *' : 'Your Review / Story *'}
                </label>
                <textarea
                  rows={3}
                  value={draftComment}
                  onChange={(e) => setDraftComment(e.target.value)}
                  placeholder="Share details about the craftsmanship, delivery, and how it added to your family celebration..."
                  className="mt-1 w-full rounded-lg border border-[#E6DFD6] bg-[#FAF8F5] px-3 py-2 text-sm text-[#181314] focus:border-[#6B182C] focus:bg-white focus:outline-none"
                />
              </div>

              {errorMsg && (
                <p className="rounded-lg bg-[#F9EFF1] p-2.5 text-xs font-medium text-[#6B182C]">
                  {errorMsg}
                </p>
              )}

              <div className="pt-2">
                <button
                  type="submit"
                  disabled={submitting}
                  className="inline-flex h-11 w-full items-center justify-center rounded-xl bg-[#6B182C] px-5 text-sm font-semibold text-white transition-colors hover:bg-[#4D0F1E] disabled:opacity-60"
                >
                  {submitting
                    ? locale === 'ne'
                      ? 'पठाउँदै...'
                      : 'Submitting...'
                    : locale === 'ne'
                      ? 'प्रतिक्रिया पठाउनुहोस्'
                      : 'Submit Review'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
