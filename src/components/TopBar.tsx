import { Menu, X } from 'lucide-react';
import { useState } from 'react';
import { COPY } from '../data/i18n';
import type { Language, NavSection } from '../types';

interface TopBarProps {
  activeSection: NavSection;
  language: Language;
  onNavigate: (section: NavSection) => void;
  onPrimaryAction: () => void;
}

export function TopBar({
  activeSection,
  language,
  onNavigate,
  onPrimaryAction,
}: TopBarProps) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const t = COPY[language].nav;

  const links: { id: NavSection; label: string }[] = [
    { id: 'doctors', label: t.doctors },
    { id: 'hospitals', label: language === 'bn' ? 'হাসপাতাল' : 'Hospitals' },
    { id: 'medicines', label: t.medicines },
    { id: 'labs', label: t.labs },
    { id: 'ambulance', label: t.ambulance },
  ];

  const handleSelect = (id: NavSection) => {
    onNavigate(id);
    setMobileOpen(false);
  };

  return (
    <header className="sticky top-0 z-40 border-b border-[#DDE5E2] bg-white/95 backdrop-blur-sm">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-8 px-4 sm:px-6 lg:px-8">
        <button
          type="button"
          onClick={() => handleSelect('home')}
          className="font-display text-lg font-bold tracking-tight text-[#0E1F1B] whitespace-nowrap shrink-0 transition-opacity hover:opacity-80"
        >
          Nogod Health Seba
        </button>

        <nav
          aria-label="Primary navigation"
          className="hidden md:flex items-center gap-7"
        >
          {links.map((link) => {
            const isActive = activeSection === link.id;
            return (
              <button
                key={link.id}
                type="button"
                onClick={() => handleSelect(link.id)}
                className={`relative py-1 text-sm font-medium whitespace-nowrap shrink-0 transition-colors ${
                  isActive
                    ? 'text-[#0B6E5B]'
                    : 'text-[#4A615B] hover:text-[#0E1F1B]'
                }`}
              >
                {link.label}
                {isActive && (
                  <span
                    aria-hidden="true"
                    className="absolute inset-x-0 -bottom-[21px] h-[2px] bg-[#0B6E5B]"
                  />
                )}
              </button>
            );
          })}
        </nav>

        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={onPrimaryAction}
            className="hidden sm:inline-flex items-center justify-center rounded-lg bg-[#0B6E5B] px-4 py-2 text-sm font-semibold text-white whitespace-nowrap shrink-0 transition-colors hover:bg-[#085748]"
          >
            {t.health}
          </button>

          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            aria-label={mobileOpen ? 'Close menu' : 'Open menu'}
            aria-expanded={mobileOpen}
            className="inline-flex md:hidden h-11 w-11 items-center justify-center rounded-lg border border-[#DDE5E2] text-[#0E1F1B] hover:bg-[#EEF3F1]"
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {mobileOpen && (
        <div className="md:hidden border-t border-[#DDE5E2] bg-white px-4 py-4">
          <nav className="flex flex-col gap-1" aria-label="Mobile navigation">
            {links.map((link) => {
              const isActive = activeSection === link.id;
              return (
                <button
                  key={link.id}
                  type="button"
                  onClick={() => handleSelect(link.id)}
                  className={`flex min-h-[44px] items-center rounded-lg px-3 text-left text-sm font-medium ${
                    isActive
                      ? 'bg-[#E6F4F0] text-[#0B6E5B]'
                      : 'text-[#0E1F1B] hover:bg-[#F6F8F7]'
                  }`}
                >
                  {link.label}
                </button>
              );
            })}
            <button
              type="button"
              onClick={() => {
                setMobileOpen(false);
                onPrimaryAction();
              }}
              className="mt-2 flex min-h-[44px] items-center justify-center rounded-lg bg-[#0B6E5B] px-4 text-sm font-semibold text-white hover:bg-[#085748]"
            >
              {t.health}
            </button>
          </nav>
        </div>
      )}
    </header>
  );
}
