export type Language = 'en' | 'bn';

export type NavSection = 'home' | 'doctors' | 'hospitals' | 'medicines' | 'labs' | 'ambulance' | 'health';

export type ConsultationMode = 'video' | 'chamber';

export type PaymentMethod = 'cash' | 'nagad' | 'bkash' | 'card';

export interface Doctor {
  id: string;
  name: string;
  nameBn: string;
  specialty: string;
  specialtyBn: string;
  credentials: string;
  hospital: string;
  hospitalBn: string;
  city: string;
  bmdcReg: string;
  experienceYears: number;
  fee: number;
  rating: number;
  reviewCount: number;
  nextSlot: string;
  modes: ConsultationMode[];
  languages: string;
  avatar?: string;
  initials: string;
  bio: string;
  timeSlots: string[];
}

export interface Appointment {
  id: string;
  reference: string;
  doctorId: string;
  doctorName: string;
  specialty: string;
  hospital: string;
  mode: ConsultationMode;
  date: string;
  timeSlot: string;
  patientName: string;
  patientAge: number;
  phone: string;
  symptoms: string;
  paymentMethod: PaymentMethod;
  fee: number;
  status: 'Confirmed' | 'Completed' | 'Cancelled';
  createdAt: string;
}

export interface Medicine {
  id: string;
  name: string;
  generic: string;
  category: string;
  manufacturer: string;
  packSize: string;
  price: number;
  requiresPrescription: boolean;
  inStock: boolean;
  description: string;
}

export interface CartItem {
  medicineId: string;
  quantity: number;
}

export interface MedicineOrder {
  id: string;
  reference: string;
  items: {
    medicineId: string;
    name: string;
    packSize: string;
    quantity: number;
    unitPrice: number;
  }[];
  subtotal: number;
  deliveryFee: number;
  total: number;
  zone: 'dhaka' | 'outside';
  patientName: string;
  phone: string;
  address: string;
  prescriptionNote: string;
  prescriptionFileName?: string;
  paymentMethod: PaymentMethod;
  status: 'Processing' | 'Out for Delivery' | 'Delivered' | 'Cancelled';
  createdAt: string;
}

export interface LabTest {
  id: string;
  name: string;
  nameBn: string;
  category: string;
  sampleType: string;
  fastingRequired: boolean;
  turnaroundHours: number;
  fee: number;
  includes: string;
}

export interface LabBooking {
  id: string;
  reference: string;
  tests: {
    testId: string;
    name: string;
    fee: number;
  }[];
  collectionFee: number;
  total: number;
  date: string;
  window: string;
  patientName: string;
  phone: string;
  address: string;
  paymentMethod: PaymentMethod;
  status: 'Scheduled' | 'Sample Collected' | 'Report Ready' | 'Cancelled';
  createdAt: string;
}

export interface AmbulanceTier {
  id: string;
  name: string;
  nameBn: string;
  baseFare: number;
  perKm: number;
  etaMinutes: string;
  capacity: string;
  equipment: string;
  description: string;
}

export interface AmbulanceRequest {
  id: string;
  reference: string;
  tierId: string;
  tierName: string;
  pickupArea: string;
  pickupLandmark: string;
  destinationHospital: string;
  patientCondition: string;
  phone: string;
  estimatedFare: number;
  etaMinutes: string;
  status: 'Dispatched' | 'En Route' | 'Arrived' | 'Cancelled';
  createdAt: string;
}

export interface VitalEntry {
  id: string;
  date: string;
  bloodPressure: string;
  bloodSugar: string;
  pulse: string;
  temperature: string;
  weightKg: string;
  notes: string;
}

export interface HealthProfile {
  fullName: string;
  age: string;
  bloodGroup: string;
  heightCm: string;
  weightKg: string;
  phone: string;
  allergies: string;
  chronicConditions: string;
  emergencyContactName: string;
  emergencyContactPhone: string;
}

export type FacilityType = 'Medical College' | 'Hospital' | 'Clinic' | 'Diagnostic';

export interface HospitalFacility {
  id: string;
  name: string;
  nameBn: string;
  type: FacilityType;
  city: string;
  address: string;
  addressBn: string;
  phone: string;
  emergency24h: boolean;
  hasICU: boolean;
  hasAmbulance: boolean;
  hours: string;
  beds?: string;
  departments: string;
  searchKeyword: string;
}

