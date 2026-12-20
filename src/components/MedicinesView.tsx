import { CheckCircle2, Minus, Plus, ScanLine, Search, ShoppingBag, Upload, X } from 'lucide-react';
import { useMemo, useRef, useState } from 'react';
import {
  DEFAULT_PAYMENT_LABELS,
  MEDICINES,
  MEDICINE_CATEGORIES,
  MEDICINE_COMPANIES,
} from '../data/catalog';
import type {
  CartItem,
  HealthProfile,
  Language,
  MedicineOrder,
  PaymentMethod,
} from '../types';
import { formatBDT, generateReference, isValidBDPhone } from '../utils/storage';
import { PrescriptionScannerModal } from './PrescriptionScannerModal';

interface MedicinesViewProps {
  language: Language;
  cart: CartItem[];
  profile: HealthProfile;
  onUpdateCart: (next: CartItem[]) => void;
  onPlaceOrder: (order: MedicineOrder) => void;
  onViewOrders: () => void;
}

export function MedicinesView({
  language,
  cart,
  profile,
  onUpdateCart,
  onPlaceOrder,
  onViewOrders,
}: MedicinesViewProps) {
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState('All');
  const [company, setCompany] = useState('All Companies');
  const [viewMode, setViewMode] = useState<'medicines' | 'companies'>('medicines');
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [scannerOpen, setScannerOpen] = useState(false);

  // Checkout state
  const [zone, setZone] = useState<'dhaka' | 'outside'>('dhaka');
  const [patientName, setPatientName] = useState(profile.fullName || '');
  const [phone, setPhone] = useState(profile.phone || '');
  const [address, setAddress] = useState('');
  const [prescriptionNote, setPrescriptionNote] = useState('');
  const [prescriptionFileName, setPrescriptionFileName] = useState('');
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('cash');
  const [error, setError] = useState('');
  const [confirmedOrder, setConfirmedOrder] = useState<MedicineOrder | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return MEDICINES.filter((m) => {
      if (category !== 'All' && m.category !== category) return false;
      if (company !== 'All Companies' && m.manufacturer !== company) return false;
      if (!q) return true;
      return (
        m.name.toLowerCase().includes(q) ||
        m.generic.toLowerCase().includes(q) ||
        m.manufacturer.toLowerCase().includes(q) ||
        m.category.toLowerCase().includes(q)
      );
    });
  }, [query, category, company]);

  const cartDetails = useMemo(() => {
    return cart
      .map((item) => {
        const med = MEDICINES.find((m) => m.id === item.medicineId);
        if (!med) return null;
        return { ...item, med, lineTotal: med.price * item.quantity };
      })
      .filter((x): x is NonNullable<typeof x> => x !== null);
  }, [cart]);

  const totalItems = cartDetails.reduce((acc, x) => acc + x.quantity, 0);
  const subtotal = cartDetails.reduce((acc, x) => acc + x.lineTotal, 0);
  const deliveryFee =
    subtotal === 0 ? 0 : subtotal >= 1000 ? 0 : zone === 'dhaka' ? 60 : 120;
  const grandTotal = subtotal + deliveryFee;
  const hasRxItem = cartDetails.some((x) => x.med.requiresPrescription);

  const setQty = (medicineId: string, nextQty: number) => {
    if (nextQty <= 0) {
      onUpdateCart(cart.filter((i) => i.medicineId !== medicineId));
      return;
    }
    const exists = cart.some((i) => i.medicineId === medicineId);
    if (exists) {
      onUpdateCart(
        cart.map((i) => (i.medicineId === medicineId ? { ...i, quantity: nextQty } : i))
      );
    } else {
      onUpdateCart([...cart, { medicineId, quantity: nextQty }]);
    }
  };

  const getQty = (medicineId: string) =>
    cart.find((i) => i.medicineId === medicineId)?.quantity ?? 0;

  const openCheckout = () => {
    setConfirmedOrder(null);
    setError('');
    if (!patientName && profile.fullName) setPatientName(profile.fullName);
    if (!phone && profile.phone) setPhone(profile.phone);
    setDrawerOpen(true);
  };

  const handleAddScannedItems = (
    scanned: { medicineId: string; quantity: number }[],
    meta: { fileName: string; note: string }
  ) => {
    const merged = new Map<string, number>();
    for (const item of cart) {
      merged.set(item.medicineId, item.quantity);
    }
    for (const item of scanned) {
      merged.set(item.medicineId, (merged.get(item.medicineId) ?? 0) + item.quantity);
    }
    const nextCart: CartItem[] = Array.from(merged.entries()).map(([medicineId, quantity]) => ({
      medicineId,
      quantity,
    }));
    onUpdateCart(nextCart);
    if (meta.fileName) setPrescriptionFileName(meta.fileName);
    if (meta.note) {
      setPrescriptionNote((prev) => (prev ? `${prev} | ${meta.note}` : meta.note));
    }
    openCheckout();
  };

  const handlePlaceOrder = (e: React.FormEvent) => {
    e.preventDefault();
    if (cartDetails.length === 0) {
      setError('Your pharmacy bag is empty.');
      return;
    }
    if (!patientName.trim()) {
      setError('Please enter the recipient name.');
      return;
    }
    if (!isValidBDPhone(phone)) {
      setError('Enter a valid Bangladeshi phone number (e.g. 01712345678).');
      return;
    }
    if (address.trim().length < 8) {
      setError('Please provide your full delivery address (house, road, area).');
      return;
    }
    setError('');

    const order: MedicineOrder = {
      id: crypto.randomUUID(),
      reference: generateReference('MED'),
      items: cartDetails.map((d) => ({
        medicineId: d.medicineId,
        name: d.med.name,
        packSize: d.med.packSize,
        quantity: d.quantity,
        unitPrice: d.med.price,
      })),
      subtotal,
      deliveryFee,
      total: grandTotal,
      zone,
      patientName: patientName.trim(),
      phone: phone.trim(),
      address: address.trim(),
      prescriptionNote: prescriptionNote.trim(),
      prescriptionFileName: prescriptionFileName || undefined,
      paymentMethod,
      status: 'Processing',
      createdAt: new Date().toISOString(),
    };

    onPlaceOrder(order);
    onUpdateCart([]);
    setConfirmedOrder(order);
  };

  return (
    <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8 py-10 pb-20">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div className="max-w-2xl">
          <h1 className="font-display text-3xl font-bold tracking-tight text-[#0E1F1B]">
            {language === 'bn' ? 'খাঁটি ওষুধ অর্ডার করুন' : 'Genuine Pharmacy Delivery'}
          </h1>
          <p className="mt-2 text-sm sm:text-base text-[#4A615B]">
            {language === 'bn'
              ? '৳১,০০০ বা তার বেশি অর্ডারে সারাদেশে ফ্রি ডেলিভারি। প্রেসক্রিপশন ছবি বা নোট সংযুক্ত করতে পারবেন।'
              : 'Sealed medicines and validated home health devices. Free delivery on orders of ৳1,000 or more.'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3 shrink-0">
          <div
            role="tablist"
            aria-label="Pharmacy view switch"
            className="inline-flex items-center rounded-lg bg-[#E9EFEC] p-1"
          >
            <button
              type="button"
              role="tab"
              aria-selected={viewMode === 'medicines'}
              onClick={() => setViewMode('medicines')}
              className={`min-h-[36px] rounded-md px-3 text-xs font-medium transition-colors whitespace-nowrap ${
                viewMode === 'medicines'
                  ? 'bg-white text-[#0E1F1B] shadow-xs'
                  : 'text-[#4A615B] hover:text-[#0E1F1B]'
              }`}
            >
              Medicines
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={viewMode === 'companies'}
              onClick={() => setViewMode('companies')}
              className={`min-h-[36px] rounded-md px-3 text-xs font-medium transition-colors whitespace-nowrap tabular-nums ${
                viewMode === 'companies'
                  ? 'bg-white text-[#0E1F1B] shadow-xs'
                  : 'text-[#4A615B] hover:text-[#0E1F1B]'
              }`}
            >
              All Companies ({MEDICINE_COMPANIES.length - 1})
            </button>
          </div>

          <button
            type="button"
            onClick={() => setScannerOpen(true)}
            className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-lg border border-[#0B6E5B] bg-white px-4 py-2.5 text-sm font-semibold text-[#0B6E5B] whitespace-nowrap shrink-0 transition-colors hover:bg-[#E6F4F0]"
          >
            <ScanLine className="h-4 w-4" aria-hidden="true" />
            {language === 'bn' ? 'প্রেসক্রিপশন স্ক্যান' : 'Scan Rx'}
          </button>

          <button
            type="button"
            onClick={openCheckout}
            className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-lg bg-[#0B6E5B] px-4 py-2.5 text-sm font-semibold text-white whitespace-nowrap shrink-0 transition-colors hover:bg-[#085748]"
          >
            <ShoppingBag className="h-4 w-4" aria-hidden="true" />
            <span className="tabular-nums">
              Cart ({totalItems}) · {formatBDT(subtotal)}
            </span>
          </button>
        </div>
      </div>

      {/* Inline AI Prescription OCR banner */}
      <div className="mt-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4 rounded-xl border border-[#CBE2DA] bg-[#F1F8F6] px-5 py-4">
        <div className="flex items-start gap-3">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-white border border-[#CBE2DA] text-[#0B6E5B]">
            <ScanLine className="h-4 w-4" aria-hidden="true" />
          </div>
          <div>
            <p className="text-sm font-bold text-[#0E1F1B]">
              {language === 'bn'
                ? 'হাতে লেখা প্রেসক্রিপশন আছে?'
                : 'Have a handwritten prescription?'}
            </p>
            <p className="text-xs text-[#4A615B]">
              {language === 'bn'
                ? 'ছবি তুলুন বা আপলোড করুন — স্বয়ংক্রিয়ভাবে ওষুধ মিলিয়ে সরাসরি কার্টে যোগ করুন।'
                : 'Take a photo or upload it to read medicine names and add matched items straight to your cart.'}
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => setScannerOpen(true)}
          className="inline-flex min-h-[38px] items-center justify-center gap-1.5 rounded-lg bg-[#0B6E5B] px-4 text-xs font-semibold text-white whitespace-nowrap shrink-0 hover:bg-[#085748]"
        >
          <ScanLine className="h-3.5 w-3.5" aria-hidden="true" />
          {language === 'bn' ? 'স্ক্যান শুরু করুন' : 'Scan Prescription'}
        </button>
      </div>

      {viewMode === 'companies' ? (
        <div className="mt-8">
          <p className="text-xs font-medium text-[#5C716B] tabular-nums mb-4">
            Select any pharmaceutical company in Bangladesh to view its available medicines
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {MEDICINE_COMPANIES.filter((c) => c !== 'All Companies').map((comp) => {
              const items = MEDICINES.filter((m) => m.manufacturer === comp);
              return (
                <button
                  key={comp}
                  type="button"
                  onClick={() => {
                    setCompany(comp);
                    setCategory('All');
                    setQuery('');
                    setViewMode('medicines');
                  }}
                  className="flex items-center justify-between rounded-xl border border-[#DDE5E2] bg-white p-5 text-left transition-colors hover:border-[#0B6E5B]/50 hover:bg-[#F9FBFA]"
                >
                  <div className="min-w-0 pr-3">
                    <p className="font-display text-sm font-bold text-[#0E1F1B] truncate">
                      {comp}
                    </p>
                    <p className="mt-0.5 text-xs text-[#5C716B] truncate">
                      {items
                        .slice(0, 2)
                        .map((i) => i.name.split(' ')[0])
                        .join(', ')}
                    </p>
                  </div>
                  <span className="text-xs font-semibold text-[#0B6E5B] whitespace-nowrap shrink-0 tabular-nums">
                    {items.length} {items.length === 1 ? 'item' : 'items'}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      ) : (
        <>

      {/* Search, company filter & categories */}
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
              placeholder="Search brand (Napa, Seclo, Sergel...), generic, or company..."
              className="w-full min-h-[44px] rounded-lg border border-[#CED9D5] bg-white pl-10 pr-4 text-sm text-[#0E1F1B] placeholder:text-[#8A9D97] focus:border-[#0B6E5B]"
            />
          </div>

          <select
            aria-label="Filter by pharmaceutical company"
            value={company}
            onChange={(e) => setCompany(e.target.value)}
            className="min-h-[44px] rounded-lg border border-[#CED9D5] bg-white px-3.5 text-sm font-medium text-[#0E1F1B] focus:border-[#0B6E5B] sm:w-64 shrink-0"
          >
            {MEDICINE_COMPANIES.map((comp) => {
              const count =
                comp === 'All Companies'
                  ? MEDICINES.length
                  : MEDICINES.filter((m) => m.manufacturer === comp).length;
              return (
                <option key={comp} value={comp}>
                  {comp} ({count})
                </option>
              );
            })}
          </select>
        </div>

        <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
          {MEDICINE_CATEGORIES.map((cat) => (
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

      <div className="mt-5 flex flex-wrap items-center justify-between gap-2 text-xs text-[#5C716B] tabular-nums">
        <p>
          Showing {filtered.length} of {MEDICINES.length} medicines
          {company !== 'All Companies' ? ` · ${company}` : ''}
        </p>
        <p>Prescription items (Rx) require a valid doctor prescription on delivery.</p>
      </div>

      {/* Medicine grid */}
      {filtered.length === 0 ? (
        <div className="mt-6 rounded-xl border border-[#DDE5E2] bg-white p-10 text-center">
          <p className="font-display text-base font-semibold text-[#0E1F1B]">
            No medicines match these filters
          </p>
          <p className="mt-1 text-sm text-[#5C716B]">
            Try clearing your search or switching back to all companies and categories.
          </p>
          <button
            type="button"
            onClick={() => {
              setQuery('');
              setCategory('All');
              setCompany('All Companies');
            }}
            className="mt-4 min-h-[40px] rounded-lg border border-[#DDE5E2] px-4 py-2 text-xs font-semibold text-[#0B6E5B] hover:bg-[#E6F4F0]"
          >
            Reset Filters
          </button>
        </div>
      ) : (
      <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
        {filtered.map((med) => {
          const qty = getQty(med.id);
          return (
            <article
              key={med.id}
              className="flex flex-col justify-between rounded-xl border border-[#DDE5E2] bg-white p-5 transition-colors hover:border-[#0B6E5B]/45"
            >
              <div>
                <div className="flex items-center justify-between gap-2 text-xs text-[#5C716B]">
                  <span>{med.category}</span>
                  <span
                    className={
                      med.requiresPrescription
                        ? 'font-medium text-[#9A3412]'
                        : 'text-[#5C716B]'
                    }
                  >
                    {med.requiresPrescription ? 'Rx Required' : 'OTC'}
                  </span>
                </div>

                <h2 className="mt-2 font-display text-base font-bold text-[#0E1F1B]">
                  {med.name}
                </h2>
                <p className="text-xs font-medium text-[#0B6E5B]">{med.generic}</p>
                <p className="mt-2 text-xs leading-relaxed text-[#4A615B]">
                  {med.description}
                </p>
                <p className="mt-3 text-xs text-[#5C716B]">
                  {med.manufacturer} · {med.packSize}
                </p>
              </div>

              <div className="mt-5 flex items-center justify-between border-t border-[#EEF2F0] pt-4">
                <p className="font-display text-lg font-bold text-[#0E1F1B] tabular-nums">
                  {formatBDT(med.price)}
                </p>

                {qty === 0 ? (
                  <button
                    type="button"
                    onClick={() => setQty(med.id, 1)}
                    className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg bg-[#E6F4F0] px-4 py-1.5 text-xs font-semibold text-[#0B6E5B] whitespace-nowrap shrink-0 transition-colors hover:bg-[#0B6E5B] hover:text-white"
                  >
                    <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                    Add
                  </button>
                ) : (
                  <div className="inline-flex items-center rounded-lg border border-[#0B6E5B]/30 bg-[#E6F4F0]">
                    <button
                      type="button"
                      onClick={() => setQty(med.id, qty - 1)}
                      aria-label={`Decrease quantity of ${med.name}`}
                      className="flex h-9 w-9 items-center justify-center text-[#0B6E5B] hover:bg-[#0B6E5B]/10 rounded-l-lg"
                    >
                      <Minus className="h-3.5 w-3.5" />
                    </button>
                    <span className="min-w-[28px] text-center text-xs font-bold text-[#0E1F1B] tabular-nums">
                      {qty}
                    </span>
                    <button
                      type="button"
                      onClick={() => setQty(med.id, qty + 1)}
                      aria-label={`Increase quantity of ${med.name}`}
                      className="flex h-9 w-9 items-center justify-center text-[#0B6E5B] hover:bg-[#0B6E5B]/10 rounded-r-lg"
                    >
                      <Plus className="h-3.5 w-3.5" />
                    </button>
                  </div>
                )}
              </div>
            </article>
          );
        })}
      </div>
      )}
        </>
      )}

      {/* Cart Drawer */}
      {drawerOpen && (
        <div
          className="fixed inset-0 z-50 flex justify-end bg-black/45 backdrop-blur-[1px]"
          role="dialog"
          aria-modal="true"
          aria-label="Pharmacy cart and checkout"
        >
          <div className="flex h-full w-full max-w-md flex-col bg-white shadow-2xl">
            <div className="flex items-center justify-between border-b border-[#EEF2F0] px-6 py-4">
              <div>
                <h2 className="font-display text-lg font-bold text-[#0E1F1B]">
                  {confirmedOrder ? 'Order Placed' : `Pharmacy Bag (${totalItems})`}
                </h2>
                <p className="text-xs text-[#5C716B]">
                  {confirmedOrder
                    ? `Reference ${confirmedOrder.reference}`
                    : 'Cash on delivery, Nagad, or bKash'}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setDrawerOpen(false)}
                aria-label="Close cart drawer"
                className="flex h-9 w-9 items-center justify-center rounded-lg border border-[#DDE5E2] text-[#4A615B] hover:bg-[#F6F8F7]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {confirmedOrder ? (
              <div className="flex-1 overflow-y-auto p-6 space-y-5">
                <div className="flex items-start gap-3 rounded-lg bg-[#E6F4F0] p-4">
                  <CheckCircle2 className="h-5 w-5 shrink-0 text-[#0B6E5B] mt-0.5" />
                  <div className="text-sm">
                    <p className="font-semibold text-[#0E1F1B]">
                      Order confirmed for {confirmedOrder.patientName}
                    </p>
                    <p className="mt-1 text-[#355049]">
                      Estimated delivery:{' '}
                      {confirmedOrder.zone === 'dhaka' ? '2–6 hours in Dhaka' : '24–48 hours outside Dhaka'}.
                    </p>
                  </div>
                </div>
                <dl className="divide-y divide-[#EEF2F0] text-sm">
                  <div className="flex justify-between py-2.5">
                    <dt className="text-[#5C716B]">Reference</dt>
                    <dd className="font-semibold text-[#0E1F1B] tabular-nums">
                      {confirmedOrder.reference}
                    </dd>
                  </div>
                  <div className="flex justify-between py-2.5">
                    <dt className="text-[#5C716B]">Total Payable</dt>
                    <dd className="font-bold text-[#0E1F1B] tabular-nums">
                      {formatBDT(confirmedOrder.total)}
                    </dd>
                  </div>
                  <div className="flex justify-between py-2.5">
                    <dt className="text-[#5C716B]">Payment</dt>
                    <dd className="font-medium text-[#0E1F1B]">
                      {DEFAULT_PAYMENT_LABELS[confirmedOrder.paymentMethod]}
                    </dd>
                  </div>
                  <div className="py-2.5">
                    <dt className="text-[#5C716B] mb-1">Delivery Address</dt>
                    <dd className="text-[#0E1F1B]">{confirmedOrder.address}</dd>
                  </div>
                </dl>
                <div className="flex gap-3 pt-2">
                  <button
                    type="button"
                    onClick={() => setDrawerOpen(false)}
                    className="flex-1 min-h-[42px] rounded-lg border border-[#DDE5E2] text-sm font-semibold text-[#0E1F1B] hover:bg-[#F6F8F7]"
                  >
                    Continue Shopping
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setDrawerOpen(false);
                      onViewOrders();
                    }}
                    className="flex-1 min-h-[42px] rounded-lg bg-[#0B6E5B] text-sm font-semibold text-white hover:bg-[#085748]"
                  >
                    Track Order
                  </button>
                </div>
              </div>
            ) : cartDetails.length === 0 ? (
              <div className="flex flex-1 flex-col items-center justify-center p-8 text-center">
                <ShoppingBag className="h-9 w-9 text-[#9BA9A4]" />
                <p className="mt-3 font-display text-base font-semibold text-[#0E1F1B]">
                  Your bag is empty
                </p>
                <p className="mt-1 text-sm text-[#5C716B]">
                  Add medicines or home monitoring devices to place an order.
                </p>
                <button
                  type="button"
                  onClick={() => setDrawerOpen(false)}
                  className="mt-5 min-h-[40px] rounded-lg bg-[#0B6E5B] px-5 py-2 text-xs font-semibold text-white hover:bg-[#085748]"
                >
                  Browse Pharmacy
                </button>
              </div>
            ) : (
              <form onSubmit={handlePlaceOrder} className="flex flex-1 flex-col overflow-hidden">
                <div className="flex-1 overflow-y-auto px-6 py-4 space-y-5">
                  <ul className="divide-y divide-[#EEF2F0]">
                    {cartDetails.map(({ med, quantity, lineTotal }) => (
                      <li key={med.id} className="flex items-center justify-between gap-3 py-3">
                        <div className="min-w-0">
                          <p className="text-sm font-semibold text-[#0E1F1B] truncate">
                            {med.name}
                          </p>
                          <p className="text-xs text-[#5C716B] tabular-nums">
                            {formatBDT(med.price)} × {quantity}
                            {med.requiresPrescription ? ' · Rx' : ''}
                          </p>
                        </div>
                        <div className="flex items-center gap-3 shrink-0">
                          <div className="inline-flex items-center rounded-md border border-[#DDE5E2]">
                            <button
                              type="button"
                              onClick={() => setQty(med.id, quantity - 1)}
                              aria-label="Decrease"
                              className="flex h-7 w-7 items-center justify-center text-[#4A615B] hover:bg-[#F6F8F7]"
                            >
                              <Minus className="h-3 w-3" />
                            </button>
                            <span className="min-w-[22px] text-center text-xs font-semibold tabular-nums">
                              {quantity}
                            </span>
                            <button
                              type="button"
                              onClick={() => setQty(med.id, quantity + 1)}
                              aria-label="Increase"
                              className="flex h-7 w-7 items-center justify-center text-[#4A615B] hover:bg-[#F6F8F7]"
                            >
                              <Plus className="h-3 w-3" />
                            </button>
                          </div>
                          <span className="w-14 text-right text-sm font-semibold text-[#0E1F1B] tabular-nums">
                            {formatBDT(lineTotal)}
                          </span>
                        </div>
                      </li>
                    ))}
                  </ul>

                  {/* Delivery zone */}
                  <div>
                    <label className="block text-xs font-semibold text-[#4A615B] mb-2">
                      Delivery Area
                    </label>
                    <div className="grid grid-cols-2 gap-2 p-1 rounded-lg bg-[#EEF3F1]">
                      <button
                        type="button"
                        onClick={() => setZone('dhaka')}
                        className={`min-h-[36px] rounded-md text-xs font-medium transition-colors ${
                          zone === 'dhaka'
                            ? 'bg-white text-[#0E1F1B] shadow-xs'
                            : 'text-[#4A615B]'
                        }`}
                      >
                        Inside Dhaka (৳60)
                      </button>
                      <button
                        type="button"
                        onClick={() => setZone('outside')}
                        className={`min-h-[36px] rounded-md text-xs font-medium transition-colors ${
                          zone === 'outside'
                            ? 'bg-white text-[#0E1F1B] shadow-xs'
                            : 'text-[#4A615B]'
                        }`}
                      >
                        Outside Dhaka (৳120)
                      </button>
                    </div>
                  </div>

                  <div className="space-y-3">
                    <div>
                      <label className="block text-xs font-semibold text-[#4A615B] mb-1">
                        Recipient Name
                      </label>
                      <input
                        type="text"
                        value={patientName}
                        onChange={(e) => setPatientName(e.target.value)}
                        placeholder="Full name"
                        className="w-full min-h-[40px] rounded-lg border border-[#CED9D5] px-3 text-sm focus:border-[#0B6E5B]"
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
                        className="w-full min-h-[40px] rounded-lg border border-[#CED9D5] px-3 text-sm tabular-nums focus:border-[#0B6E5B]"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-[#4A615B] mb-1">
                        Full Delivery Address
                      </label>
                      <textarea
                        rows={2}
                        value={address}
                        onChange={(e) => setAddress(e.target.value)}
                        placeholder="House 14, Road 7, Dhanmondi, Dhaka"
                        className="w-full rounded-lg border border-[#CED9D5] px-3 py-2 text-sm focus:border-[#0B6E5B]"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-[#4A615B] mb-1">
                        {hasRxItem
                          ? 'Prescription Reference (Recommended for Rx items)'
                          : 'Prescription / Delivery Note (Optional)'}
                      </label>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => fileInputRef.current?.click()}
                          className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-[#CED9D5] px-3 text-xs font-medium text-[#0E1F1B] hover:bg-[#F6F8F7] whitespace-nowrap shrink-0"
                        >
                          <Upload className="h-3.5 w-3.5" aria-hidden="true" />
                          Attach File
                        </button>
                        <input
                          ref={fileInputRef}
                          type="file"
                          accept="image/*,.pdf"
                          className="hidden"
                          onChange={(e) => {
                            const f = e.target.files?.[0];
                            setPrescriptionFileName(f ? f.name : '');
                          }}
                        />
                        <span className="text-xs text-[#5C716B] truncate">
                          {prescriptionFileName || 'No file selected'}
                        </span>
                      </div>
                      <input
                        type="text"
                        value={prescriptionNote}
                        onChange={(e) => setPrescriptionNote(e.target.value)}
                        placeholder="Doctor name or call instructions..."
                        className="mt-2 w-full min-h-[38px] rounded-lg border border-[#CED9D5] px-3 text-xs focus:border-[#0B6E5B]"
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
                  </div>

                  {error && (
                    <p role="alert" className="text-xs font-medium text-[#B91C1C]">
                      {error}
                    </p>
                  )}
                </div>

                <div className="border-t border-[#EEF2F0] bg-[#F8FAF9] px-6 py-4 space-y-2.5">
                  <div className="flex justify-between text-xs text-[#4A615B] tabular-nums">
                    <span>Subtotal</span>
                    <span>{formatBDT(subtotal)}</span>
                  </div>
                  <div className="flex justify-between text-xs text-[#4A615B] tabular-nums">
                    <span>Delivery Fee {subtotal >= 1000 ? '(Free over ৳1,000)' : ''}</span>
                    <span>{deliveryFee === 0 ? 'Free' : formatBDT(deliveryFee)}</span>
                  </div>
                  <div className="flex justify-between text-sm font-bold text-[#0E1F1B] border-t border-[#E1E8E5] pt-2 tabular-nums">
                    <span>Total</span>
                    <span>{formatBDT(grandTotal)}</span>
                  </div>
                  <button
                    type="submit"
                    className="mt-1 w-full min-h-[44px] rounded-lg bg-[#0B6E5B] px-5 text-sm font-semibold text-white transition-colors hover:bg-[#085748]"
                  >
                    Place Order · {formatBDT(grandTotal)}
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}
      <PrescriptionScannerModal
        open={scannerOpen}
        language={language}
        onClose={() => setScannerOpen(false)}
        onAddScannedItems={handleAddScannedItems}
      />
    </div>
  );
}
