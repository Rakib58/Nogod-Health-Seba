import { ArrowRight, Languages, MapPin, Phone, ShieldCheck, Stethoscope } from 'lucide-react';
import { useState } from 'react';
import { DOCTORS, HOSPITALS_AND_CLINICS, MEDIA_ASSETS } from '../data/catalog';
import { COPY } from '../data/i18n';
import type { Doctor, Language, NavSection } from '../types';
import { formatBDT } from '../utils/storage';

interface HomeViewProps {
  language: Language;
  onLanguageChange: (lang: Language) => void;
  onNavigate: (section: NavSection) => void;
  onSelectDoctor: (doctor: Doctor) => void;
  onOpenTriage: () => void;
  onOpenTranslator: () => void;
}

export function HomeView({
  language,
  onLanguageChange,
  onNavigate,
  onSelectDoctor,
  onOpenTriage,
  onOpenTranslator,
}: HomeViewProps) {
  const t = COPY[language];
  const [heroImgFailed, setHeroImgFailed] = useState(false);
  const [pharmacyImgFailed, setPharmacyImgFailed] = useState(false);
  const [labImgFailed, setLabImgFailed] = useState(false);

  const featuredDoctors = DOCTORS.slice(0, 3);

  return (
    <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8 pb-20">
      {/* Hero split section */}
      <section className="pt-10 sm:pt-14 pb-10">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-stretch">
          <div className="lg:col-span-6 flex flex-col justify-between">
            <div>
              <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
                <p className="text-sm font-medium text-[#4A615B]">
                  {t.hero.eyebrow}
                </p>
                <div
                  role="group"
                  aria-label="Language switch"
                  className="inline-flex items-center rounded-lg bg-[#E9EFEC] p-0.5 text-xs font-medium"
                >
                  <button
                    type="button"
                    onClick={() => onLanguageChange('en')}
                    className={`rounded-md px-2.5 py-1 transition-colors whitespace-nowrap shrink-0 ${
                      language === 'en'
                        ? 'bg-white text-[#0E1F1B] shadow-xs'
                        : 'text-[#4A615B] hover:text-[#0E1F1B]'
                    }`}
                  >
                    EN
                  </button>
                  <button
                    type="button"
                    onClick={() => onLanguageChange('bn')}
                    className={`rounded-md px-2.5 py-1 transition-colors whitespace-nowrap shrink-0 ${
                      language === 'bn'
                        ? 'bg-white text-[#0E1F1B] shadow-xs'
                        : 'text-[#4A615B] hover:text-[#0E1F1B]'
                    }`}
                  >
                    বাংলা
                  </button>
                </div>
              </div>

              <h1
                className="font-display font-bold tracking-tight text-[#0E1F1B] leading-[1.1]"
                style={{
                  fontSize: 'clamp(2.25rem, 4vw, 3.35rem)',
                  textWrap: 'balance',
                }}
              >
                {t.hero.headline}
              </h1>

              <p className="mt-5 max-w-xl text-base leading-relaxed text-[#4A615B]">
                {t.hero.subhead}
              </p>
            </div>

            <div className="mt-8 flex flex-wrap items-center gap-5">
              <button
                type="button"
                onClick={() => onNavigate('doctors')}
                className="inline-flex min-h-[44px] items-center gap-2 rounded-lg bg-[#0B6E5B] px-5 py-2.5 text-sm font-semibold text-white whitespace-nowrap shrink-0 transition-colors hover:bg-[#085748]"
              >
                {t.hero.primaryCta}
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </button>

              <button
                type="button"
                onClick={() => onNavigate('ambulance')}
                className="inline-flex min-h-[44px] items-center gap-2 text-sm font-semibold text-[#B91C1C] whitespace-nowrap shrink-0 hover:underline underline-offset-4"
              >
                <Phone className="h-4 w-4" aria-hidden="true" />
                {t.hero.secondaryCta}
              </button>
            </div>
          </div>

          <div className="lg:col-span-6">
            <div className="relative h-full min-h-[280px] sm:min-h-[340px] lg:min-h-[400px] overflow-hidden rounded-xl border border-[#DDE5E2] bg-[#E6F0EC]">
              {!heroImgFailed ? (
                <img
                  src={MEDIA_ASSETS.heroDoctorCare}
                  alt="Bangladeshi doctor consulting calmly with a patient in a sunlit Dhaka clinic"
                  referrerPolicy="no-referrer"
                  onError={() => setHeroImgFailed(true)}
                  className="h-full w-full object-cover object-center"
                />
              ) : (
                <div className="flex h-full w-full flex-col items-center justify-center bg-gradient-to-br from-[#E6F4F0] to-[#D4E6DF] p-8 text-center">
                  <ShieldCheck className="h-10 w-10 text-[#0B6E5B]" />
                  <p className="mt-3 font-display text-lg font-semibold text-[#0E1F1B]">
                    Nogod Health Seba
                  </p>
                </div>
              )}
              <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/80 via-black/45 to-transparent p-5 sm:p-6">
                <p className="text-sm font-semibold text-white">
                  {t.hero.imageCaptionTitle}
                </p>
                <p className="mt-0.5 text-xs text-white/85">
                  {t.hero.imageCaptionSub}
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Full-width 4-column summary strip */}
      <section
        aria-label="Service coverage summary"
        className="border-y border-[#DDE5E2] py-7 grid grid-cols-2 lg:grid-cols-4 gap-6 lg:gap-8"
      >
        {t.metrics.map((metric) => (
          <div key={metric.label} className="space-y-1">
            <p className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#0E1F1B] tabular-nums">
              {metric.value}
            </p>
            <p className="text-sm font-semibold text-[#0E1F1B]">{metric.label}</p>
            <p className="text-xs leading-relaxed text-[#5C716B]">{metric.detail}</p>
          </div>
        ))}
      </section>

      {/* Asymmetric 4 Core Services section */}
      <section className="pt-16">
        <div className="max-w-2xl">
          <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#0E1F1B]">
            {t.servicesTitle}
          </h2>
          <p className="mt-2 text-sm sm:text-base text-[#4A615B]">
            {t.servicesSubtitle}
          </p>
        </div>

        <div className="mt-8 grid grid-cols-1 lg:grid-cols-12 gap-5">
          {/* 01 Doctors wide card */}
          <div
            onClick={() => onNavigate('doctors')}
            role="button"
            tabIndex={0}
            onKeyDown={(e) => e.key === 'Enter' && onNavigate('doctors')}
            className="group lg:col-span-7 flex flex-col justify-between rounded-xl border border-[#DDE5E2] bg-white p-6 sm:p-7 transition-colors hover:border-[#0B6E5B]/50 cursor-pointer"
          >
            <div>
              <p className="text-xs font-semibold text-[#0B6E5B]">01. Consultations</p>
              <h3 className="mt-2 font-display text-xl sm:text-2xl font-bold text-[#0E1F1B]">
                {language === 'bn'
                  ? 'ভিডিও ও চেম্বার ডাক্তার সিরিয়াল'
                  : 'Verified Video & Chamber Doctors'}
              </h3>
              <p className="mt-2 max-w-lg text-sm leading-relaxed text-[#4A615B]">
                {language === 'bn'
                  ? 'কার্ডিওলজি, মেডিসিন, শিশুরোগ, গাইনি ও চর্মরোগ বিশেষজ্ঞদের সাথে সরাসরি কথা বলুন। পরামর্শের পরেই পান ডিজিটাল প্রেসক্রিপশন।'
                  : 'Filter by specialty, BMDC registration, hospital, and consultation fee. Book instant video consults or scheduled chamber visits with digital e-prescriptions.'}
              </p>
            </div>
            <div className="mt-6 flex items-center justify-between border-t border-[#EEF2F0] pt-4 text-sm">
              <span className="text-[#5C716B] tabular-nums">
                {language === 'bn' ? 'ফি শুরু ৳৪০০ থেকে' : 'Fees from ৳400 · 18 specialties'}
              </span>
              <span className="inline-flex items-center gap-1.5 font-semibold text-[#0B6E5B] group-hover:translate-x-0.5 transition-transform">
                {language === 'bn' ? 'ডাক্তার খুঁজুন' : 'Browse doctors'}
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </span>
            </div>
          </div>

          {/* 04 Ambulance urgent card */}
          <div
            onClick={() => onNavigate('ambulance')}
            role="button"
            tabIndex={0}
            onKeyDown={(e) => e.key === 'Enter' && onNavigate('ambulance')}
            className="group lg:col-span-5 flex flex-col justify-between rounded-xl border border-[#EBD5D5] bg-[#FDF9F9] p-6 sm:p-7 transition-colors hover:border-[#B91C1C]/50 cursor-pointer"
          >
            <div>
              <p className="text-xs font-semibold text-[#B91C1C]">04. Emergency Dispatch</p>
              <h3 className="mt-2 font-display text-xl sm:text-2xl font-bold text-[#0E1F1B]">
                {language === 'bn' ? '২৪/৭ জরুরি অ্যাম্বুলেন্স' : '24/7 Ambulance Support'}
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-[#4A615B]">
                {language === 'bn'
                  ? 'এসি, নন-এসি, আইসিইউ ও ফ্রিজিং ভ্যান। পিকআপ ও হাসপাতালের নাম দিয়ে কয়েক সেকেন্ডে অনুরোধ পাঠান।'
                  : 'Request Non-AC, AC Oxygen, ICU-equipped, or freezing vans with transparent base fares and estimated arrival times.'}
              </p>
            </div>
            <div className="mt-6 flex items-center justify-between border-t border-[#EFE1E1] pt-4 text-sm">
              <span className="font-semibold text-[#0E1F1B] tabular-nums">Hotline 16789</span>
              <span className="inline-flex items-center gap-1.5 font-semibold text-[#B91C1C] group-hover:translate-x-0.5 transition-transform">
                {language === 'bn' ? 'রিকোয়েস্ট করুন' : 'Dispatch now'}
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </span>
            </div>
          </div>

          {/* 02 Pharmacy with generated 4:3 image */}
          <div
            onClick={() => onNavigate('medicines')}
            role="button"
            tabIndex={0}
            onKeyDown={(e) => e.key === 'Enter' && onNavigate('medicines')}
            className="group lg:col-span-6 overflow-hidden rounded-xl border border-[#DDE5E2] bg-white transition-colors hover:border-[#0B6E5B]/50 cursor-pointer flex flex-col"
          >
            <div className="aspect-[16/9] w-full overflow-hidden bg-[#EEF3F1]">
              {!pharmacyImgFailed ? (
                <img
                  src={MEDIA_ASSETS.pharmacyCare}
                  alt="Sealed pharmacy delivery package and authentic medicines"
                  referrerPolicy="no-referrer"
                  onError={() => setPharmacyImgFailed(true)}
                  className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.02]"
                />
              ) : (
                <div className="flex h-full items-center justify-center text-sm font-medium text-[#4A615B]">
                  Genuine Pharmacy Delivery
                </div>
              )}
            </div>
            <div className="flex flex-1 flex-col justify-between p-6">
              <div>
                <p className="text-xs font-semibold text-[#0B6E5B]">02. Pharmacy</p>
                <h3 className="mt-1.5 font-display text-xl font-bold text-[#0E1F1B]">
                  {language === 'bn'
                    ? 'ঘরে বসে খাঁটি ওষুধ অর্ডার'
                    : 'Doorstep Medicine Delivery'}
                </h3>
                <p className="mt-1.5 text-sm leading-relaxed text-[#4A615B]">
                  {language === 'bn'
                    ? 'বিক্সিমকো, স্কয়ার, ইনসেপ্টা ও এসিআই-এর আসল ওষুধ। প্রেসক্রিপশন সংযুক্ত করে ক্যাশ অন ডেলিভারিতে অর্ডার করুন।'
                    : 'Sealed strips, daily vitamins, diabetes supplies, and certified home monitors from trusted manufacturers.'}
                </p>
              </div>
              <div className="mt-5 flex items-center justify-between border-t border-[#EEF2F0] pt-4 text-sm">
                <span className="text-[#5C716B] tabular-nums">Free delivery over ৳1,000</span>
                <span className="inline-flex items-center gap-1.5 font-semibold text-[#0B6E5B]">
                  {language === 'bn' ? 'ওষুধ দেখুন' : 'Order medicines'}
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </span>
              </div>
            </div>
          </div>

          {/* 03 Lab diagnostics with generated 4:3 image */}
          <div
            onClick={() => onNavigate('labs')}
            role="button"
            tabIndex={0}
            onKeyDown={(e) => e.key === 'Enter' && onNavigate('labs')}
            className="group lg:col-span-6 overflow-hidden rounded-xl border border-[#DDE5E2] bg-white transition-colors hover:border-[#0B6E5B]/50 cursor-pointer flex flex-col"
          >
            <div className="aspect-[16/9] w-full overflow-hidden bg-[#EEF3F1]">
              {!labImgFailed ? (
                <img
                  src={MEDIA_ASSETS.labDiagnostics}
                  alt="Diagnostic laboratory technician preparing sterile blood sample tubes"
                  referrerPolicy="no-referrer"
                  onError={() => setLabImgFailed(true)}
                  className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.02]"
                />
              ) : (
                <div className="flex h-full items-center justify-center text-sm font-medium text-[#4A615B]">
                  Home Sample Collection
                </div>
              )}
            </div>
            <div className="flex flex-1 flex-col justify-between p-6">
              <div>
                <p className="text-xs font-semibold text-[#0B6E5B]">03. Diagnostics</p>
                <h3 className="mt-1.5 font-display text-xl font-bold text-[#0E1F1B]">
                  {language === 'bn'
                    ? 'বাসা থেকে ল্যাব স্যাম্পল কালেকশন'
                    : 'Home Lab Sample Collection'}
                </h3>
                <p className="mt-1.5 text-sm leading-relaxed text-[#4A615B]">
                  {language === 'bn'
                    ? 'সিবিসি, ডায়াবেটিস, লিপিড প্রোফাইল, থাইরয়েড ও পূর্ণাঙ্গ স্বাস্থ্য পরীক্ষা। প্রশিক্ষিত টেকনিশিয়ান বাসায় এসে স্যাম্পল সংগ্রহ করেন।'
                    : 'Certified phlebotomists collect blood and urine samples at your morning slot. Digital reports delivered within 6–24 hours.'}
                </p>
              </div>
              <div className="mt-5 flex items-center justify-between border-t border-[#EEF2F0] pt-4 text-sm">
                <span className="text-[#5C716B] tabular-nums">Home pickup ৳100 · Free over ৳2,000</span>
                <span className="inline-flex items-center gap-1.5 font-semibold text-[#0B6E5B]">
                  {language === 'bn' ? 'টেস্ট বুক করুন' : 'Book lab test'}
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </span>
              </div>
            </div>
          </div>

          {/* 05 Clinics & Hospitals directory banner */}
          <div
            onClick={() => onNavigate('hospitals')}
            role="button"
            tabIndex={0}
            onKeyDown={(e) => e.key === 'Enter' && onNavigate('hospitals')}
            className="group lg:col-span-12 flex flex-col sm:flex-row sm:items-center justify-between gap-4 rounded-xl border border-[#DDE5E2] bg-white p-6 transition-colors hover:border-[#0B6E5B]/50 cursor-pointer"
          >
            <div>
              <p className="text-xs font-semibold text-[#0B6E5B]">05. Directory</p>
              <h3 className="mt-1 font-display text-xl font-bold text-[#0E1F1B]">
                {language === 'bn'
                  ? 'হাসপাতাল, ক্লিনিক ও ডায়াগনস্টিক সেন্টার'
                  : 'Hospitals, Clinics & Diagnostic Centres'}
              </h3>
              <p className="mt-1 text-sm text-[#4A615B]">
                {language === 'bn'
                  ? 'রংপুরের ১৪টি হাসপাতাল ও ক্লিনিকসহ ঢাকা, চট্টগ্রাম ও সিলেটের প্রধান চিকিৎসাকেন্দ্রের ঠিকানা, জরুরি বিভাগ ও ফোন নম্বর।'
                  : 'Browse 24/7 emergency hospitals, medical colleges, clinics, and diagnostic centres across Rangpur, Dhaka, Chattogram, and Sylhet.'}
              </p>
            </div>
            <span className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#0B6E5B] whitespace-nowrap shrink-0 group-hover:translate-x-0.5 transition-transform">
              {language === 'bn' ? 'সব তালিকা দেখুন' : 'Browse facilities'}
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </span>
          </div>
        </div>
      </section>

      {/* Care Navigation Tools */}
      <section className="pt-12">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <button
            type="button"
            onClick={onOpenTriage}
            className="text-left rounded-xl border border-[#DDE5E2] bg-white p-5 hover:border-[#0B6E5B]/50 transition-colors group"
          >
            <Stethoscope className="h-5 w-5 text-[#0B6E5B]" aria-hidden="true" />
            <h3 className="mt-3 font-display text-base font-bold text-[#0E1F1B]">
              {language === 'bn' ? 'লক্ষণ যাচাই ও বিভাগ নির্বাচন' : 'Symptom Triage Router'}
            </h3>
            <p className="mt-1 text-xs leading-relaxed text-[#4A615B]">
              {language === 'bn'
                ? 'লক্ষণ লিখে জরুরি সতর্কতা, গুরুত্বের মাত্রা ও সঠিক বিশেষজ্ঞ বিভাগ জানুন।'
                : 'Check emergency red flags, urgency level, and the right specialist department.'}
            </p>
            <span className="mt-3 inline-flex items-center gap-1 text-xs font-semibold text-[#0B6E5B] group-hover:translate-x-0.5 transition-transform">
              {language === 'bn' ? 'শুরু করুন' : 'Open triage'}
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </span>
          </button>

          <button
            type="button"
            onClick={onOpenTranslator}
            className="text-left rounded-xl border border-[#DDE5E2] bg-white p-5 hover:border-[#0B6E5B]/50 transition-colors group"
          >
            <Languages className="h-5 w-5 text-[#0B6E5B]" aria-hidden="true" />
            <h3 className="mt-3 font-display text-base font-bold text-[#0E1F1B]">
              {language === 'bn' ? 'লাইভ ভয়েস অনুবাদক' : 'Live Voice Interpreter'}
            </h3>
            <p className="mt-1 text-xs leading-relaxed text-[#4A615B]">
              {language === 'bn'
                ? 'রোগী ও ডাক্তারের জন্য বাংলা ও ইংরেজিসহ তাৎক্ষণিক ভয়েস অনুবাদ।'
                : 'Real-time Bangla, English, and multilingual speech translation during visits.'}
            </p>
            <span className="mt-3 inline-flex items-center gap-1 text-xs font-semibold text-[#0B6E5B] group-hover:translate-x-0.5 transition-transform">
              {language === 'bn' ? 'চালু করুন' : 'Launch interpreter'}
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </span>
          </button>

          <button
            type="button"
            onClick={() => onNavigate('hospitals')}
            className="text-left rounded-xl border border-[#DDE5E2] bg-white p-5 hover:border-[#0B6E5B]/50 transition-colors group"
          >
            <MapPin className="h-5 w-5 text-[#0B6E5B]" aria-hidden="true" />
            <h3 className="mt-3 font-display text-base font-bold text-[#0E1F1B]">
              {language === 'bn' ? 'হাসপাতাল ও ফার্মেসি ম্যাপ' : 'Live Hospital & Pharmacy Map'}
            </h3>
            <p className="mt-1 text-xs leading-relaxed text-[#4A615B]">
              {language === 'bn'
                ? 'গুগল ম্যাপে কাছাকাছি হাসপাতাল, ক্লিনিক, ল্যাব ও ফার্মেসি ও রুট দেখুন।'
                : 'Search nearby hospitals, clinics, labs, and pharmacies with route directions.'}
            </p>
            <span className="mt-3 inline-flex items-center gap-1 text-xs font-semibold text-[#0B6E5B] group-hover:translate-x-0.5 transition-transform">
              {language === 'bn' ? 'ম্যাপ দেখুন' : 'Open directory & map'}
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </span>
          </button>
        </div>
      </section>

      {/* Featured Specialists */}
      <section className="pt-16">
        <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[#DDE5E2] pb-4">
          <h2 className="font-display text-2xl font-bold tracking-tight text-[#0E1F1B]">
            {t.specialistsTitle}
          </h2>
          <button
            type="button"
            onClick={() => onNavigate('doctors')}
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#0B6E5B] hover:underline underline-offset-4 whitespace-nowrap shrink-0"
          >
            {t.specialistsAction}
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <div className="mt-6 grid grid-cols-1 md:grid-cols-3 gap-5">
          {featuredDoctors.map((doc) => (
            <article
              key={doc.id}
              className="flex flex-col justify-between rounded-xl border border-[#DDE5E2] bg-white p-5 transition-colors hover:border-[#0B6E5B]/45"
            >
              <div>
                <div className="flex items-start gap-4">
                  <div className="h-16 w-16 shrink-0 overflow-hidden rounded-lg border border-[#DDE5E2] bg-[#EEF3F1]">
                    {doc.avatar ? (
                      <img
                        src={doc.avatar}
                        alt={doc.name}
                        referrerPolicy="no-referrer"
                        className="h-full w-full object-cover object-top"
                      />
                    ) : (
                      <div className="flex h-full w-full items-center justify-center font-display text-base font-bold text-[#0B6E5B]">
                        {doc.initials}
                      </div>
                    )}
                  </div>
                  <div className="min-w-0">
                    <h3 className="font-display text-base font-bold text-[#0E1F1B] truncate">
                      {language === 'bn' ? doc.nameBn : doc.name}
                    </h3>
                    <p className="text-sm font-medium text-[#0B6E5B]">
                      {language === 'bn' ? doc.specialtyBn : doc.specialty}
                    </p>
                    <p className="mt-0.5 text-xs text-[#5C716B] truncate">
                      {doc.credentials}
                    </p>
                  </div>
                </div>

                <p className="mt-4 text-xs text-[#4A615B] leading-relaxed">
                  {language === 'bn' ? doc.hospitalBn : doc.hospital}
                </p>
                <div className="mt-2 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-[#5C716B] tabular-nums">
                  <span>{doc.experienceYears} yrs exp</span>
                  <span aria-hidden="true">·</span>
                  <span>BMDC {doc.bmdcReg}</span>
                  <span aria-hidden="true">·</span>
                  <span>{doc.rating.toFixed(1)} ({doc.reviewCount})</span>
                </div>
              </div>

              <div className="mt-5 flex items-center justify-between border-t border-[#EEF2F0] pt-4">
                <div>
                  <p className="text-xs text-[#5C716B]">{doc.nextSlot}</p>
                  <p className="text-sm font-bold text-[#0E1F1B] tabular-nums">
                    {formatBDT(doc.fee)}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => onSelectDoctor(doc)}
                  className="rounded-lg bg-[#E6F4F0] px-4 py-2 text-xs font-semibold text-[#0B6E5B] whitespace-nowrap shrink-0 transition-colors hover:bg-[#0B6E5B] hover:text-white"
                >
                  {language === 'bn' ? 'সিরিয়াল নিন' : 'Book slot'}
                </button>
              </div>
            </article>
          ))}
        </div>
      </section>

      {/* Hospital List Preview */}
      <section className="pt-16">
        <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[#DDE5E2] pb-4">
          <h2 className="font-display text-2xl font-bold tracking-tight text-[#0E1F1B]">
            {language === 'bn' ? 'প্রধান হাসপাতাল ও ক্লিনিকের তালিকা' : 'Hospital List'}
          </h2>
          <button
            type="button"
            onClick={() => onNavigate('hospitals')}
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#0B6E5B] hover:underline underline-offset-4 whitespace-nowrap shrink-0"
          >
            {language === 'bn'
              ? `সব ${HOSPITALS_AND_CLINICS.length}টি দেখুন`
              : `View all ${HOSPITALS_AND_CLINICS.length} hospitals`}
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <div className="mt-5 overflow-x-auto rounded-xl border border-[#DDE5E2] bg-white">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-[#EEF2F0] bg-[#F8FAF9] text-xs font-semibold text-[#4A615B]">
              <tr>
                <th className="px-5 py-3">Hospital / Clinic</th>
                <th className="px-4 py-3 whitespace-nowrap">Type</th>
                <th className="px-4 py-3 whitespace-nowrap">City</th>
                <th className="px-4 py-3 whitespace-nowrap">Emergency</th>
                <th className="px-5 py-3 text-right whitespace-nowrap">Hotline</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#EEF2F0]">
              {HOSPITALS_AND_CLINICS.filter((h) =>
                ['fac-rpmch', 'fac-rng-popular', 'fac-rng-doctors-comm', 'fac-rng-prime', 'fac-dmch', 'fac-square'].includes(h.id)
              ).map((h) => (
                <tr
                  key={h.id}
                  onClick={() => onNavigate('hospitals')}
                  className="hover:bg-[#F9FBFA] cursor-pointer transition-colors"
                >
                  <td className="px-5 py-3.5 font-semibold text-[#0E1F1B]">
                    {language === 'bn' ? h.nameBn : h.name}
                  </td>
                  <td className="px-4 py-3.5 text-xs text-[#4A615B] whitespace-nowrap">
                    {h.type}
                  </td>
                  <td className="px-4 py-3.5 text-xs text-[#4A615B] whitespace-nowrap">
                    {h.city}
                  </td>
                  <td className="px-4 py-3.5 text-xs whitespace-nowrap">
                    {h.emergency24h ? (
                      <span className="font-medium text-[#B91C1C]">24/7 ER{h.hasICU ? ' · ICU' : ''}</span>
                    ) : (
                      <span className="text-[#5C716B]">Scheduled</span>
                    )}
                  </td>
                  <td className="px-5 py-3.5 text-right text-xs font-semibold text-[#0B6E5B] tabular-nums whitespace-nowrap">
                    {h.phone}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Clinical standards / trust */}
      <section className="pt-16">
        <div className="rounded-xl border border-[#DDE5E2] bg-white p-6 sm:p-8">
          <h2 className="font-display text-xl font-bold text-[#0E1F1B]">
            {t.trustTitle}
          </h2>
          <div className="mt-6 grid grid-cols-1 md:grid-cols-3 gap-6 divide-y md:divide-y-0 md:divide-x divide-[#EEF2F0]">
            <div className="pt-4 first:pt-0 md:pt-0 md:pr-6">
              <h3 className="text-sm font-semibold text-[#0E1F1B]">
                BMDC Credential Checks
              </h3>
              <p className="mt-1.5 text-sm leading-relaxed text-[#4A615B]">
                Every doctor listed carries a verified Bangladesh Medical & Dental Council registration number shown directly on their booking card.
              </p>
            </div>
            <div className="pt-4 md:pt-0 md:px-6">
              <h3 className="text-sm font-semibold text-[#0E1F1B]">
                Transparent Taka Pricing
              </h3>
              <p className="mt-1.5 text-sm leading-relaxed text-[#4A615B]">
                Consultation fees, pharmacy packs, lab panels, and ambulance base rates are displayed upfront before confirmation—with cash, Nagad, or bKash options.
              </p>
            </div>
            <div className="pt-4 md:pt-0 md:pl-6">
              <h3 className="text-sm font-semibold text-[#0E1F1B]">
                Private Local Health Log
              </h3>
              <p className="mt-1.5 text-sm leading-relaxed text-[#4A615B]">
                Your booked appointments, medicine orders, lab bookings, and vitals history stay organized inside My Health on this browser without forced account walls.
              </p>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
