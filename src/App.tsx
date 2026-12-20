import { useEffect, useState } from 'react';
import { AmbulanceView } from './components/AmbulanceView';
import { BookingModal } from './components/BookingModal';
import { DoctorsView } from './components/DoctorsView';
import { Footer } from './components/Footer';
import { HomeView } from './components/HomeView';
import { HospitalsView } from './components/HospitalsView';
import { LabsView } from './components/LabsView';
import { LiveTranslateModal } from './components/LiveTranslateModal';
import { MedicinesView } from './components/MedicinesView';
import { type HealthTab, MyHealthView } from './components/MyHealthView';
import { TopBar } from './components/TopBar';
import type {
  AmbulanceRequest,
  Appointment,
  CartItem,
  Doctor,
  HealthProfile,
  LabBooking,
  Language,
  MedicineOrder,
  NavSection,
  VitalEntry,
} from './types';
import {
  loadAmbulanceRequests,
  loadAppointments,
  loadCart,
  loadLabBookings,
  loadLanguage,
  loadOrders,
  loadProfile,
  loadVitals,
  saveAmbulanceRequests,
  saveAppointments,
  saveCart,
  saveLabBookings,
  saveLanguage,
  saveOrders,
  saveProfile,
  saveVitals,
} from './utils/storage';

