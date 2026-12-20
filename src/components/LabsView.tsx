import { Check, CheckCircle2, Search, X } from 'lucide-react';
import { useMemo, useState } from 'react';
import { DEFAULT_PAYMENT_LABELS, LAB_CATEGORIES, LAB_TESTS } from '../data/catalog';
import type { HealthProfile, LabBooking, Language, PaymentMethod } from '../types';
import {
  formatBDT,
  generateReference,
  getNextSevenDays,
  isValidBDPhone,
} from '../utils/storage';

interface LabsViewProps {
  language: Language;
  profile: HealthProfile;
  onBookLab: (booking: LabBooking) => void;
  onViewBookings: () => void;
}

const WINDOWS = ['7:00 AM – 9:00 AM', '9:00 AM – 11:00 AM', '11:00 AM – 1:00 PM', '3:00 PM – 5:00 PM'];

export function LabsView({
  language,
  profile,
  onBookLab,
  onViewBookings,
}: LabsViewProps) {
  const days = getNextSevenDays();
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState('All');
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [modalOpen, setModalOpen] = useState(false);

  const [date, setDate] = useState(days[1].value);
  const [windowSlot, setWindowSlot] = useState(WINDOWS[0]);
  const [patientName, setPatientName] = useState(profile.fullName || '');
  const [phone, setPhone] = useState(profile.phone || '');
  const [address, setAddress] = useState('');
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('cash');
  const [error, setError] = useState('');
  const [confirmed, setConfirmed] = useState<LabBooking | null>(null);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return LAB_TESTS.filter((t) => {
      if (category !== 'All' && t.category !== category) return false;
      if (!q) return true;
      return (
        t.name.toLowerCase().includes(q) ||
        t.nameBn.toLowerCase().includes(q) ||
        t.includes.toLowerCase().includes(q) ||
        t.category.toLowerCase().includes(q)
      );
    });
  }, [query, category]);

  const selectedTests = LAB_TESTS.filter((t) => selectedIds.includes(t.id));
  const subtotal = selectedTests.reduce((acc, t) => acc + t.fee, 0);
  const collectionFee = subtotal === 0 ? 0 : subtotal >= 2000 ? 0 : 100;
  const total = subtotal + collectionFee;
  const requiresFasting = selectedTests.some((t) => t.fastingRequired);

  const toggleTest = (id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const openBooking = () => {
    setConfirmed(null);
    setError('');
    if (!patientName && profile.fullName) setPatientName(profile.fullName);
    if (!phone && profile.phone) setPhone(profile.phone);
    setModalOpen(true);
  };

  const handleConfirm = (e: React.FormEvent) => {
    e.preventDefault();
    if (!patientName.trim()) {
      setError('Please enter the patient name.');
      return;
    }
    if (!isValidBDPhone(phone)) {
      setError('Enter a valid Bangladeshi phone number (e.g. 01712345678).');
      return;
    }
    if (address.trim().length < 8) {
      setError('Please enter your complete home collection address.');
      return;
    }
    setError('');

    const dayLabel = days.find((d) => d.value === date)?.label || date;
    const booking: LabBooking = {
      id: crypto.randomUUID(),
      reference: generateReference('LAB'),
      tests: selectedTests.map((t) => ({ testId: t.id, name: t.name, fee: t.fee })),
      collectionFee,
      total,
      date: dayLabel,
      window: windowSlot,
      patientName: patientName.trim(),
      phone: phone.trim(),
      address: address.trim(),
      paymentMethod,
      status: 'Scheduled',
      createdAt: new Date().toISOString(),
    };

    onBookLab(booking);
    setSelectedIds([]);
    setConfirmed(booking);
  };

  return (
    <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8 py-10 pb-28">
      <div className="max-w-2xl">
        <h1 className="font-display text-3xl font-bold tracking-tight text-[#0E1F1B]">
          {language === 'bn' ? 'বাসা থেকে ল্যাব টেস্ট' : 'Home Lab Sample Collection'}
        </h1>
        <p className="mt-2 text-sm sm:text-base text-[#4A615B]">
          {language === 'bn'
            ? 'এক বা একাধিক টেস্ট নির্বাচন করুন। প্রশিক্ষিত টেকনিশিয়ান আপনার বাসায় এসে স্যাম্পল সংগ্রহ করবেন।'
            : 'Select one or more diagnostic tests. Certified phlebotomists visit at your chosen morning slot and digital reports arrive in 6–24 hours.'}
        </p>
      </div>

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
            placeholder="Search CBC, HbA1c, Dengue, Lipid Profile..."
            className="w-full min-h-[44px] rounded-lg border border-[#CED9D5] bg-white pl-10 pr-4 text-sm text-[#0E1F1B] placeholder:text-[#8A9D97] focus:border-[#0B6E5B]"
          />
        </div>

        <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
          {LAB_CATEGORIES.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setCategory(cat)}
              className={`min-h-[36px] shrink-0 rounded-lg px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                category === cat
                  ? 'bg-[#0B6E5B] text-white'
                  : 'bg-white border border-[#DDE5E2] text-[#4A615B] hover:text-[#0E1F1B]'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
      </div>

      <div className="mt-6 divide-y divide-[#DDE5E2] rounded-xl border border-[#DDE5E2] bg-white overflow-hidden">
        {filtered.map((test) => {
          const isSelected = selectedIds.includes(test.id);
          return (
            <div
              key={test.id}
              onClick={() => toggleTest(test.id)}
              role="checkbox"
              aria-checked={isSelected}
              tabIndex={0}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  toggleTest(test.id);
                }
              }}
              className={`flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-5 cursor-pointer transition-colors ${
                isSelected ? 'bg-[#F0F8F5]' : 'hover:bg-[#F9FBFA]'
              }`}
            >
              <div className="flex items-start gap-3.5 min-w-0">
                <div
                  aria-hidden="true"
                  className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded border transition-colors ${
                    isSelected
                      ? 'border-[#0B6E5B] bg-[#0B6E5B] text-white'
                      : 'border-[#B9C9C3] bg-white'
                  }`}
                >
                  {isSelected && <Check className="h-3.5 w-3.5" />}
                </div>
                <div className="min-w-0">
                  <h2 className="font-display text-base font-bold text-[#0E1F1B]">
                    {language === 'bn' ? test.nameBn : test.name}
                  </h2>
                  <p className="mt-0.5 text-xs text-[#4A615B]">{test.includes}</p>
                  <div className="mt-2 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-[#5C716B] tabular-nums">
                    <span>{test.category}</span>
                    <span aria-hidden="true">·</span>
                    <span>{test.sampleType}</span>
                    <span aria-hidden="true">·</span>
                    <span>{test.fastingRequired ? '10–12 hr fasting' : 'No fasting'}</span>
                    <span aria-hidden="true">·</span>
                    <span>Report in {test.turnaroundHours}h</span>
                  </div>
                </div>
              </div>

              <div className="flex items-center justify-between sm:justify-end gap-4 shrink-0 pl-8 sm:pl-0">
                <p className="font-display text-lg font-bold text-[#0E1F1B] tabular-nums">
                  {formatBDT(test.fee)}
                </p>
                <span className="text-xs font-semibold text-[#0B6E5B]">
                  {isSelected ? 'Selected' : 'Select'}
                </span>
              </div>
            </div>
          );
        })}
      </div>

      {/* Inline / sticky selection summary when tests chosen */}
      {selectedTests.length > 0 && (
        <div className="fixed bottom-4 inset-x-4 z-30 mx-auto max-w-4xl rounded-xl border border-[#0B6E5B]/25 bg-white p-4 shadow-lg">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="text-sm">
              <p className="font-semibold text-[#0E1F1B] tabular-nums">
                {selectedTests.length} {selectedTests.length === 1 ? 'test' : 'tests'} selected ·{' '}
                {formatBDT(total)}
              </p>
              <p className="text-xs text-[#5C716B] tabular-nums">
                Home pickup: {collectionFee === 0 ? 'Free' : formatBDT(collectionFee)}
                {requiresFasting ? ' · Fasting required before collection' : ''}
              </p>
            </div>
            <button
              type="button"
              onClick={openBooking}
              className="min-h-[42px] rounded-lg bg-[#0B6E5B] px-5 py-2 text-sm font-semibold text-white whitespace-nowrap shrink-0 hover:bg-[#085748]"
            >
              Schedule Pickup
            </button>
          </div>
        </div>
      )}

      {/* Booking Modal */}
      {modalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4 backdrop-blur-[1px]"
          role="dialog"
          aria-modal="true"
          aria-label="Schedule home lab sample collection"
        >
          <div className="w-full max-w-lg max-h-[90vh] overflow-y-auto rounded-xl border border-[#DDE5E2] bg-white shadow-xl">
            <div className="flex items-center justify-between border-b border-[#EEF2F0] px-6 py-4">
              <div>
                <h2 className="font-display text-lg font-bold text-[#0E1F1B]">
                  {confirmed ? 'Lab Pickup Scheduled' : 'Schedule Home Collection'}
                </h2>
                <p className="text-xs text-[#5C716B]">
                  {confirmed ? `Reference ${confirmed.reference}` : `${selectedTests.length} tests selected`}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                aria-label="Close lab booking dialog"
                className="flex h-9 w-9 items-center justify-center rounded-lg border border-[#DDE5E2] text-[#4A615B] hover:bg-[#F6F8F7]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {confirmed ? (
              <div className="p-6 space-y-5">
                <div className="flex items-start gap-3 rounded-lg bg-[#E6F4F0] p-4">
                  <CheckCircle2 className="h-5 w-5 shrink-0 text-[#0B6E5B] mt-0.5" />
                  <div className="text-sm">
                    <p className="font-semibold text-[#0E1F1B]">Technician assigned for {confirmed.date}</p>
                    <p className="mt-1 text-[#355049] tabular-nums">Window: {confirmed.window}</p>
                  </div>
                </div>
                <dl className="divide-y divide-[#EEF2F0] text-sm">
                  <div className="flex justify-between py-2.5">
                    <dt className="text-[#5C716B]">Reference</dt>
                    <dd className="font-semibold tabular-nums">{confirmed.reference}</dd>
                  </div>
                  <div className="flex justify-between py-2.5">
                    <dt className="text-[#5C716B]">Total Payable</dt>
                    <dd className="font-bold tabular-nums">{formatBDT(confirmed.total)}</dd>
                  </div>
                </dl>
                <div className="flex justify-end gap-3">
                  <button
                    type="button"
                    onClick={() => setModalOpen(false)}
                    className="min-h-[42px] rounded-lg border border-[#DDE5E2] px-4 text-sm font-semibold text-[#0E1F1B]"
                  >
                    Done
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setModalOpen(false);
                      onViewBookings();
                    }}
                    className="min-h-[42px] rounded-lg bg-[#0B6E5B] px-5 text-sm font-semibold text-white"
                  >
                    View in My Health
                  </button>
                </div>
              </div>
            ) : (
              <form onSubmit={handleConfirm} className="p-6 space-y-4">
                <div>
                  <label className="block text-xs font-semibold text-[#4A615B] mb-2">
                    Collection Date
                  </label>
                  <div className="flex gap-2 overflow-x-auto pb-1">
                    {days.map((d) => (
                      <button
                        key={d.value}
                        type="button"
                        onClick={() => setDate(d.value)}
                        className={`min-h-[38px] shrink-0 rounded-lg border px-3 text-xs font-medium tabular-nums ${
                          date === d.value
                            ? 'border-[#0B6E5B] bg-[#E6F4F0] text-[#0B6E5B]'
                            : 'border-[#DDE5E2] text-[#4A615B]'
                        }`}
                      >
                        {d.short}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#4A615B] mb-2">
                    Time Window
                  </label>
                  <div className="grid grid-cols-2 gap-2">
                    {WINDOWS.map((w) => (
                      <button
                        key={w}
                        type="button"
                        onClick={() => setWindowSlot(w)}
                        className={`min-h-[38px] rounded-lg border px-2 text-xs font-medium tabular-nums ${
                          windowSlot === w
                            ? 'border-[#0B6E5B] bg-[#0B6E5B] text-white'
                            : 'border-[#DDE5E2] text-[#0E1F1B]'
                        }`}
                      >
                        {w}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-[#4A615B] mb-1">
                      Patient Name
                    </label>
                    <input
                      type="text"
                      value={patientName}
                      onChange={(e) => setPatientName(e.target.value)}
                      className="w-full min-h-[40px] rounded-lg border border-[#CED9D5] px-3 text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[#4A615B] mb-1">
                      Mobile Number
                    </label>
                    <input
                      type="tel"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder="01712345678"
                      className="w-full min-h-[40px] rounded-lg border border-[#CED9D5] px-3 text-sm tabular-nums"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#4A615B] mb-1">
                    Pickup Address
                  </label>
                  <textarea
                    rows={2}
                    value={address}
                    onChange={(e) => setAddress(e.target.value)}
                    placeholder="Apartment, House, Road, Area"
                    className="w-full rounded-lg border border-[#CED9D5] px-3 py-2 text-sm"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#4A615B] mb-1.5">
                    Payment Method
                  </label>
                  <div className="grid grid-cols-2 gap-2">
                    {(['cash', 'nagad', 'bkash', 'card'] as PaymentMethod[]).map((m) => (
                      <button
                        key={m}
                        type="button"
                        onClick={() => setPaymentMethod(m)}
                        className={`min-h-[38px] rounded-lg border px-2.5 text-left text-xs font-medium ${
                          paymentMethod === m
                            ? 'border-[#0B6E5B] bg-[#E6F4F0] text-[#0B6E5B]'
                            : 'border-[#DDE5E2] text-[#4A615B]'
                        }`}
                      >
                        {DEFAULT_PAYMENT_LABELS[m]}
                      </button>
                    ))}
                  </div>
                </div>

                {error && <p className="text-xs font-medium text-[#B91C1C]">{error}</p>}

                <div className="flex items-center justify-between border-t border-[#EEF2F0] pt-4">
                  <div>
                    <p className="text-xs text-[#5C716B]">Total (incl. pickup)</p>
                    <p className="font-display text-lg font-bold tabular-nums">{formatBDT(total)}</p>
                  </div>
                  <button
                    type="submit"
                    className="min-h-[42px] rounded-lg bg-[#0B6E5B] px-5 text-sm font-semibold text-white hover:bg-[#085748]"
                  >
                    Confirm Pickup
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
