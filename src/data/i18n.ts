import type { Language } from '../types';

export const COPY: Record<
  Language,
  {
    nav: {
      doctors: string;
      medicines: string;
      labs: string;
      ambulance: string;
      health: string;
      bookDoctor: string;
    };
    hero: {
      eyebrow: string;
      headline: string;
      subhead: string;
      primaryCta: string;
      secondaryCta: string;
      imageCaptionTitle: string;
      imageCaptionSub: string;
    };
    metrics: { label: string; value: string; detail: string }[];
    servicesTitle: string;
    servicesSubtitle: string;
    specialistsTitle: string;
    specialistsAction: string;
    trustTitle: string;
    footer: {
      tagline: string;
      hotline: string;
      note: string;
    };
  }
> = {
  en: {
    nav: {
      doctors: 'Doctors',
      medicines: 'Medicines',
      labs: 'Lab Tests',
      ambulance: 'Ambulance',
      health: 'My Health',
      bookDoctor: 'Book Doctor',
    },
    hero: {
      eyebrow: 'নগদ হেলথ সেবা · Bangladesh',
      headline: 'Instant care from verified doctors across Bangladesh.',
      subhead:
        'Connect with BMDC-registered specialists via video or chamber visit, order genuine medicines with doorstep delivery, schedule home lab tests, or dispatch an ambulance 24 hours a day.',
      primaryCta: 'Book Consultation',
      secondaryCta: 'Emergency Ambulance 24/7',
      imageCaptionTitle: 'Verified clinical consultations, day and night',
      imageCaptionSub: 'Digital prescriptions saved directly to your health record',
    },
    metrics: [
      { value: '420+', label: 'Verified Doctors', detail: 'BMDC registered across 18 specialties' },
      { value: '< 15 min', label: 'Video Connection', detail: 'Average wait for general physicians' },
      { value: '64 Districts', label: 'Pharmacy Reach', detail: 'Sealed medicines with cold-chain care' },
      { value: '24/7', label: 'Ambulance Hotline', detail: 'AC, ICU, and inter-district dispatch' },
    ],
    servicesTitle: 'Essential healthcare, arranged without the wait.',
    servicesSubtitle: 'Four connected clinical services backed by cash-on-delivery and Nagad-friendly payments.',
    specialistsTitle: 'Available specialists today',
    specialistsAction: 'View all doctors',
    trustTitle: 'Clinical standards you can verify',
    footer: {
      tagline: 'Trusted digital healthcare across Bangladesh. Appointments, prescriptions, and orders are stored safely on this device.',
      hotline: '24/7 Care Desk: 16789 · 09612-000999',
      note: 'Emergency medical situations require immediate hospital admission. This service is not a substitute for emergency room care.',
    },
  },
  bn: {
    nav: {
      doctors: 'ডাক্তার',
      medicines: 'ওষুধ',
      labs: 'ল্যাব টেস্ট',
      ambulance: 'অ্যাম্বুলেন্স',
      health: 'আমার স্বাস্থ্য',
      bookDoctor: 'ডাক্তার দেখান',
    },
    hero: {
      eyebrow: 'Nogod Health Seba · বাংলাদেশ',
      headline: 'দেশের যেকোনো প্রান্ত থেকে তাৎক্ষণিক নির্ভরযোগ্য স্বাস্থ্যসেবা।',
      subhead:
        'বিএমডিসি নিবন্ধিত বিশেষজ্ঞ ডাক্তারের ভিডিও বা চেম্বার সিরিয়াল নিন, খাঁটি ওষুধ অর্ডার করুন, বাসা থেকে ল্যাব স্যাম্পল কালেকশন বুক করুন অথবা ২৪ ঘণ্টা জরুরি অ্যাম্বুলেন্স ডাকুন।',
      primaryCta: 'পরামর্শ বুক করুন',
      secondaryCta: 'জরুরি অ্যাম্বুলেন্স ২৪/৭',
      imageCaptionTitle: 'দিনরাত অভিজ্ঞ বিশেষজ্ঞ ডাক্তারের পরামর্শ',
      imageCaptionSub: 'ডিজিটাল প্রেসক্রিপশন সরাসরি আপনার রেকর্ডে সংরক্ষিত',
    },
    metrics: [
      { value: '৪২০+', label: 'নিবন্ধিত ডাক্তার', detail: '১৮টি বিভাগের বিএমডিসি চিকিৎসক' },
      { value: '< ১৫ মিনিট', label: 'ভিডিও পরামর্শ', detail: 'জেনারেল ফিজিশিয়ান গড় অপেক্ষা' },
      { value: '৬৪ জেলা', label: 'ওষুধ ডেলিভারি', detail: 'সিলপ্যাক ও সঠিক তাপমাত্রায় সরবরাহ' },
      { value: '২৪/৭', label: 'অ্যাম্বুলেন্স সেবা', detail: 'এসি, আইসিইউ ও আন্তঃজেলা সেবা' },
    ],
    servicesTitle: 'জরুরি স্বাস্থ্যসেবা, কোনো অপেক্ষা ছাড়াই।',
    servicesSubtitle: 'ক্যাশ অন ডেলিভারি ও নগদ পেমেন্ট সুবিধাসহ চারটি সমন্বিত স্বাস্থ্যসেবা।',
    specialistsTitle: 'আজকের উপস্থিত বিশেষজ্ঞ ডাক্তারগণ',
    specialistsAction: 'সব ডাক্তার দেখুন',
    trustTitle: 'আমাদের সেবার মানদণ্ড',
    footer: {
      tagline: 'বাংলাদেশ জুড়ে বিশ্বস্ত ডিজিটাল স্বাস্থ্যসেবা। আপনার সব বুকিং ও অর্ডার নিরাপদে এই ডিভাইসে সংরক্ষিত থাকে।',
      hotline: '২৪/৭ হেল্পলাইন: ১৬৭৮৯ · ০৯৬১২-০০০৯৯৯',
      note: 'অত্যন্ত জরুরি অবস্থায় দ্রুত নিকটস্থ হাসপাতালের জরুরি বিভাগে যান।',
    },
  },
};
