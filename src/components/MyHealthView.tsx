import { Trash2, Video } from 'lucide-react';
import { useState } from 'react';
import { DEFAULT_PAYMENT_LABELS } from '../data/catalog';
import type {
  AmbulanceRequest,
  Appointment,
  HealthProfile,
  LabBooking,
  Language,
  MedicineOrder,
  NavSection,
  VitalEntry,
} from '../types';
import { formatBDT } from '../utils/storage';
import { VideoConsultModal } from './VideoConsultModal';

export type HealthTab = 'appointments' | 'orders' | 'labs' | 'ambulance' | 'profile';

interface MyHealthViewProps {
  language: Language;
  initialTab: HealthTab;
  appointments: Appointment[];
  orders: MedicineOrder[];
  labBookings: LabBooking[];
  ambulanceRequests: AmbulanceRequest[];
  profile: HealthProfile;
  vitals: VitalEntry[];
  onCancelAppointment: (id: string) => void;
  onCancelOrder: (id: string) => void;
  onCancelLabBooking: (id: string) => void;
  onCancelAmbulance: (id: string) => void;
  onSaveProfile: (next: HealthProfile) => void;
  onAddVital: (entry: VitalEntry) => void;
  onDeleteVital: (id: string) => void;
  onNavigate: (section: NavSection) => void;
}

