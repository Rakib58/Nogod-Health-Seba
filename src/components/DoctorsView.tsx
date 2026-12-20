import { Languages, Search, Stethoscope } from 'lucide-react';
import { useMemo, useState } from 'react';
import { DOCTORS, DOCTOR_CITIES, DOCTOR_SPECIALTIES } from '../data/catalog';
import type { ConsultationMode, Doctor, Language } from '../types';
import { formatBDT } from '../utils/storage';
import { SymptomTriagePanel } from './SymptomTriagePanel';

interface DoctorsViewProps {
  language: Language;
  initialQuery?: string;
  initialSpecialty?: string;
  initialOpenTriage?: boolean;
  onSelectDoctor: (doctor: Doctor) => void;
  onSwitchToHospitals: () => void;
  onOpenTranslator: () => void;
}

export function DoctorsView({
  language,
  initialQuery = '',
  initialSpecialty = 'All',
  initialOpenTriage = false,
  onSelectDoctor,
  onSwitchToHospitals,
  onOpenTranslator,
}: DoctorsViewProps) {
  const [query, setQuery] = useState(initialQuery);
  const [city, setCity] = useState('All Cities');
  const [specialty, setSpecialty] = useState(initialSpecialty);
  const [modeFilter, setModeFilter] = useState<'all' | ConsultationMode>('all');
  const [showTriage, setShowTriage] = useState(initialOpenTriage);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return DOCTORS.filter((doc) => {
      if (city !== 'All Cities' && doc.city !== city) return false;
      if (specialty !== 'All' && doc.specialty !== specialty) return false;
      if (modeFilter !== 'all' && !doc.modes.includes(modeFilter)) return false;
      if (!q) return true;
      return (
        doc.name.toLowerCase().includes(q) ||
        doc.nameBn.toLowerCase().includes(q) ||
        doc.specialty.toLowerCase().includes(q) ||
        doc.specialtyBn.toLowerCase().includes(q) ||
        doc.hospital.toLowerCase().includes(q) ||
        doc.hospitalBn.toLowerCase().includes(q) ||
        doc.city.toLowerCase().includes(q)
      );
    });
  }, [query, city, specialty, modeFilter]);

  const rangpurCount = useMemo(
    () => DOCTORS.filter((d) => d.city === 'Rangpur').length,
    []
  );

  return (
    <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8 py-10 pb-20">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div className="max-w-2xl">
          <h1 className="font-display text-3xl font-bold tracking-tight text-[#0E1F1B]">
            {language === 'bn' ? 'বিশেষজ্ঞ ডাক্তার খুঁজুন' : 'Find Verified Doctors'}
          </h1>
          <p className="mt-2 text-sm sm:text-base text-[#4A615B]">
            {language === 'bn'
              ? `রংপুরের ${rangpurCount} জনসহ সারাদেশের সব বিভাগের ডাক্তার খুঁজুন ও তাৎক্ষণিক সিরিয়াল নিন।`
              : `Browse ${DOCTORS.length} specialists including ${rangpurCount} Rangpur doctors across every major department.`}
          </p>
        </div>

        <div
          role="tablist"
          aria-label="Directory view switch"
          className="inline-flex items-center rounded-lg bg-[#E9EFEC] p-1 shrink-0 self-start sm:self-auto"
        >
          <button
            type="button"
            role="tab"
            aria-selected={true}
            className="min-h-[36px] rounded-md bg-white px-3.5 text-xs font-semibold text-[#0E1F1B] shadow-xs whitespace-nowrap shrink-0"
          >
            {language === 'bn' ? 'ডাক্তার' : 'Doctors'}
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={false}
            onClick={onSwitchToHospitals}
            className="min-h-[36px] rounded-md px-3.5 text-xs font-medium text-[#4A615B] hover:text-[#0E1F1B] whitespace-nowrap shrink-0"
          >
            {language === 'bn' ? 'হাসপাতাল ও ক্লিনিক' : 'Clinics & Hospitals'}
          </button>
        </div>
      </div>

      {/* Quick care tools */}
      <div className="mt-6 flex flex-wrap items-center gap-2.5">
        <button
          type="button"
          onClick={() => setShowTriage((prev) => !prev)}
          className={`inline-flex min-h-[38px] items-center gap-2 rounded-lg border px-3.5 text-xs font-semibold transition-colors whitespace-nowrap ${
            showTriage
              ? 'border-[#0B6E5B] bg-[#0B6E5B] text-white'
              : 'border-[#DDE5E2] bg-white text-[#0E1F1B] hover:border-[#0B6E5B]/50 hover:text-[#0B6E5B]'
          }`}
        >
          <Stethoscope className="h-3.5 w-3.5" aria-hidden="true" />
          {language === 'bn' ? 'লক্ষণ অনুযায়ী বিভাগ খুঁজুন' : 'Symptom Triage Router'}
        </button>

        <button
          type="button"
          onClick={onOpenTranslator}
          className="inline-flex min-h-[38px] items-center gap-2 rounded-lg border border-[#DDE5E2] bg-white px-3.5 text-xs font-semibold text-[#0E1F1B] hover:border-[#0B6E5B]/50 hover:text-[#0B6E5B] transition-colors whitespace-nowrap"
        >
          <Languages className="h-3.5 w-3.5 text-[#0B6E5B]" aria-hidden="true" />
          {language === 'bn' ? 'লাইভ ভয়েস অনুবাদক' : 'Live Voice Interpreter'}
        </button>
      </div>

      {showTriage && (
        <div className="mt-4">
          <SymptomTriagePanel
            language={language}
            onClose={() => setShowTriage(false)}
            onSelectSpecialty={(spec) => {
              if (DOCTOR_SPECIALTIES.includes(spec)) {
                setSpecialty(spec);
              } else {
                setQuery(spec);
              }
              setCity('All Cities');
              setShowTriage(false);
            }}
          />
        </div>
      )}

      {/* Controls */}
      <div className="mt-8 space-y-4">
        <div className="flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <Search
              className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-[#6B8079]"
              aria-hidden="true"
            />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={
                language === 'bn'
                  ? 'ডাক্তার, বিভাগ, হাসপাতাল বা শহর লিখুন (যেমন রংপুর)...'
                  : 'Search doctor name, specialty, hospital, or city (e.g. Rangpur)...'
              }
              className="w-full min-h-[44px] rounded-lg border border-[#CED9D5] bg-white pl-10 pr-4 text-sm text-[#0E1F1B] placeholder:text-[#8A9D97] focus:border-[#0B6E5B]"
            />
          </div>

          <div
            role="group"
            aria-label="Consultation mode filter"
            className="inline-flex items-center rounded-lg bg-[#E9EFEC] p-1 shrink-0"
          >
            {(
              [
                { id: 'all', label: 'All Modes' },
                { id: 'video', label: 'Video' },
                { id: 'chamber', label: 'Chamber' },
              ] as const
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setModeFilter(opt.id)}
                className={`min-h-[36px] rounded-md px-3 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                  modeFilter === opt.id
                    ? 'bg-white text-[#0E1F1B] shadow-xs'
                    : 'text-[#4A615B] hover:text-[#0E1F1B]'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        {/* City filter */}
        <div
          role="group"
          aria-label="City filter"
          className="flex items-center gap-1.5 overflow-x-auto pb-1"
        >
          {DOCTOR_CITIES.map((c) => {
            const count =
              c === 'All Cities'
                ? DOCTORS.length
                : DOCTORS.filter((d) => d.city === c).length;
            return (
              <button
                key={c}
                type="button"
                onClick={() => setCity(c)}
                className={`min-h-[36px] shrink-0 rounded-lg px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap tabular-nums ${
                  city === c
                    ? 'bg-[#0E1F1B] text-white'
                    : 'bg-white border border-[#DDE5E2] text-[#4A615B] hover:text-[#0E1F1B]'
                }`}
              >
                {c} ({count})
              </button>
            );
          })}
        </div>

        {/* Specialty filter */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
          {DOCTOR_SPECIALTIES.map((spec) => (
            <button
              key={spec}
              type="button"
              onClick={() => setSpecialty(spec)}
              className={`min-h-[36px] shrink-0 rounded-lg px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                specialty === spec
                  ? 'bg-[#0B6E5B] text-white'
                  : 'bg-white border border-[#DDE5E2] text-[#4A615B] hover:text-[#0E1F1B]'
              }`}
            >
              {spec}
            </button>
          ))}
        </div>
      </div>

      {/* Results count */}
      <p className="mt-6 text-xs font-medium text-[#5C716B] tabular-nums">
        Showing {filtered.length} of {DOCTORS.length} specialists
        {city !== 'All Cities' ? ` in ${city}` : ''}
      </p>

      {filtered.length === 0 ? (
        <div className="mt-6 rounded-xl border border-[#DDE5E2] bg-white p-10 text-center">
          <p className="font-display text-base font-semibold text-[#0E1F1B]">
            No doctors match these filters
          </p>
          <p className="mt-1 text-sm text-[#5C716B]">
            Try clearing your search term or switching back to all cities and specialties.
          </p>
          <button
            type="button"
            onClick={() => {
              setQuery('');
              setCity('All Cities');
              setSpecialty('All');
              setModeFilter('all');
            }}
            className="mt-4 min-h-[40px] rounded-lg border border-[#DDE5E2] px-4 py-2 text-xs font-semibold text-[#0B6E5B] hover:bg-[#E6F4F0]"
          >
            Reset Filters
          </button>
        </div>
      ) : (
        <div className="mt-4 grid grid-cols-1 md:grid-cols-2 gap-5">
          {filtered.map((doc) => (
            <article
              key={doc.id}
              className="flex flex-col justify-between rounded-xl border border-[#DDE5E2] bg-white p-5 sm:p-6 transition-colors hover:border-[#0B6E5B]/45"
            >
              <div>
                <div className="flex items-start gap-4">
                  <div className="h-16 w-16 shrink-0 overflow-hidden rounded-lg border border-[#DDE5E2] bg-[#E6F4F0]">
                    {doc.avatar ? (
                      <img
                        src={doc.avatar}
                        alt={doc.name}
                        referrerPolicy="no-referrer"
                        className="h-full w-full object-cover object-top"
                      />
                    ) : (
                      <div className="flex h-full w-full items-center justify-center font-display text-lg font-bold text-[#0B6E5B]">
                        {doc.initials}
                      </div>
                    )}
                  </div>

                  <div className="min-w-0 flex-1">
                    <h2 className="font-display text-lg font-bold text-[#0E1F1B] truncate">
                      {language === 'bn' ? doc.nameBn : doc.name}
                    </h2>
                    <p className="text-sm font-medium text-[#0B6E5B]">
                      {language === 'bn' ? doc.specialtyBn : doc.specialty}
                    </p>
                    <p className="mt-0.5 text-xs text-[#5C716B]">{doc.credentials}</p>
                  </div>
                </div>

                <p className="mt-4 text-sm leading-relaxed text-[#4A615B]">
                  {doc.bio}
                </p>

                <div className="mt-4 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-[#5C716B] tabular-nums">
                  <span>{language === 'bn' ? doc.hospitalBn : doc.hospital}</span>
                  <span aria-hidden="true">·</span>
                  <span>{doc.city}</span>
                  <span aria-hidden="true">·</span>
                  <span>{doc.experienceYears} yrs exp</span>
                  <span aria-hidden="true">·</span>
                  <span>BMDC {doc.bmdcReg}</span>
                </div>
                <div className="mt-1.5 flex flex-wrap items-center gap-x-2 text-xs text-[#5C716B] tabular-nums">
                  <span>Rating {doc.rating.toFixed(1)} ({doc.reviewCount})</span>
                  <span aria-hidden="true">·</span>
                  <span>
                    {doc.modes.includes('video') && doc.modes.includes('chamber')
                      ? 'Video & Chamber'
                      : doc.modes.includes('video')
                      ? 'Video only'
                      : 'Chamber only'}
                  </span>
                </div>
              </div>

              <div className="mt-5 flex items-center justify-between border-t border-[#EEF2F0] pt-4">
                <div>
                  <p className="text-xs text-[#5C716B]">Next: {doc.nextSlot}</p>
                  <p className="font-display text-lg font-bold text-[#0E1F1B] tabular-nums">
                    {formatBDT(doc.fee)}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => onSelectDoctor(doc)}
                  className="min-h-[42px] rounded-lg bg-[#0B6E5B] px-5 py-2 text-sm font-semibold text-white whitespace-nowrap shrink-0 transition-colors hover:bg-[#085748]"
                >
                  {language === 'bn' ? 'সিরিয়াল নিন' : 'Book Appointment'}
                </button>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