export default function App() {
  const [section, setSection] = useState<NavSection>('home');
  const [healthInitialTab, setHealthInitialTab] = useState<HealthTab>('appointments');
  const [doctorInitialQuery, setDoctorInitialQuery] = useState('');
  const [doctorOpenTriage, setDoctorOpenTriage] = useState(false);
  const [doctorViewKey, setDoctorViewKey] = useState(0);
  const [ambulanceDestination, setAmbulanceDestination] = useState<string | undefined>(undefined);
  const [ambulanceViewKey, setAmbulanceViewKey] = useState(0);
  const [showTranslator, setShowTranslator] = useState(false);
  const [mapsQuotaExceeded, setMapsQuotaExceeded] = useState(false);
  const [language, setLanguage] = useState<Language>(() => loadLanguage());
  const [selectedDoctor, setSelectedDoctor] = useState<Doctor | null>(null);

  const [appointments, setAppointments] = useState<Appointment[]>(() => loadAppointments());
  const [orders, setOrders] = useState<MedicineOrder[]>(() => loadOrders());
  const [labBookings, setLabBookings] = useState<LabBooking[]>(() => loadLabBookings());
  const [ambulanceRequests, setAmbulanceRequests] = useState<AmbulanceRequest[]>(() =>
    loadAmbulanceRequests()
  );
  const [cart, setCart] = useState<CartItem[]>(() => loadCart());
  const [profile, setProfile] = useState<HealthProfile>(() => loadProfile());
  const [vitals, setVitals] = useState<VitalEntry[]>(() => loadVitals());

  useEffect(() => {
    const onQuotaExceeded = () => setMapsQuotaExceeded(true);
    window.addEventListener('gmp-quota-exceeded', onQuotaExceeded);
    return () => window.removeEventListener('gmp-quota-exceeded', onQuotaExceeded);
  }, []);

  useEffect(() => {
    saveLanguage(language);
  }, [language]);

  useEffect(() => {
    saveAppointments(appointments);
  }, [appointments]);

  useEffect(() => {
    saveOrders(orders);
  }, [orders]);

  useEffect(() => {
    saveLabBookings(labBookings);
  }, [labBookings]);

  useEffect(() => {
    saveAmbulanceRequests(ambulanceRequests);
  }, [ambulanceRequests]);

  useEffect(() => {
    saveCart(cart);
  }, [cart]);

  useEffect(() => {
    saveProfile(profile);
  }, [profile]);

  useEffect(() => {
    saveVitals(vitals);
  }, [vitals]);

  const navigate = (next: NavSection, tab?: HealthTab) => {
    if (next === 'health' && tab) {
      setHealthInitialTab(tab);
    }
    if (next === 'doctors') {
      setDoctorInitialQuery('');
      setDoctorOpenTriage(false);
      setDoctorViewKey((k) => k + 1);
    }
    setSection(next);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleOpenDoctorsWithQuery = (query = '') => {
    setDoctorInitialQuery(query);
    setDoctorOpenTriage(false);
    setDoctorViewKey((k) => k + 1);
    setSection('doctors');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleOpenTriage = () => {
    setDoctorInitialQuery('');
    setDoctorOpenTriage(true);
    setDoctorViewKey((k) => k + 1);
    setSection('doctors');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleRequestAmbulanceForHospital = (hospitalName: string) => {
    setAmbulanceDestination(hospitalName);
    setAmbulanceViewKey((k) => k + 1);
    setSection('ambulance');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleAddAppointment = (apt: Appointment) => {
    setAppointments((prev) => [apt, ...prev]);
  };

  const handlePlaceOrder = (order: MedicineOrder) => {
    setOrders((prev) => [order, ...prev]);
  };

  const handleBookLab = (booking: LabBooking) => {
    setLabBookings((prev) => [booking, ...prev]);
  };

  const handleDispatchAmbulance = (req: AmbulanceRequest) => {
    setAmbulanceRequests((prev) => [req, ...prev]);
  };

  const handleUpdateAmbulanceStatus = (id: string, status: AmbulanceRequest['status']) => {
    setAmbulanceRequests((prev) =>
      prev.map((r) => (r.id === id ? { ...r, status } : r))
    );
  };

  const activeAmbulanceRequests = ambulanceRequests.filter(
    (r) => r.status === 'Dispatched' || r.status === 'En Route'
  );

  return (
    <div
      className={`min-h-screen flex flex-col bg-[#F6F8F7] text-[#0E1F1B] ${
        language === 'bn' ? 'lang-bn' : ''
      }`}
    >
      {mapsQuotaExceeded && (
        <div className="bg-amber-50 border-b border-amber-200 text-amber-900 px-4 py-2.5 text-xs md:text-sm text-center sticky top-0 z-50 shadow-sm">
          <span>
            Google Maps Platform quota reached. If you are the app owner, visit{' '}
            <a
              href="https://developers.google.com/maps/ai/ai-studio?utm_campaign=gmp_mcp_codeassist_v1_aistudio#quota_exceeded_errors"
              target="_blank"
              rel="noopener noreferrer"
              className="underline font-semibold text-amber-950 hover:text-amber-800"
            >
              maps developer site
            </a>{' '}
            for instructions to update your account.
          </span>
        </div>
      )}

      <TopBar
        activeSection={section}
        language={language}
        onNavigate={(next) => navigate(next)}
        onPrimaryAction={() => navigate('health')}
      />

      <main className="flex-1">
        {section === 'home' && (
          <HomeView
            language={language}
            onLanguageChange={setLanguage}
            onNavigate={(next) => navigate(next)}
            onSelectDoctor={(doc) => setSelectedDoctor(doc)}
            onOpenTriage={handleOpenTriage}
            onOpenTranslator={() => setShowTranslator(true)}
          />
        )}

        {section === 'doctors' && (
          <DoctorsView
            key={doctorViewKey}
            language={language}
            initialQuery={doctorInitialQuery}
            initialOpenTriage={doctorOpenTriage}
            onSelectDoctor={(doc) => setSelectedDoctor(doc)}
            onSwitchToHospitals={() => navigate('hospitals')}
            onOpenTranslator={() => setShowTranslator(true)}
          />
        )}

        {section === 'hospitals' && (
          <HospitalsView
            language={language}
            onSwitchToDoctors={handleOpenDoctorsWithQuery}
            onRequestAmbulance={handleRequestAmbulanceForHospital}
          />
        )}

        {section === 'medicines' && (
          <MedicinesView
            language={language}
            cart={cart}
            profile={profile}
            onUpdateCart={setCart}
            onPlaceOrder={handlePlaceOrder}
            onViewOrders={() => navigate('health', 'orders')}
          />
        )}

        {section === 'labs' && (
          <LabsView
            language={language}
            profile={profile}
            onBookLab={handleBookLab}
            onViewBookings={() => navigate('health', 'labs')}
          />
        )}

        {section === 'ambulance' && (
          <AmbulanceView
            key={ambulanceViewKey}
            language={language}
            profile={profile}
            initialDestination={ambulanceDestination}
            activeRequests={activeAmbulanceRequests}
            onDispatch={handleDispatchAmbulance}
            onUpdateStatus={handleUpdateAmbulanceStatus}
          />
        )}

        {section === 'health' && (
          <MyHealthView
            key={healthInitialTab}
            language={language}
            initialTab={healthInitialTab}
            appointments={appointments}
            orders={orders}
            labBookings={labBookings}
            ambulanceRequests={ambulanceRequests}
            profile={profile}
            vitals={vitals}
            onCancelAppointment={(id) =>
              setAppointments((prev) =>
                prev.map((a) => (a.id === id ? { ...a, status: 'Cancelled' } : a))
              )
            }
            onCancelOrder={(id) =>
              setOrders((prev) =>
                prev.map((o) => (o.id === id ? { ...o, status: 'Cancelled' } : o))
              )
            }
            onCancelLabBooking={(id) =>
              setLabBookings((prev) =>
                prev.map((b) => (b.id === id ? { ...b, status: 'Cancelled' } : b))
              )
            }
            onCancelAmbulance={(id) => handleUpdateAmbulanceStatus(id, 'Cancelled')}
            onSaveProfile={setProfile}
            onAddVital={(entry) => setVitals((prev) => [entry, ...prev])}
            onDeleteVital={(id) => setVitals((prev) => prev.filter((v) => v.id !== id))}
            onNavigate={(next) => navigate(next)}
          />
        )}
      </main>

      <Footer
        language={language}
        onLanguageChange={setLanguage}
        onNavigate={(next) => navigate(next)}
      />

      <BookingModal
        doctor={selectedDoctor}
        profile={profile}
        onClose={() => setSelectedDoctor(null)}
        onConfirm={handleAddAppointment}
        onViewAppointments={() => navigate('health', 'appointments')}
      />

      <LiveTranslateModal
        open={showTranslator}
        language={language}
        onClose={() => setShowTranslator(false)}
      />
    </div>
  );
}
