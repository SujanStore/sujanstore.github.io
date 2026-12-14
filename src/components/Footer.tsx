/**
 * Revision History:
 * - Build 2 (2026-12-14): Added Return & Exchange Policy link in Contact list and bottom legal bar.
 */
import { STORE_CONFIG } from '../config/store';

interface FooterProps {
  sections: string[];
  onSelectSection: (section: string) => void;
  onOpenAbout: () => void;
  onOpenReturnPolicy?: () => void;
  onOpenTracker?: () => void;
}

export function Footer({
  sections,
  onSelectSection,
  onOpenAbout,
  onOpenReturnPolicy,
  onOpenTracker,
}: FooterProps) {
  return (
    <footer className="border-t border-[#E6DFD6] bg-white">
      <div className="mx-auto max-w-[1200px] px-4 py-10 sm:px-6">
        <div className="grid gap-8 sm:grid-cols-2 lg:grid-cols-12">
          <div className="lg:col-span-5">
            <div className="flex items-center gap-2.5">
              <img
                src="/sujan_store_logo.png"
                alt=""
                aria-hidden="true"
                className="h-8 w-8 rounded-full bg-[#4B0E1E] p-1 object-contain"
              />
              <span className="font-display text-lg font-semibold text-[#181314]">
                {STORE_CONFIG.STORE_NAME}
              </span>
            </div>
            <p className="mt-3 max-w-sm text-xs leading-relaxed text-[#61585A]">
              Authentic Nepali ceremonial wear, Annaprasan Jari Malas, Makhmal potli bags, bridal
              Ghumto, and Nariwol sagun sets. Chamati, Kathmandu.
            </p>
          </div>

          <div className="lg:col-span-4">
            <h3 className="font-sans text-xs font-semibold text-[#181314]">Collections</h3>
            <ul className="mt-3 grid grid-cols-2 gap-x-4 gap-y-2 text-xs text-[#61585A]">
              {sections.slice(0, 6).map((section) => (
                <li key={section}>
                  <button
                    type="button"
                    onClick={() => onSelectSection(section)}
                    className="text-left transition-colors hover:text-[#6B182C]"
                  >
                    {section}
                  </button>
                </li>
              ))}
            </ul>
          </div>

          <div className="lg:col-span-3">
            <h3 className="font-sans text-xs font-semibold text-[#181314]">Contact</h3>
            <ul className="mt-3 space-y-2 text-xs text-[#61585A]">
              <li>
                <a
                  href={`https://wa.me/${STORE_CONFIG.WHATSAPP_NUMBER}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="tabular-nums transition-colors hover:text-[#6B182C]"
                >
                  WhatsApp: {STORE_CONFIG.DISPLAY_PHONE}
                </a>
              </li>
              <li>
                <a
                  href={`mailto:${STORE_CONFIG.CONTACT_EMAIL}`}
                  className="transition-colors hover:text-[#6B182C]"
                >
                  {STORE_CONFIG.CONTACT_EMAIL}
                </a>
              </li>
              <li>
                <button
                  type="button"
                  onClick={onOpenAbout}
                  className="transition-colors hover:text-[#6B182C]"
                >
                  Chamati, Kathmandu · Store Details
                </button>
              </li>
              {onOpenTracker && (
                <li>
                  <button
                    type="button"
                    onClick={onOpenTracker}
                    className="font-medium text-[#6B182C] transition-colors hover:underline"
                  >
                    Track Your Order Status
                  </button>
                </li>
              )}
              {onOpenReturnPolicy && (
                <li>
                  <button
                    type="button"
                    onClick={onOpenReturnPolicy}
                    className="transition-colors hover:text-[#6B182C]"
                  >
                    Return &amp; Exchange Policy
                  </button>
                </li>
              )}
            </ul>
          </div>
        </div>

        <div className="mt-8 flex flex-col items-center justify-between gap-3 border-t border-[#E6DFD6] pt-6 text-xs text-[#61585A] sm:flex-row">
          <div className="flex flex-wrap items-center justify-center gap-x-3 gap-y-1">
            <p>
              © {new Date().getFullYear()} {STORE_CONFIG.LEGAL_NAME} · sujanstore.com.np
            </p>
            {onOpenReturnPolicy && (
              <>
                <span aria-hidden="true" className="text-[#B08938]">
                  ·
                </span>
                <button
                  type="button"
                  onClick={onOpenReturnPolicy}
                  className="font-medium text-[#6B182C] transition-colors hover:underline"
                >
                  Return &amp; Exchange Policy
                </button>
              </>
            )}
          </div>
          <div className="flex flex-wrap items-center gap-4">
            {STORE_CONFIG.SOCIAL_LINKS.map((link) => (
              <a
                key={link.label}
                href={link.url}
                target="_blank"
                rel="noopener noreferrer"
                className="transition-colors hover:text-[#6B182C]"
              >
                {link.label}
              </a>
            ))}
          </div>
        </div>
      </div>
    </footer>
  );
}
