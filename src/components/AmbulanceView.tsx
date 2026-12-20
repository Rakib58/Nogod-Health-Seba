import { Check, CheckCircle2, Copy, Phone } from 'lucide-react';
import { useState } from 'react';
import { AMBULANCE_TIERS, POPULAR_HOSPITALS } from '../data/catalog';
import type { AmbulanceRequest, HealthProfile, Language } from '../types';
import { formatBDT, generateReference, isValidBDPhone } from '../utils/storage';

interface AmbulanceViewProps {
  language: Language;
  profile: HealthProfile;
  initialDestination?: string;
  activeRequests: AmbulanceRequest[];
  onDispatch: (req: AmbulanceRequest) => void;
  onUpdateStatus: (id: string, status: AmbulanceRequest['status']) => void;
}

export function AmbulanceView({
  language,
  profile,
  initialDestination,
  activeRequests,
  onDispatch,
  onUpdateStatus,
}: AmbulanceViewProps) {
  const [selectedTierId, setSelectedTierId] = useState(AMBULANCE_TIERS[1].id);
  const [pickupArea, setPickupArea] = useState('');
  const [pickupLandmark, setPickupLandmark] = useState('');
  const [destination, setDestination] = useState(
    initialDestination && POPULAR_HOSPITALS.includes(initialDestination)
      ? initialDestination
      : POPULAR_HOSPITALS[0]
  );
  const [condition, setCondition] = useState('');
  const [phone, setPhone] = useState(profile.phone || '');
  const [error, setError] = useState('');
  const [copied, setCopied] = useState(false);

  const selectedTier =
    AMBULANCE_TIERS.find((t) => t.id === selectedTierId) || AMBULANCE_TIERS[0];

  const handleCopyHotline = async () => {
    try {
      await navigator.clipboard.writeText('09612-000999');
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!pickupArea.trim()) {
      setError('Please enter the pickup area or district.');
      return;
    }
    if (!destination.trim()) {
      setError('Please specify the destination hospital.');
      return;
    }
    if (!isValidBDPhone(phone)) {
      setError('Enter a valid Bangladeshi phone number (e.g. 01712345678).');
      return;
    }
    setError('');

    const request: AmbulanceRequest = {
      id: crypto.randomUUID(),
      reference: generateReference('AMB'),
      tierId: selectedTier.id,
      tierName: selectedTier.name,
      pickupArea: pickupArea.trim(),
      pickupLandmark: pickupLandmark.trim(),
      destinationHospital: destination.trim(),
      patientCondition: condition.trim() || 'Urgent transfer',
      phone: phone.trim(),
      estimatedFare: selectedTier.baseFare,
      etaMinutes: selectedTier.etaMinutes,
      status: 'Dispatched',
      createdAt: new Date().toISOString(),
    };

    onDispatch(request);
    setPickupArea('');
    setPickupLandmark('');
    setCondition('');
  };

  return (
    <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8 py-10 pb-20">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 rounded-xl border border-[#EBD5D5] bg-[#FDF8F8] p-6 sm:p-7">
        <div className="max-w-xl">
          <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#0E1F1B]">
            {language === 'bn'
              ? '২৪/৭ জরুরি অ্যাম্বুলেন্স ডিসপ্যাচ'
              : '24/7 Emergency Ambulance Dispatch'}
          </h1>
          <p className="mt-2 text-sm text-[#4A615B]">
            Immediate dispatch across Dhaka, Chattogram, Sylhet, and inter-district routes with transparent upfront base fares.
          </p>
        </div>

        <div className="flex flex-col sm:items-end gap-2 shrink-0">
          <div className="flex items-center gap-2 text-[#B91C1C]">
            <Phone className="h-5 w-5" aria-hidden="true" />
            <span className="font-display text-2xl font-bold tabular-nums">16789</span>
          </div>
          <button
            type="button"
            onClick={handleCopyHotline}
            className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-[#E2C2C2] bg-white px-3.5 text-xs font-semibold text-[#0E1F1B] hover:bg-[#FEF2F2] whitespace-nowrap"
          >
            {copied ? <Check className="h-3.5 w-3.5 text-[#0B6E5B]" /> : <Copy className="h-3.5 w-3.5" />}
            <span className="tabular-nums">
              {copied ? 'Copied 09612-000999' : 'Copy 09612-000999'}
            </span>
          </button>
        </div>
      </div>

      {/* Active requests */}
      {activeRequests.length > 0 && (
        <div className="mt-8 space-y-3">
          <h2 className="font-display text-base font-bold text-[#0E1F1B]">
            Active Dispatch Requests
          </h2>
          {activeRequests.map((req) => (
            <div
              key={req.id}
              className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 rounded-xl border border-[#B91C1C]/30 bg-white p-5"
            >
              <div className="space-y-1">
                <div className="flex items-center gap-2 text-xs font-semibold">
                  <CheckCircle2 className="h-4 w-4 text-[#0B6E5B]" />
                  <span className="text-[#0E1F1B] tabular-nums">{req.reference}</span>
                  <span aria-hidden="true" className="text-[#9BA9A4]">·</span>
                  <span className="text-[#B91C1C]">{req.status}</span>
                  <span aria-hidden="true" className="text-[#9BA9A4]">·</span>
                  <span className="text-[#5C716B] tabular-nums">ETA {req.etaMinutes}</span>
                </div>
                <p className="text-sm font-semibold text-[#0E1F1B]">
                  {req.tierName} — {req.pickupArea} to {req.destinationHospital}
                </p>
                <p className="text-xs text-[#5C716B] tabular-nums">
                  Contact: {req.phone} · Base fare {formatBDT(req.estimatedFare)}
                </p>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                {req.status === 'Dispatched' && (
                  <button
                    type="button"
                    onClick={() => onUpdateStatus(req.id, 'En Route')}
                    className="min-h-[36px] rounded-lg bg-[#0B6E5B] px-3.5 text-xs font-semibold text-white"
                  >
                    Mark En Route
                  </button>
                )}
                {req.status === 'En Route' && (
                  <button
                    type="button"
                    onClick={() => onUpdateStatus(req.id, 'Arrived')}
                    className="min-h-[36px] rounded-lg bg-[#0B6E5B] px-3.5 text-xs font-semibold text-white"
                  >
                    Mark Arrived
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => onUpdateStatus(req.id, 'Cancelled')}
                  className="min-h-[36px] rounded-lg border border-[#DDE5E2] px-3.5 text-xs font-medium text-[#4A615B] hover:text-[#B91C1C]"
                >
                  Cancel
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Fleet selection + Form split */}
      <div className="mt-8 grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <div className="lg:col-span-7 space-y-4">
          <h2 className="font-display text-lg font-bold text-[#0E1F1B]">
            1. Select Vehicle Type
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {AMBULANCE_TIERS.map((tier) => {
              const selected = selectedTierId === tier.id;
              return (
                <button
                  key={tier.id}
                  type="button"
                  onClick={() => setSelectedTierId(tier.id)}
                  className={`flex flex-col justify-between text-left rounded-xl border p-5 transition-colors ${
                    selected
                      ? 'border-[#B91C1C] bg-[#FDF8F8]'
                      : 'border-[#DDE5E2] bg-white hover:border-[#B91C1C]/40'
                  }`}
                >
                  <div>
                    <div className="flex items-center justify-between text-xs text-[#5C716B] tabular-nums">
                      <span>ETA {tier.etaMinutes}</span>
                      <span className={selected ? 'font-semibold text-[#B91C1C]' : ''}>
                        {selected ? 'Selected' : ''}
                      </span>
                    </div>
                    <h3 className="mt-1.5 font-display text-base font-bold text-[#0E1F1B]">
                      {language === 'bn' ? tier.nameBn : tier.name}
                    </h3>
                    <p className="mt-1 text-xs leading-relaxed text-[#4A615B]">
                      {tier.description}
                    </p>
                    <p className="mt-3 text-xs text-[#5C716B]">{tier.equipment}</p>
                  </div>
                  <div className="mt-4 border-t border-[#EEF2F0] pt-3 flex items-baseline justify-between tabular-nums">
                    <span className="font-display text-lg font-bold text-[#0E1F1B]">
                      {formatBDT(tier.baseFare)}
                    </span>
                    <span className="text-xs text-[#5C716B]">+{formatBDT(tier.perKm)}/km</span>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        <form
          onSubmit={handleSubmit}
          className="lg:col-span-5 rounded-xl border border-[#DDE5E2] bg-white p-6 space-y-4"
        >
          <h2 className="font-display text-lg font-bold text-[#0E1F1B]">
            2. Dispatch Details
          </h2>

          <div>
            <label className="block text-xs font-semibold text-[#4A615B] mb-1">
              Pickup Area / District
            </label>
            <input
              type="text"
              value={pickupArea}
              onChange={(e) => setPickupArea(e.target.value)}
              placeholder="e.g. Mirpur 10, Dhaka"
              className="w-full min-h-[42px] rounded-lg border border-[#CED9D5] px-3 text-sm"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#4A615B] mb-1">
              Road / Building Landmark (Optional)
            </label>
            <input
              type="text"
              value={pickupLandmark}
              onChange={(e) => setPickupLandmark(e.target.value)}
              placeholder="Near metro station gate 2"
              className="w-full min-h-[42px] rounded-lg border border-[#CED9D5] px-3 text-sm"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#4A615B] mb-1">
              Destination Hospital
            </label>
            <select
              value={destination}
              onChange={(e) => setDestination(e.target.value)}
              className="w-full min-h-[42px] rounded-lg border border-[#CED9D5] bg-white px-3 text-sm"
            >
              {POPULAR_HOSPITALS.map((h) => (
                <option key={h} value={h}>
                  {h}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#4A615B] mb-1">
              Caller Mobile Number
            </label>
            <input
              type="tel"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="01712345678"
              className="w-full min-h-[42px] rounded-lg border border-[#CED9D5] px-3 text-sm tabular-nums"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#4A615B] mb-1">
              Patient Condition (Optional)
            </label>
            <input
              type="text"
              value={condition}
              onChange={(e) => setCondition(e.target.value)}
              placeholder="Chest pain, breathing difficulty, transfer..."
              className="w-full min-h-[42px] rounded-lg border border-[#CED9D5] px-3 text-sm"
            />
          </div>

          {error && (
            <p role="alert" className="text-xs font-medium text-[#B91C1C]">
              {error}
            </p>
          )}

          <div className="border-t border-[#EEF2F0] pt-4 space-y-3">
            <div className="flex items-center justify-between text-sm tabular-nums">
              <span className="text-[#5C716B]">Estimated Base Fare</span>
              <span className="font-bold text-[#0E1F1B]">
                {formatBDT(selectedTier.baseFare)}
              </span>
            </div>
            <button
              type="submit"
              className="w-full min-h-[44px] rounded-lg bg-[#B91C1C] px-5 text-sm font-semibold text-white transition-colors hover:bg-[#991B1B]"
            >
              Request {selectedTier.name.split(' ')[0]} Ambulance
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