export function MyHealthView({
  language,
  initialTab,
  appointments,
  orders,
  labBookings,
  ambulanceRequests,
  profile,
  vitals,
  onCancelAppointment,
  onCancelOrder,
  onCancelLabBooking,
  onCancelAmbulance,
  onSaveProfile,
  onAddVital,
  onDeleteVital,
  onNavigate,
}: MyHealthViewProps) {
  const [tab, setTab] = useState<HealthTab>(initialTab);
  const [activeConsult, setActiveConsult] = useState<Appointment | null>(null);
  const [draftProfile, setDraftProfile] = useState<HealthProfile>(profile);
  const [profileSaved, setProfileSaved] = useState(false);

  const [bp, setBp] = useState('');
  const [sugar, setSugar] = useState('');
  const [pulse, setPulse] = useState('');
  const [temp, setTemp] = useState('');
  const [weight, setWeight] = useState('');
  const [notes, setNotes] = useState('');

  const heightM = Number(draftProfile.heightCm) / 100;
  const weightVal = Number(draftProfile.weightKg);
  const bmi =
    heightM > 0.5 && weightVal > 10 ? (weightVal / (heightM * heightM)).toFixed(1) : null;

  const tabs: { id: HealthTab; label: string; count?: number }[] = [
    { id: 'appointments', label: 'Appointments', count: appointments.length },
    { id: 'orders', label: 'Orders', count: orders.length },
    { id: 'labs', label: 'Lab Tests', count: labBookings.length },
    { id: 'ambulance', label: 'Ambulance', count: ambulanceRequests.length },
    { id: 'profile', label: 'Profile & Vitals' },
  ];

  const handleProfileSave = (e: React.FormEvent) => {
    e.preventDefault();
    onSaveProfile(draftProfile);
    setProfileSaved(true);
    setTimeout(() => setProfileSaved(false), 2000);
  };

  const handleAddVitalSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!bp && !sugar && !pulse && !temp && !weight) return;
    onAddVital({
      id: crypto.randomUUID(),
      date: new Date().toLocaleDateString('en-US', {
        month: 'short',
        day: 'numeric',
        year: 'numeric',
      }),
      bloodPressure: bp.trim() || '—',
      bloodSugar: sugar.trim() || '—',
      pulse: pulse.trim() || '—',
      temperature: temp.trim() || '—',
      weightKg: weight.trim() || '—',
      notes: notes.trim(),
    });
    setBp('');
    setSugar('');
    setPulse('');
    setTemp('');
    setWeight('');
    setNotes('');
  };

  return (
    <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8 py-10 pb-20">
      <div className="max-w-2xl">
        <h1 className="font-display text-3xl font-bold tracking-tight text-[#0E1F1B]">
          {language === 'bn' ? 'আমার স্বাস্থ্য ও রেকর্ড' : 'My Health Records'}
        </h1>
        <p className="mt-2 text-sm text-[#4A615B]">
          All appointments, pharmacy orders, lab bookings, ambulance dispatches, and personal vitals saved on this browser.
        </p>
      </div>

      {/* Segmented tabs */}
      <div
        role="tablist"
        aria-label="Health portal sections"
        className="mt-8 flex items-center gap-1 overflow-x-auto rounded-lg bg-[#E9EFEC] p-1 w-full sm:w-fit"
      >
        {tabs.map((t) => {
          const active = tab === t.id;
          return (
            <button
              key={t.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setTab(t.id)}
              className={`min-h-[38px] shrink-0 rounded-md px-3.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap tabular-nums ${
                active
                  ? 'bg-white text-[#0E1F1B] shadow-xs'
                  : 'text-[#4A615B] hover:text-[#0E1F1B]'
              }`}
            >
              {t.label}
              {typeof t.count === 'number' && t.count > 0 ? ` (${t.count})` : ''}
            </button>
          );
        })}
      </div>

      <div className="mt-6">
        {tab === 'appointments' && (
          appointments.length === 0 ? (
            <EmptyPanel
              title="No appointments booked yet"
              description="Reserve a video consultation or chamber visit with a verified BMDC specialist."
              actionLabel="Browse Doctors"
              onAction={() => onNavigate('doctors')}
            />
          ) : (
            <div className="divide-y divide-[#DDE5E2] rounded-xl border border-[#DDE5E2] bg-white overflow-hidden">
              {appointments.map((apt) => {
                const isConfirmed = apt.status === 'Confirmed';
                return (
                  <div
                    key={apt.id}
                    role={isConfirmed ? 'button' : undefined}
                    tabIndex={isConfirmed ? 0 : undefined}
                    onClick={isConfirmed ? () => setActiveConsult(apt) : undefined}
                    onKeyDown={
                      isConfirmed
                        ? (e) => {
                            if (e.key === 'Enter' || e.key === ' ') {
                              e.preventDefault();
                              setActiveConsult(apt);
                            }
                          }
                        : undefined
                    }
                    className={`flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-5 transition-colors ${
                      isConfirmed
                        ? 'cursor-pointer hover:bg-[#F4FAF8]/70'
                        : ''
                    }`}
                  >
                    <div>
                      <div className="flex flex-wrap items-center gap-x-2 text-xs text-[#5C716B] tabular-nums">
                        <span className="font-semibold text-[#0E1F1B]">{apt.reference}</span>
                        <span aria-hidden="true">·</span>
                        <span
                          className={
                            isConfirmed
                              ? 'font-medium text-[#0B6E5B]'
                              : 'text-[#5C716B]'
                          }
                        >
                          {apt.status}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span>{apt.mode === 'video' ? 'Video Consult' : 'Chamber Visit'}</span>
                      </div>
                      <h2 className="mt-1 font-display text-base font-bold text-[#0E1F1B]">
                        {apt.doctorName}
                      </h2>
                      <p className="text-xs text-[#4A615B] tabular-nums">
                        {apt.specialty} · {apt.date} at {apt.timeSlot} · Patient: {apt.patientName} ({apt.patientAge})
                      </p>
                      {apt.symptoms && (
                        <p className="mt-1 text-xs text-[#5C716B]">Note: {apt.symptoms}</p>
                      )}
                    </div>
                    <div className="flex flex-wrap items-center gap-3 shrink-0">
                      <div className="text-left sm:text-right tabular-nums mr-1">
                        <p className="text-sm font-bold text-[#0E1F1B]">{formatBDT(apt.fee)}</p>
                        <p className="text-xs text-[#5C716B]">
                          {DEFAULT_PAYMENT_LABELS[apt.paymentMethod]}
                        </p>
                      </div>
                      {isConfirmed && (
                        <>
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              setActiveConsult(apt);
                            }}
                            className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg bg-[#0B6E5B] px-3 text-xs font-semibold text-white hover:bg-[#085748] whitespace-nowrap"
                          >
                            <Video className="h-3.5 w-3.5" aria-hidden="true" />
                            {language === 'bn' ? 'কল শুরু করুন' : 'Join Call'}
                          </button>
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              onCancelAppointment(apt.id);
                            }}
                            className="min-h-[36px] rounded-lg border border-[#DDE5E2] bg-white px-3 text-xs font-medium text-[#4A615B] hover:text-[#B91C1C]"
                          >
                            Cancel
                          </button>
                        </>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )
        )}

        {tab === 'orders' && (
          orders.length === 0 ? (
            <EmptyPanel
              title="No medicine orders placed yet"
              description="Order genuine pharmacy packs and home health monitors with cash-on-delivery."
              actionLabel="Browse Pharmacy"
              onAction={() => onNavigate('medicines')}
            />
          ) : (
            <div className="divide-y divide-[#DDE5E2] rounded-xl border border-[#DDE5E2] bg-white overflow-hidden">
              {orders.map((ord) => (
                <div key={ord.id} className="p-5 flex flex-col sm:flex-row sm:items-start justify-between gap-4">
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-x-2 text-xs text-[#5C716B] tabular-nums">
                      <span className="font-semibold text-[#0E1F1B]">{ord.reference}</span>
                      <span aria-hidden="true">·</span>
                      <span className={ord.status === 'Cancelled' ? 'text-[#5C716B]' : 'font-medium text-[#0B6E5B]'}>
                        {ord.status}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>{ord.items.length} items</span>
                    </div>
                    <p className="text-sm font-semibold text-[#0E1F1B]">
                      {ord.items.map((i) => `${i.name} (×${i.quantity})`).join(', ')}
                    </p>
                    <p className="text-xs text-[#4A615B]">
                      Deliver to: {ord.patientName}, {ord.address}
                    </p>
                    {ord.prescriptionFileName && (
                      <p className="text-xs text-[#5C716B]">Rx file: {ord.prescriptionFileName}</p>
                    )}
                  </div>
                  <div className="flex items-center gap-4 shrink-0">
                    <div className="text-left sm:text-right tabular-nums">
                      <p className="text-sm font-bold text-[#0E1F1B]">{formatBDT(ord.total)}</p>
                      <p className="text-xs text-[#5C716B]">
                        {DEFAULT_PAYMENT_LABELS[ord.paymentMethod]}
                      </p>
                    </div>
                    {ord.status === 'Processing' && (
                      <button
                        type="button"
                        onClick={() => onCancelOrder(ord.id)}
                        className="min-h-[36px] rounded-lg border border-[#DDE5E2] px-3 text-xs font-medium text-[#4A615B] hover:text-[#B91C1C]"
                      >
                        Cancel
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )
        )}

        {tab === 'labs' && (
          labBookings.length === 0 ? (
            <EmptyPanel
              title="No lab collections scheduled"
              description="Book CBC, HbA1c, Lipid Profile, or full body checkups collected directly from your home."
              actionLabel="Browse Lab Tests"
              onAction={() => onNavigate('labs')}
            />
          ) : (
            <div className="divide-y divide-[#DDE5E2] rounded-xl border border-[#DDE5E2] bg-white overflow-hidden">
              {labBookings.map((bk) => (
                <div key={bk.id} className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-x-2 text-xs text-[#5C716B] tabular-nums">
                      <span className="font-semibold text-[#0E1F1B]">{bk.reference}</span>
                      <span aria-hidden="true">·</span>
                      <span className={bk.status === 'Cancelled' ? 'text-[#5C716B]' : 'font-medium text-[#0B6E5B]'}>
                        {bk.status}
                      </span>
                    </div>
                    <p className="text-sm font-semibold text-[#0E1F1B]">
                      {bk.tests.map((t) => t.name).join(', ')}
                    </p>
                    <p className="text-xs text-[#4A615B] tabular-nums">
                      {bk.date} · {bk.window} · {bk.address}
                    </p>
                  </div>
                  <div className="flex items-center gap-4 shrink-0">
                    <p className="text-sm font-bold text-[#0E1F1B] tabular-nums">
                      {formatBDT(bk.total)}
                    </p>
                    {bk.status === 'Scheduled' && (
                      <button
                        type="button"
                        onClick={() => onCancelLabBooking(bk.id)}
                        className="min-h-[36px] rounded-lg border border-[#DDE5E2] px-3 text-xs font-medium text-[#4A615B] hover:text-[#B91C1C]"
                      >
                        Cancel
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )
        )}

        {tab === 'ambulance' && (
          ambulanceRequests.length === 0 ? (
            <EmptyPanel
              title="No ambulance dispatches recorded"
              description="Request 24/7 Non-AC, AC Life Support, or ICU ambulance service anytime."
              actionLabel="Go to Ambulance"
              onAction={() => onNavigate('ambulance')}
            />
          ) : (
            <div className="divide-y divide-[#DDE5E2] rounded-xl border border-[#DDE5E2] bg-white overflow-hidden">
              {ambulanceRequests.map((req) => (
                <div key={req.id} className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-x-2 text-xs text-[#5C716B] tabular-nums">
                      <span className="font-semibold text-[#0E1F1B]">{req.reference}</span>
                      <span aria-hidden="true">·</span>
                      <span className={req.status === 'Cancelled' ? 'text-[#5C716B]' : 'font-medium text-[#B91C1C]'}>
                        {req.status}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>ETA {req.etaMinutes}</span>
                    </div>
                    <p className="text-sm font-semibold text-[#0E1F1B]">{req.tierName}</p>
                    <p className="text-xs text-[#4A615B]">
                      {req.pickupArea} → {req.destinationHospital}
                    </p>
                  </div>
                  <div className="flex items-center gap-4 shrink-0">
                    <p className="text-sm font-bold text-[#0E1F1B] tabular-nums">
                      {formatBDT(req.estimatedFare)}
                    </p>
                    {req.status !== 'Cancelled' && req.status !== 'Arrived' && (
                      <button
                        type="button"
                        onClick={() => onCancelAmbulance(req.id)}
                        className="min-h-[36px] rounded-lg border border-[#DDE5E2] px-3 text-xs font-medium text-[#4A615B] hover:text-[#B91C1C]"
                      >
                        Cancel
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )
        )}

        {tab === 'profile' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            <form
              onSubmit={handleProfileSave}
              className="lg:col-span-5 rounded-xl border border-[#DDE5E2] bg-white p-6 space-y-4"
            >
              <div className="flex items-center justify-between">
                <h2 className="font-display text-lg font-bold text-[#0E1F1B]">
                  Patient Profile
                </h2>
                {bmi && (
                  <span className="text-xs font-semibold text-[#0B6E5B] tabular-nums">
                    BMI {bmi}
                  </span>
                )}
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#4A615B] mb-1">Full Name</label>
                <input
                  type="text"
                  value={draftProfile.fullName}
                  onChange={(e) => setDraftProfile({ ...draftProfile, fullName: e.target.value })}
                  placeholder="Autofills booking forms"
                  className="w-full min-h-[40px] rounded-lg border border-[#CED9D5] px-3 text-sm"
                />
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-[#4A615B] mb-1">Age</label>
                  <input
                    type="number"
                    value={draftProfile.age}
                    onChange={(e) => setDraftProfile({ ...draftProfile, age: e.target.value })}
                    className="w-full min-h-[40px] rounded-lg border border-[#CED9D5] px-3 text-sm tabular-nums"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#4A615B] mb-1">Blood</label>
                  <select
                    value={draftProfile.bloodGroup}
                    onChange={(e) => setDraftProfile({ ...draftProfile, bloodGroup: e.target.value })}
                    className="w-full min-h-[40px] rounded-lg border border-[#CED9D5] bg-white px-2 text-sm"
                  >
                    {['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'].map((g) => (
                      <option key={g} value={g}>
                        {g}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#4A615B] mb-1">Phone</label>
                  <input
                    type="tel"
                    value={draftProfile.phone}
                    onChange={(e) => setDraftProfile({ ...draftProfile, phone: e.target.value })}
                    placeholder="017..."
                    className="w-full min-h-[40px] rounded-lg border border-[#CED9D5] px-2.5 text-sm tabular-nums"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-[#4A615B] mb-1">Height (cm)</label>
                  <input
                    type="number"
                    value={draftProfile.heightCm}
                    onChange={(e) => setDraftProfile({ ...draftProfile, heightCm: e.target.value })}
                    placeholder="170"
                    className="w-full min-h-[40px] rounded-lg border border-[#CED9D5] px-3 text-sm tabular-nums"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#4A615B] mb-1">Weight (kg)</label>
                  <input
                    type="number"
                    value={draftProfile.weightKg}
                    onChange={(e) => setDraftProfile({ ...draftProfile, weightKg: e.target.value })}
                    placeholder="68"
                    className="w-full min-h-[40px] rounded-lg border border-[#CED9D5] px-3 text-sm tabular-nums"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#4A615B] mb-1">Known Allergies</label>
                <input
                  type="text"
                  value={draftProfile.allergies}
                  onChange={(e) => setDraftProfile({ ...draftProfile, allergies: e.target.value })}
                  placeholder="e.g. Penicillin, dust"
                  className="w-full min-h-[40px] rounded-lg border border-[#CED9D5] px-3 text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#4A615B] mb-1">Emergency Contact</label>
                <input
                  type="text"
                  value={draftProfile.emergencyContactName}
                  onChange={(e) =>
                    setDraftProfile({ ...draftProfile, emergencyContactName: e.target.value })
                  }
                  placeholder="Contact name & phone"
                  className="w-full min-h-[40px] rounded-lg border border-[#CED9D5] px-3 text-sm"
                />
              </div>

              <button
                type="submit"
                className="w-full min-h-[42px] rounded-lg bg-[#0B6E5B] text-sm font-semibold text-white hover:bg-[#085748]"
              >
                {profileSaved ? 'Profile Saved' : 'Save Profile'}
              </button>
            </form>

            {/* Vitals tracker */}
            <div className="lg:col-span-7 space-y-5">
              <form
                onSubmit={handleAddVitalSubmit}
                className="rounded-xl border border-[#DDE5E2] bg-white p-6 space-y-4"
              >
                <h2 className="font-display text-lg font-bold text-[#0E1F1B]">
                  Log Daily Vitals
                </h2>
                <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-[#4A615B] mb-1">BP</label>
                    <input
                      type="text"
                      value={bp}
                      onChange={(e) => setBp(e.target.value)}
                      placeholder="120/80"
                      className="w-full min-h-[38px] rounded-lg border border-[#CED9D5] px-2.5 text-xs tabular-nums"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[#4A615B] mb-1">Sugar</label>
                    <input
                      type="text"
                      value={sugar}
                      onChange={(e) => setSugar(e.target.value)}
                      placeholder="5.8 mmol"
                      className="w-full min-h-[38px] rounded-lg border border-[#CED9D5] px-2.5 text-xs tabular-nums"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[#4A615B] mb-1">Pulse</label>
                    <input
                      type="text"
                      value={pulse}
                      onChange={(e) => setPulse(e.target.value)}
                      placeholder="72 bpm"
                      className="w-full min-h-[38px] rounded-lg border border-[#CED9D5] px-2.5 text-xs tabular-nums"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[#4A615B] mb-1">Temp</label>
                    <input
                      type="text"
                      value={temp}
                      onChange={(e) => setTemp(e.target.value)}
                      placeholder="98.4°F"
                      className="w-full min-h-[38px] rounded-lg border border-[#CED9D5] px-2.5 text-xs tabular-nums"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[#4A615B] mb-1">Weight</label>
                    <input
                      type="text"
                      value={weight}
                      onChange={(e) => setWeight(e.target.value)}
                      placeholder="68 kg"
                      className="w-full min-h-[38px] rounded-lg border border-[#CED9D5] px-2.5 text-xs tabular-nums"
                    />
                  </div>
                </div>
                <div className="flex flex-col sm:flex-row gap-3">
                  <input
                    type="text"
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    placeholder="Optional note (e.g. fasting morning reading)"
                    className="flex-1 min-h-[38px] rounded-lg border border-[#CED9D5] px-3 text-xs"
                  />
                  <button
                    type="submit"
                    className="min-h-[38px] rounded-lg bg-[#0B6E5B] px-4 text-xs font-semibold text-white whitespace-nowrap shrink-0 hover:bg-[#085748]"
                  >
                    Add Reading
                  </button>
                </div>
              </form>

              <div className="rounded-xl border border-[#DDE5E2] bg-white overflow-x-auto">
                {vitals.length === 0 ? (
                  <div className="p-8 text-center text-sm text-[#5C716B]">
                    No vital readings logged yet. Add blood pressure, sugar, or temperature above.
                  </div>
                ) : (
                  <table className="w-full text-left text-xs tabular-nums">
                    <thead className="border-b border-[#EEF2F0] bg-[#F8FAF9] text-[#4A615B]">
                      <tr>
                        <th className="px-4 py-3 font-semibold">Date</th>
                        <th className="px-4 py-3 font-semibold">BP</th>
                        <th className="px-4 py-3 font-semibold">Sugar</th>
                        <th className="px-4 py-3 font-semibold">Pulse</th>
                        <th className="px-4 py-3 font-semibold">Temp</th>
                        <th className="px-4 py-3 font-semibold">Weight</th>
                        <th className="px-4 py-3 font-semibold text-right">Remove</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#EEF2F0]">
                      {vitals.map((v) => (
                        <tr key={v.id} className="hover:bg-[#F9FBFA]">
                          <td className="px-4 py-3 font-medium text-[#0E1F1B] whitespace-nowrap">{v.date}</td>
                          <td className="px-4 py-3 text-[#4A615B]">{v.bloodPressure}</td>
                          <td className="px-4 py-3 text-[#4A615B]">{v.bloodSugar}</td>
                          <td className="px-4 py-3 text-[#4A615B]">{v.pulse}</td>
                          <td className="px-4 py-3 text-[#4A615B]">{v.temperature}</td>
                          <td className="px-4 py-3 text-[#4A615B]">{v.weightKg}</td>
                          <td className="px-4 py-3 text-right">
                            <button
                              type="button"
                              onClick={() => onDeleteVital(v.id)}
                              aria-label={`Delete reading from ${v.date}`}
                              className="inline-flex h-8 w-8 items-center justify-center rounded-md text-[#6B8079] hover:bg-[#FEF2F2] hover:text-[#B91C1C]"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                )}
              </div>
            </div>
          </div>
        )}
      </div>

      <VideoConsultModal
        appointment={activeConsult}
        language={language}
        onClose={() => setActiveConsult(null)}
      />
    </div>
  );
}

function EmptyPanel({
  title,
  description,
  actionLabel,
  onAction,
}: {
  title: string;
  description: string;
  actionLabel: string;
  onAction: () => void;
}) {
  return (
    <div className="rounded-xl border border-[#DDE5E2] bg-white p-10 text-center">
      <h2 className="font-display text-base font-bold text-[#0E1F1B]">{title}</h2>
      <p className="mt-1.5 text-sm text-[#5C716B]">{description}</p>
      <button
        type="button"
        onClick={onAction}
        className="mt-5 min-h-[42px] rounded-lg bg-[#0B6E5B] px-5 py-2 text-sm font-semibold text-white hover:bg-[#085748]"
      >
        {actionLabel}
      </button>
    </div>
  );
}
