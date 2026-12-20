import type {
  AmbulanceRequest,
  Appointment,
  CartItem,
  HealthProfile,
  LabBooking,
  MedicineOrder,
  VitalEntry,
} from '../types';

const KEYS = {
  appointments: 'nhs_appointments_v1',
  orders: 'nhs_orders_v1',
  labBookings: 'nhs_lab_bookings_v1',
  ambulanceRequests: 'nhs_ambulance_requests_v1',
  cart: 'nhs_cart_v1',
  profile: 'nhs_profile_v1',
  vitals: 'nhs_vitals_v1',
  lang: 'nhs_lang_v1',
} as const;

function readJson<T>(key: string, fallback: T): T {
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function writeJson<T>(key: string, value: T): void {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore storage quota or private mode failures
  }
}

export const defaultProfile: HealthProfile = {
  fullName: '',
  age: '',
  bloodGroup: 'B+',
  heightCm: '',
  weightKg: '',
  phone: '',
  allergies: '',
  chronicConditions: '',
  emergencyContactName: '',
  emergencyContactPhone: '',
};

export function loadAppointments(): Appointment[] {
  return readJson<Appointment[]>(KEYS.appointments, []);
}
export function saveAppointments(data: Appointment[]): void {
  writeJson(KEYS.appointments, data);
}

export function loadOrders(): MedicineOrder[] {
  return readJson<MedicineOrder[]>(KEYS.orders, []);
}
export function saveOrders(data: MedicineOrder[]): void {
  writeJson(KEYS.orders, data);
}

export function loadLabBookings(): LabBooking[] {
  return readJson<LabBooking[]>(KEYS.labBookings, []);
}
export function saveLabBookings(data: LabBooking[]): void {
  writeJson(KEYS.labBookings, data);
}

export function loadAmbulanceRequests(): AmbulanceRequest[] {
  return readJson<AmbulanceRequest[]>(KEYS.ambulanceRequests, []);
}
export function saveAmbulanceRequests(data: AmbulanceRequest[]): void {
  writeJson(KEYS.ambulanceRequests, data);
}

export function loadCart(): CartItem[] {
  return readJson<CartItem[]>(KEYS.cart, []);
}
export function saveCart(data: CartItem[]): void {
  writeJson(KEYS.cart, data);
}

export function loadProfile(): HealthProfile {
  return readJson<HealthProfile>(KEYS.profile, defaultProfile);
}
export function saveProfile(data: HealthProfile): void {
  writeJson(KEYS.profile, data);
}

export function loadVitals(): VitalEntry[] {
  return readJson<VitalEntry[]>(KEYS.vitals, []);
}
export function saveVitals(data: VitalEntry[]): void {
  writeJson(KEYS.vitals, data);
}

export function loadLanguage(): 'en' | 'bn' {
  const val = readJson<string>(KEYS.lang, 'en');
  return val === 'bn' ? 'bn' : 'en';
}
export function saveLanguage(lang: 'en' | 'bn'): void {
  writeJson(KEYS.lang, lang);
}

export function formatBDT(amount: number): string {
  return `৳${amount.toLocaleString('en-US')}`;
}

export function generateReference(prefix: string): string {
  const num = Math.floor(10000 + Math.random() * 90000);
  return `${prefix}-${num}`;
}

export function isValidBDPhone(phone: string): boolean {
  const cleaned = phone.replace(/[\s-]/g, '');
  return /^(\+88)?01[3-9]\d{8}$/.test(cleaned);
}

export function getNextSevenDays(): { value: string; label: string; short: string }[] {
  const days: { value: string; label: string; short: string }[] = [];
  const now = new Date();
  for (let i = 0; i < 7; i++) {
    const d = new Date(now);
    d.setDate(now.getDate() + i);
    const value = d.toISOString().split('T')[0];
    const weekday = d.toLocaleDateString('en-US', { weekday: 'short' });
    const dayNum = d.toLocaleDateString('en-US', { day: 'numeric', month: 'short' });
    const label = i === 0 ? `Today, ${dayNum}` : i === 1 ? `Tomorrow, ${dayNum}` : `${weekday}, ${dayNum}`;
    const short = i === 0 ? 'Today' : i === 1 ? 'Tomorrow' : `${weekday} ${d.getDate()}`;
    days.push({ value, label, short });
  }
  return days;
}
