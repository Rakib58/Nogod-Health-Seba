import { CheckCircle2, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import { DEFAULT_PAYMENT_LABELS } from '../data/catalog';
import type {
  Appointment,
  ConsultationMode,
  Doctor,
  HealthProfile,
  PaymentMethod,
} from '../types';
import {
  formatBDT,
  generateReference,
  getNextSevenDays,
  isValidBDPhone,
} from '../utils/storage';

interface BookingModalProps {
  doctor: Doctor | null;
  profile: HealthProfile;
  onClose: () => void;
  onConfirm: (appointment: Appointment) => void;
  onViewAppointments: () => void;
}

export function BookingModal({
  doctor,
  profile,
  onClose,
  onConfirm,
  onViewAppointments,
}: BookingModalProps) {
  const days = getNextSevenDays();
  const [mode, setMode] = useState<ConsultationMode>('video');
  const [date, setDate] = useState(days[0].value);
  const [timeSlot, setTimeSlot] = useState('');
  const [patientName, setPatientName] = useState('');
  const [patientAge, setPatientAge] = useState('');
  const [phone, setPhone] = useState('');
  const [symptoms, setSymptoms] = useState('');
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('nagad');
  const [error, setError] = useState('');
  const [confirmed, setConfirmed] = useState<Appointment | null>(null);

  useEffect(() => {
    if (doctor) {
      setMode(doctor.modes[0]);
      setDate(days[0].value);
      setTimeSlot(doctor.timeSlots[0] || '6:00 PM');
      setPatientName(profile.fullName || '');
      setPatientAge(profile.age || '');
      setPhone(profile.phone || '');
      setSymptoms('');
      setError('');
      setConfirmed(null);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [doctor]);

  if (!doctor) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!patientName.trim()) {
      setError('Please enter the patient name.');
      return;
    }
    const ageNum = Number(patientAge);
    if (!patientAge || Number.isNaN(ageNum) || ageNum < 0 || ageNum > 120) {
      setError('Please enter a valid patient age (0–120).');
      return;
    }
    if (!isValidBDPhone(phone)) {
      setError('Enter a valid Bangladeshi mobile number (e.g. 01712345678).');
      return;
    }
    setError('');

    const selectedDayLabel = days.find((d) => d.value === date)?.label || date;
    const appointment: Appointment = {
      id: crypto.randomUUID(),
      reference: generateReference('NHS'),
      doctorId: doctor.id,
      doctorName: doctor.name,
      specialty: doctor.specialty,
      hospital: doctor.hospital,
      mode,
      date: selectedDayLabel,
      timeSlot,
      patientName: patientName.trim(),
      patientAge: ageNum,
      phone: phone.trim(),
      symptoms: symptoms.trim(),
      paymentMethod,
      fee: doctor.fee,
      status: 'Confirmed',
      createdAt: new Date().toISOString(),
    };

    onConfirm(appointment);
    setConfirmed(appointment);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4 backdrop-blur-[1px]"
      role="dialog"
      aria-modal="true"
      aria-label={`Book consultation with ${doctor.name}`}
    >
      <div className="relative w-full max-w-xl max-h-[90vh] overflow-y-auto rounded-xl border border-[#DDE5E2] bg-white shadow-xl">
        <div className="sticky top-0 z-10 flex items-center justify-between border-b border-[#EEF2F0] bg-white px-6 py-4">
          <div className="min-w-0">
            <h2 className="font-display text-lg font-bold text-[#0E1F1B] truncate">
              {confirmed ? 'Appointment Confirmed' : doctor.name}
            </h2>
            <p className="text-xs text-[#5C716B] truncate">
              {confirmed
                ? `Reference ${confirmed.reference}`
                : `${doctor.specialty} · BMDC ${doctor.bmdcReg} · ${formatBDT(doctor.fee)}`}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close booking dialog"
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-[#DDE5E2] text-[#4A615B] hover:bg-[#F6F8F7]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {confirmed ? (
          <div className="p-6 space-y-5">
            <div className="flex items-start gap-3 rounded-lg bg-[#E6F4F0] p-4">
              <CheckCircle2 className="h-5 w-5 shrink-0 text-[#0B6E5B] mt-0.5" />
              <div className="text-sm text-[#0E1F1B]">
                <p className="font-semibold">Slot reserved with {confirmed.doctorName}</p>
                <p className="mt-1 text-[#355049]">
                  {confirmed.mode === 'video' ? 'Video Consultation' : 'In-Person Chamber Visit'} on{' '}
                  <span className="font-medium tabular-nums">
                    {confirmed.date} at {confirmed.timeSlot}
                  </span>
                  .
                </p>
              </div>
            </div>

            <dl className="divide-y divide-[#EEF2F0] text-sm">
              <div className="flex justify-between py-2.5">
                <dt className="text-[#5C716B]">Reference</dt>
                <dd className="font-semibold text-[#0E1F1B] tabular-nums">{confirmed.reference}</dd>
              </div>
              <div className="flex justify-between py-2.5">
                <dt className="text-[#5C716B]">Patient</dt>
                <dd className="font-medium text-[#0E1F1B]">
                  {confirmed.patientName} ({confirmed.patientAge} yrs)
                </dd>
              </div>
              <div className="flex justify-between py-2.5">
                <dt className="text-[#5C716B]">Phone</dt>
                <dd className="font-medium text-[#0E1F1B] tabular-nums">{confirmed.phone}</dd>
              </div>
              <div className="flex justify-between py-2.5">
                <dt className="text-[#5C716B]">Payment</dt>
                <dd className="font-medium text-[#0E1F1B]">
                  {DEFAULT_PAYMENT_LABELS[confirmed.paymentMethod]} ·{' '}
                  <span className="tabular-nums">{formatBDT(confirmed.fee)}</span>
                </dd>
              </div>
            </dl>

            <div className="flex flex-wrap items-center justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={onClose}
                className="min-h-[42px] rounded-lg border border-[#DDE5E2] px-4 py-2 text-sm font-semibold text-[#0E1F1B] hover:bg-[#F6F8F7]"
              >
                Done
              </button>
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onViewAppointments();
                }}
                className="min-h-[42px] rounded-lg bg-[#0B6E5B] px-5 py-2 text-sm font-semibold text-white hover:bg-[#085748]"
              >
                View in My Health
              </button>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="p-6 space-y-5">
            {/* Mode selector */}
            <div>
              <label className="block text-xs font-semibold text-[#4A615B] mb-2">
                Consultation Type
              </label>
              <div className="grid grid-cols-2 gap-2 p-1 rounded-lg bg-[#EEF3F1]">
                {(['video', 'chamber'] as ConsultationMode[]).map((m) => {
                  const available = doctor.modes.includes(m);
                  const active = mode === m;
                  return (
                    <button
                      key={m}
                      type="button"
                      disabled={!available}
                      onClick={() => setMode(m)}
                      className={`min-h-[38px] rounded-md px-3 py-1.5 text-sm font-medium transition-colors whitespace-nowrap ${
                        active
                          ? 'bg-white text-[#0E1F1B] shadow-xs'
                          : available
                          ? 'text-[#4A615B] hover:text-[#0E1F1B]'
                          : 'text-[#9BA9A4] cursor-not-allowed'
                      }`}
                    >
                      {m === 'video' ? 'Video Consult' : 'Chamber Visit'}
                      {!available && ' (N/A)'}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Date selector */}
            <div>
              <label className="block text-xs font-semibold text-[#4A615B] mb-2">
                Select Date
              </label>
              <div className="flex gap-2 overflow-x-auto pb-1">
                {days.map((d) => (
                  <button
                    key={d.value}
                    type="button"
                    onClick={() => setDate(d.value)}
                    className={`min-h-[40px] shrink-0 rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors tabular-nums ${
                      date === d.value
                        ? 'border-[#0B6E5B] bg-[#E6F4F0] text-[#0B6E5B]'
                        : 'border-[#DDE5E2] bg-white text-[#4A615B] hover:border-[#0B6E5B]/40'
                    }`}
                  >
                    {d.short}
                  </button>
                ))}
              </div>
            </div>

            {/* Time slots */}
            <div>
              <label className="block text-xs font-semibold text-[#4A615B] mb-2">
                Preferred Time Slot
              </label>
              <div className="flex flex-wrap gap-2">
                {doctor.timeSlots.map((slot) => (
                  <button
                    key={slot}
                    type="button"
                    onClick={() => setTimeSlot(slot)}
                    className={`min-h-[38px] rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors tabular-nums ${
                      timeSlot === slot
                        ? 'border-[#0B6E5B] bg-[#0B6E5B] text-white'
                        : 'border-[#DDE5E2] bg-white text-[#0E1F1B] hover:border-[#0B6E5B]/40'
                    }`}
                  >
                    {slot}
                  </button>
                ))}
              </div>
            </div>

            {/* Patient fields */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="sm:col-span-2">
                <label
                  htmlFor="booking-patient-name"
                  className="block text-xs font-semibold text-[#4A615B] mb-1.5"
                >
                  Patient Full Name
                </label>
                <input
                  id="booking-patient-name"
                  type="text"
                  value={patientName}
                  onChange={(e) => setPatientName(e.target.value)}
                  placeholder="e.g. Tanvir Hossain"
                  className="w-full min-h-[42px] rounded-lg border border-[#CED9D5] bg-white px-3 text-sm text-[#0E1F1B] placeholder:text-[#8A9D97] focus:border-[#0B6E5B]"
                />
              </div>
              <div>
                <label
                  htmlFor="booking-patient-age"
                  className="block text-xs font-semibold text-[#4A615B] mb-1.5"
                >
                  Age (yrs)
                </label>
                <input
                  id="booking-patient-age"
                  type="number"
                  min={0}
                  max={120}
                  value={patientAge}
                  onChange={(e) => setPatientAge(e.target.value)}
                  placeholder="32"
                  className="w-full min-h-[42px] rounded-lg border border-[#CED9D5] bg-white px-3 text-sm text-[#0E1F1B] tabular-nums placeholder:text-[#8A9D97] focus:border-[#0B6E5B]"
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="booking-phone"
                className="block text-xs font-semibold text-[#4A615B] mb-1.5"
              >
                Mobile Number (Bangladesh)
              </label>
              <input
                id="booking-phone"
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="01712-345678"
                className="w-full min-h-[42px] rounded-lg border border-[#CED9D5] bg-white px-3 text-sm text-[#0E1F1B] tabular-nums placeholder:text-[#8A9D97] focus:border-[#0B6E5B]"
              />
            </div>

            <div>
              <label
                htmlFor="booking-symptoms"
                className="block text-xs font-semibold text-[#4A615B] mb-1.5"
              >
                Reason for Visit (Optional)
              </label>
              <textarea
                id="booking-symptoms"
                rows={2}
                value={symptoms}
                onChange={(e) => setSymptoms(e.target.value)}
                placeholder="Fever for 3 days, mild cough, blood pressure review..."
                className="w-full rounded-lg border border-[#CED9D5] bg-white px-3 py-2 text-sm text-[#0E1F1B] placeholder:text-[#8A9D97] focus:border-[#0B6E5B]"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#4A615B] mb-2">
                Payment Method
              </label>
              <div className="grid grid-cols-2 gap-2">
                {(['nagad', 'bkash', 'cash', 'card'] as PaymentMethod[]).map((method) => (
                  <button
                    key={method}
                    type="button"
                    onClick={() => setPaymentMethod(method)}
                    className={`min-h-[40px] rounded-lg border px-3 text-left text-xs font-medium transition-colors ${
                      paymentMethod === method
                        ? 'border-[#0B6E5B] bg-[#E6F4F0] text-[#0B6E5B]'
                        : 'border-[#DDE5E2] bg-white text-[#4A615B] hover:border-[#0B6E5B]/40'
                    }`}
                  >
                    {DEFAULT_PAYMENT_LABELS[method]}
                  </button>
                ))}
              </div>
            </div>

            {error && (
              <p role="alert" className="text-xs font-medium text-[#B91C1C]">
                {error}
              </p>
            )}

            <div className="flex items-center justify-between border-t border-[#EEF2F0] pt-4">
              <div>
                <p className="text-xs text-[#5C716B]">Total Consultation Fee</p>
                <p className="font-display text-lg font-bold text-[#0E1F1B] tabular-nums">
                  {formatBDT(doctor.fee)}
                </p>
              </div>
              <button
                type="submit"
                className="min-h-[44px] rounded-lg bg-[#0B6E5B] px-5 py-2.5 text-sm font-semibold text-white whitespace-nowrap shrink-0 transition-colors hover:bg-[#085748]"
              >
                Confirm Booking
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
