import { COPY } from '../data/i18n';
import type { Language, NavSection } from '../types';

interface FooterProps {
  language: Language;
  onLanguageChange: (lang: Language) => void;
  onNavigate: (section: NavSection) => void;
}

export function Footer({ language, onLanguageChange, onNavigate }: FooterProps) {
  const t = COPY[language];

  return (
    <footer className="border-t border-[#DDE5E2] bg-white">
      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8 py-12">
        <div className="flex flex-col md:flex-row justify-between gap-8">
          <div className="max-w-sm space-y-2.5">
            <p className="font-display text-lg font-bold tracking-tight text-[#0E1F1B]">
              Nogod Health Seba
            </p>
            <p className="text-sm leading-relaxed text-[#4A615B]">
              {t.footer.tagline}
            </p>
            <p className="text-xs font-semibold text-[#0B6E5B] tabular-nums pt-1">
              {t.footer.hotline}
            </p>
          </div>

          <div className="flex flex-wrap gap-10 text-sm">
            <div className="space-y-2.5">
              <p className="font-semibold text-[#0E1F1B]">Services</p>
              <ul className="space-y-2 text-[#4A615B]">
                <li>
                  <button type="button" onClick={() => onNavigate('doctors')} className="hover:text-[#0B6E5B]">
                    {t.nav.doctors}
                  </button>
                </li>
                <li>
                  <button type="button" onClick={() => onNavigate('hospitals')} className="hover:text-[#0B6E5B]">
                    {language === 'bn' ? 'হাসপাতাল ও ক্লিনিক' : 'Clinics & Hospitals'}
                  </button>
                </li>
                <li>
                  <button type="button" onClick={() => onNavigate('medicines')} className="hover:text-[#0B6E5B]">
                    {t.nav.medicines}
                  </button>
                </li>
                <li>
                  <button type="button" onClick={() => onNavigate('labs')} className="hover:text-[#0B6E5B]">
                    {t.nav.labs}
                  </button>
                </li>
                <li>
                  <button type="button" onClick={() => onNavigate('ambulance')} className="hover:text-[#0B6E5B]">
                    {t.nav.ambulance}
                  </button>
                </li>
              </ul>
            </div>

            <div className="space-y-2.5">
              <p className="font-semibold text-[#0E1F1B]">Account</p>
              <ul className="space-y-2 text-[#4A615B]">
                <li>
                  <button type="button" onClick={() => onNavigate('health')} className="hover:text-[#0B6E5B]">
                    {t.nav.health}
                  </button>
                </li>
                <li className="pt-1">
                  <div className="inline-flex rounded-md bg-[#EEF3F1] p-0.5 text-xs">
                    <button
                      type="button"
                      onClick={() => onLanguageChange('en')}
                      className={`rounded px-2 py-1 ${
                        language === 'en' ? 'bg-white text-[#0E1F1B] font-semibold' : 'text-[#4A615B]'
                      }`}
                    >
                      EN
                    </button>
                    <button
                      type="button"
                      onClick={() => onLanguageChange('bn')}
                      className={`rounded px-2 py-1 ${
                        language === 'bn' ? 'bg-white text-[#0E1F1B] font-semibold' : 'text-[#4A615B]'
                      }`}
                    >
                      বাংলা
                    </button>
                  </div>
                </li>
              </ul>
            </div>
          </div>
        </div>

        <div className="mt-10 border-t border-[#EEF2F0] pt-6 flex flex-col sm:flex-row justify-between gap-3 text-xs text-[#6B8079]">
          <p>© {new Date().getFullYear()} Nogod Health Seba. All rights reserved.</p>
          <p className="max-w-lg sm:text-right">{t.footer.note}</p>
        </div>
      </div>
    </footer>
  );
}
