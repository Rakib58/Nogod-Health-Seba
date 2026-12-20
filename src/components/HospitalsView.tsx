import { ArrowRight, Check, Copy, LayoutGrid, List, MapPin, Phone, Search } from 'lucide-react';
import { useMemo, useState } from 'react';
import {
  FACILITY_TYPES,
  HOSPITALS_AND_CLINICS,
  HOSPITAL_CITIES,
} from '../data/catalog';
import type { FacilityType, HospitalFacility, Language } from '../types';
import { FacilityMapPanel } from './FacilityMapPanel';

interface HospitalsViewProps {
  language: Language;
  onSwitchToDoctors: (searchQuery?: string) => void;
  onRequestAmbulance: (hospitalName: string) => void;
}

export function HospitalsView({
  language,
  onSwitchToDoctors,
  onRequestAmbulance,
}: HospitalsViewProps) {
  const [query, setQuery] = useState('');
  const [city, setCity] = useState('All Cities');
  const [typeFilter, setTypeFilter] = useState<'All Types' | FacilityType>('All Types');
  const [viewMode, setViewMode] = useState<'list' | 'cards' | 'map'>('list');
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return HOSPITALS_AND_CLINICS.filter((item) => {
      if (city !== 'All Cities' && item.city !== city) return false;
      if (typeFilter !== 'All Types' && item.type !== typeFilter) return false;
      if (!q) return true;
      return (
        item.name.toLowerCase().includes(q) ||
        item.nameBn.toLowerCase().includes(q) ||
        item.address.toLowerCase().includes(q) ||
        item.addressBn.toLowerCase().includes(q) ||
        item.city.toLowerCase().includes(q) ||
        item.type.toLowerCase().includes(q) ||
        item.departments.toLowerCase().includes(q) ||
        item.phone.toLowerCase().includes(q)
      );
    });
  }, [query, city, typeFilter]);

  const rangpurCount = useMemo(
    () => HOSPITALS_AND_CLINICS.filter((f) => f.city === 'Rangpur').length,
    []
  );

  const handleCopyPhone = async (facility: HospitalFacility) => {
    try {
      await navigator.clipboard.writeText(facility.phone);
      setCopiedId(facility.id);
      setTimeout(() => setCopiedId((prev) => (prev === facility.id ? null : prev)), 2000);
    } catch {
      setCopiedId(null);
    }
  };

  return (
    <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8 py-10 pb-20">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div className="max-w-2xl">
          <h1 className="font-display text-3xl font-bold tracking-tight text-[#0E1F1B]">
            {language === 'bn' ? 'হাসপাতাল ও ক্লিনিকের তালিকা' : 'Hospital & Clinic List'}
          </h1>
          <p className="mt-2 text-sm sm:text-base text-[#4A615B]">
            {language === 'bn'
              ? `রংপুরের ${rangpurCount}টিসহ ৮টি বিভাগের ${HOSPITALS_AND_CLINICS.length}টি হাসপাতাল, মেডিকেল কলেজ, ক্লিনিক ও ডায়াগনস্টিক সেন্টার।`
              : `Complete list of ${HOSPITALS_AND_CLINICS.length} hospitals, medical colleges, clinics, and diagnostic centres across all 8 divisions — including ${rangpurCount} in Rangpur.`}
          </p>
        </div>

        <div
          role="group"
          aria-label="Layout toggle"
          className="inline-flex items-center rounded-lg bg-[#E9EFEC] p-1 shrink-0 self-start sm:self-auto"
        >
          <button
            type="button"
            onClick={() => setViewMode('list')}
            className={`inline-flex min-h-[36px] items-center gap-1.5 rounded-md px-3 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
              viewMode === 'list'
                ? 'bg-white text-[#0E1F1B] shadow-xs'
                : 'text-[#4A615B] hover:text-[#0E1F1B]'
            }`}
          >
            <List className="h-3.5 w-3.5" aria-hidden="true" />
            List
          </button>
          <button
            type="button"
            onClick={() => setViewMode('cards')}
            className={`inline-flex min-h-[36px] items-center gap-1.5 rounded-md px-3 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
              viewMode === 'cards'
                ? 'bg-white text-[#0E1F1B] shadow-xs'
                : 'text-[#4A615B] hover:text-[#0E1F1B]'
            }`}
          >
            <LayoutGrid className="h-3.5 w-3.5" aria-hidden="true" />
            Cards
          </button>
          <button
            type="button"
            onClick={() => setViewMode('map')}
            className={`inline-flex min-h-[36px] items-center gap-1.5 rounded-md px-3 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
              viewMode === 'map'
                ? 'bg-white text-[#0B6E5B] shadow-xs'
                : 'text-[#4A615B] hover:text-[#0E1F1B]'
            }`}
          >
            <MapPin className="h-3.5 w-3.5" aria-hidden="true" />
            Map
          </button>
        </div>
      </div>

      {/* Filters */}
      <div className="mt-8 space-y-4">
        <div className="relative max-w-xl">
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
                ? 'হাসপাতাল, ক্লিনিক, শহর বা বিভাগের নাম লিখুন...'
                : 'Search hospital name, city (e.g. Rangpur, Dhaka), address, or department...'
            }
            className="w-full min-h-[44px] rounded-lg border border-[#CED9D5] bg-white pl-10 pr-4 text-sm text-[#0E1F1B] placeholder:text-[#8A9D97] focus:border-[#0B6E5B]"
          />
        </div>

        {/* City filter */}
        <div
          role="group"
          aria-label="City filter"
          className="flex items-center gap-1.5 overflow-x-auto pb-1"
        >
          {HOSPITAL_CITIES.map((c) => {
            const count =
              c === 'All Cities'
                ? HOSPITALS_AND_CLINICS.length
                : HOSPITALS_AND_CLINICS.filter((f) => f.city === c).length;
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

        {/* Facility Type filter */}
        <div
          role="group"
          aria-label="Facility type filter"
          className="flex items-center gap-1.5 overflow-x-auto pb-1"
        >
          {FACILITY_TYPES.map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => setTypeFilter(t)}
              className={`min-h-[36px] shrink-0 rounded-lg px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                typeFilter === t
                  ? 'bg-[#0B6E5B] text-white'
                  : 'bg-white border border-[#DDE5E2] text-[#4A615B] hover:text-[#0E1F1B]'
              }`}
            >
              {t}
            </button>
          ))}
        </div>
      </div>

      {viewMode !== 'map' && (
        <p className="mt-6 text-xs font-medium text-[#5C716B] tabular-nums">
          Showing {filtered.length} of {HOSPITALS_AND_CLINICS.length} hospitals & clinics
          {city !== 'All Cities' ? ` in ${city}` : ''}
        </p>
      )}

      {viewMode === 'map' ? (
        <FacilityMapPanel language={language} selectedCity={city} />
      ) : filtered.length === 0 ? (
        <div className="mt-6 rounded-xl border border-[#DDE5E2] bg-white p-10 text-center">
          <p className="font-display text-base font-semibold text-[#0E1F1B]">
            No hospitals match these filters
          </p>
          <p className="mt-1 text-sm text-[#5C716B]">
            Try clearing your search or selecting all cities and types.
          </p>
          <button
            type="button"
            onClick={() => {
              setQuery('');
              setCity('All Cities');
              setTypeFilter('All Types');
            }}
            className="mt-4 min-h-[40px] rounded-lg border border-[#DDE5E2] px-4 py-2 text-xs font-semibold text-[#0B6E5B] hover:bg-[#E6F4F0]"
          >
            Reset Filters
          </button>
        </div>
      ) : viewMode === 'list' ? (
        <div className="mt-4 overflow-x-auto rounded-xl border border-[#DDE5E2] bg-white">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-[#E3EAE7] bg-[#F8FAF9] text-xs font-semibold text-[#4A615B]">
              <tr>
                <th className="px-5 py-3.5">#</th>
                <th className="px-4 py-3.5">Hospital / Clinic</th>
                <th className="px-4 py-3.5 whitespace-nowrap">City</th>
                <th className="px-4 py-3.5 whitespace-nowrap">Services</th>
                <th className="px-4 py-3.5 whitespace-nowrap">Hotline</th>
                <th className="px-5 py-3.5 text-right whitespace-nowrap">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#EEF2F0]">
              {filtered.map((item, idx) => (
                <tr key={item.id} className="hover:bg-[#F9FBFA] transition-colors">
                  <td className="px-5 py-4 text-xs text-[#6B8079] tabular-nums align-top">
                    {idx + 1}
                  </td>
                  <td className="px-4 py-4 align-top min-w-[260px]">
                    <p className="font-display font-bold text-[#0E1F1B]">
                      {language === 'bn' ? item.nameBn : item.name}
                    </p>
                    <p className="mt-0.5 text-xs text-[#4A615B]">
                      {language === 'bn' ? item.addressBn : item.address}
                    </p>
                    <p className="mt-1 text-xs text-[#6B8079]">
                      {item.type}
                      {item.beds ? ` · ${item.beds}` : ''}
                      {` · ${item.hours}`}
                    </p>
                  </td>
                  <td className="px-4 py-4 text-xs font-medium text-[#0E1F1B] whitespace-nowrap align-top">
                    {item.city}
                  </td>
                  <td className="px-4 py-4 text-xs text-[#4A615B] whitespace-nowrap align-top">
                    {[
                      item.emergency24h ? '24/7 ER' : null,
                      item.hasICU ? 'ICU' : null,
                      item.hasAmbulance ? 'Ambulance' : null,
                    ]
                      .filter(Boolean)
                      .join(' · ') || 'Outpatient / Lab'}
                  </td>
                  <td className="px-4 py-4 align-top whitespace-nowrap">
                    <button
                      type="button"
                      onClick={() => handleCopyPhone(item)}
                      className="inline-flex min-h-[34px] items-center gap-1.5 rounded-md border border-[#DDE5E2] bg-white px-2.5 text-xs font-semibold text-[#0E1F1B] tabular-nums hover:bg-[#EEF3F1]"
                    >
                      {copiedId === item.id ? (
                        <Check className="h-3 w-3 text-[#0B6E5B]" aria-hidden="true" />
                      ) : (
                        <Copy className="h-3 w-3 text-[#5C716B]" aria-hidden="true" />
                      )}
                      {copiedId === item.id ? 'Copied' : item.phone}
                    </button>
                  </td>
                  <td className="px-5 py-4 align-top whitespace-nowrap text-right">
                    <div className="inline-flex items-center gap-3">
                      <button
                        type="button"
                        onClick={() => onRequestAmbulance(item.name)}
                        className="text-xs font-semibold text-[#B91C1C] hover:underline underline-offset-4"
                      >
                        Ambulance
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          onSwitchToDoctors(
                            item.searchKeyword === 'All' ? '' : item.searchKeyword
                          )
                        }
                        className="inline-flex items-center gap-1 rounded-md bg-[#E6F4F0] px-2.5 py-1.5 text-xs font-semibold text-[#0B6E5B] hover:bg-[#0B6E5B] hover:text-white transition-colors"
                      >
                        Doctors
                        <ArrowRight className="h-3 w-3" aria-hidden="true" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="mt-4 grid grid-cols-1 md:grid-cols-2 gap-5">
          {filtered.map((item) => (
            <article
              key={item.id}
              className="flex flex-col justify-between rounded-xl border border-[#DDE5E2] bg-white p-5 sm:p-6 transition-colors hover:border-[#0B6E5B]/45"
            >
              <div>
                <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-[#5C716B]">
                  <span className="font-semibold text-[#0B6E5B]">{item.type}</span>
                  <span aria-hidden="true">·</span>
                  <span>{item.city}</span>
                  {item.emergency24h && (
                    <>
                      <span aria-hidden="true">·</span>
                      <span className="font-medium text-[#B91C1C]">24/7 Emergency</span>
                    </>
                  )}
                  {item.hasICU && (
                    <>
                      <span aria-hidden="true">·</span>
                      <span className="font-medium text-[#0E1F1B]">ICU</span>
                    </>
                  )}
                </div>

                <h2 className="mt-2 font-display text-lg font-bold text-[#0E1F1B]">
                  {language === 'bn' ? item.nameBn : item.name}
                </h2>
                <p className="mt-1 text-sm text-[#4A615B]">
                  {language === 'bn' ? item.addressBn : item.address}
                </p>

                <p className="mt-3 text-xs leading-relaxed text-[#5C716B]">
                  {item.departments}
                </p>

                <div className="mt-3 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-[#5C716B] tabular-nums">
                  <span>{item.hours}</span>
                  {item.beds && (
                    <>
                      <span aria-hidden="true">·</span>
                      <span>{item.beds}</span>
                    </>
                  )}
                  <span aria-hidden="true">·</span>
                  <span>{item.hasAmbulance ? 'Ambulance available' : 'Call hotline for transport'}</span>
                </div>
              </div>

              <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-[#EEF2F0] pt-4">
                <button
                  type="button"
                  onClick={() => handleCopyPhone(item)}
                  className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-[#DDE5E2] bg-[#F8FAF9] px-3 text-xs font-semibold text-[#0E1F1B] tabular-nums hover:bg-[#EEF3F1] whitespace-nowrap shrink-0"
                >
                  {copiedId === item.id ? (
                    <Check className="h-3.5 w-3.5 text-[#0B6E5B]" aria-hidden="true" />
                  ) : (
                    <Copy className="h-3.5 w-3.5 text-[#5C716B]" aria-hidden="true" />
                  )}
                  {copiedId === item.id ? 'Copied' : item.phone}
                </button>

                <div className="flex items-center gap-3 shrink-0">
                  <button
                    type="button"
                    onClick={() => onRequestAmbulance(item.name)}
                    className="inline-flex min-h-[38px] items-center gap-1 text-xs font-semibold text-[#B91C1C] hover:underline underline-offset-4 whitespace-nowrap"
                  >
                    <Phone className="h-3.5 w-3.5" aria-hidden="true" />
                    Ambulance
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      onSwitchToDoctors(
                        item.searchKeyword === 'All' ? '' : item.searchKeyword
                      )
                    }
                    className="inline-flex min-h-[38px] items-center gap-1 rounded-lg bg-[#E6F4F0] px-3.5 text-xs font-semibold text-[#0B6E5B] hover:bg-[#0B6E5B] hover:text-white transition-colors whitespace-nowrap"
                  >
                    Doctors
                    <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
