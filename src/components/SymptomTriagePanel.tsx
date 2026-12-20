import { AlertTriangle, ArrowRight, CheckCircle2, Loader2, Stethoscope, Video, X } from 'lucide-react';
import { useState } from 'react';
import type { Language } from '../types';

interface TriageResult {
  model: string;
  redFlag: { probability: number; confidence: number };
  specialty: {
    selected: string;
    confidence: number;
    topAlternatives: { name: string; probability: number }[];
  };
  urgency: {
    score: number;
    maxScore: number;
    normalized: number;
    confidence: number;
    topLevelIndex: number;
    legend: Record<string, string>;
    probabilities: Record<string, number>;
  };
  videoSuitable: { probability: number; confidence: number };
}

interface SymptomTriagePanelProps {
  language: Language;
  onSelectSpecialty: (specialty: string) => void;
  onClose?: () => void;
}

const EXAMPLE_SYMPTOMS_EN = [
  'Mild fever and sore throat for 2 days',
  'Itchy red rash on arms after eating shrimp',
  'Burning sensation when urinating and lower back ache',
  'Chest tightness and shortness of breath since morning',
];

const EXAMPLE_SYMPTOMS_BN = [
  '২ দিন ধরে হালকা জ্বর ও গলা ব্যথা',
  'ত্বকে লাল চুলকানি ও ফুসকুড়ি উঠেছে',
  'প্রস্রাবে জ্বালাপোড়া ও কোমরের নিচে ব্যথা',
  'সকাল থেকে বুকে চাপ ও শ্বাসকষ্ট হচ্ছে',
];

const URGENCY_LABELS = [
  { label: 'Routine', labelBn: 'সাধারণ', color: 'text-[#0B6E5B]', bar: 'bg-[#0B6E5B]' },
  { label: 'Same-day', labelBn: 'আজই দেখানো ভালো', color: 'text-[#1D4ED8]', bar: 'bg-[#2563EB]' },
  { label: 'Urgent', labelBn: 'জরুরি পরামর্শ', color: 'text-[#B45309]', bar: 'bg-[#D97706]' },
  { label: 'Emergency', labelBn: 'তাৎক্ষণিক জরুরি', color: 'text-[#B91C1C]', bar: 'bg-[#B91C1C]' },
];

export function SymptomTriagePanel({
  language,
  onSelectSpecialty,
  onClose,
}: SymptomTriagePanelProps) {
  const [symptoms, setSymptoms] = useState('');
  const [age, setAge] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<TriageResult | null>(null);

  const examples = language === 'bn' ? EXAMPLE_SYMPTOMS_BN : EXAMPLE_SYMPTOMS_EN;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = symptoms.trim();
    if (trimmed.length < 4) {
      setError(
        language === 'bn'
          ? 'দয়া করে আপনার লক্ষণগুলো সংক্ষেপে লিখুন।'
          : 'Please describe your symptoms briefly first.'
      );
      return;
    }

    setLoading(true);
    setError(null);
    setResult(null);

    try {
      const res = await fetch('/api/triage-decision', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          symptoms: trimmed,
          age: age.trim() || undefined,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        setError(data?.error || `Request failed (${res.status}).`);
        return;
      }

      setResult(data as TriageResult);
    } catch (err: unknown) {
      setError(
        err instanceof Error ? err.message : 'Unable to reach triage service. Please try again.'
      );
    } finally {
      setLoading(false);
    }
  };

  const urgencyIndex = result
    ? Math.min(URGENCY_LABELS.length - 1, Math.max(0, result.urgency.topLevelIndex))
    : 0;
  const urgencyMeta = URGENCY_LABELS[urgencyIndex];
  const isRedFlag = result ? result.redFlag.probability >= 0.5 : false;
  const videoYes = result ? result.videoSuitable.probability >= 0.5 : false;

  return (
    <section className="rounded-xl border border-[#DDE5E2] bg-white p-5 sm:p-6">
      <div className="flex items-start justify-between gap-4">
        <div className="flex items-start gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-[#E6F4F0] text-[#0B6E5B]">
            <Stethoscope className="h-5 w-5" aria-hidden="true" />
          </div>
          <div>
            <h2 className="font-display text-lg font-bold text-[#0E1F1B]">
              {language === 'bn'
                ? 'লক্ষণ অনুযায়ী বিভাগ নির্বাচন'
                : 'Symptom Triage & Department Router'}
            </h2>
            <p className="mt-0.5 text-xs sm:text-sm text-[#4A615B]">
              {language === 'bn'
                ? 'আপনার সমস্যা লিখুন — জরুরি সতর্কতা, গুরুত্বের মাত্রা ও কোন বিশেষজ্ঞ দেখানো উচিত তা তাৎক্ষণিক জানুন।'
                : 'Describe symptoms to check emergency red flags, urgency level, and the right specialist department.'}
            </p>
          </div>
        </div>
        {onClose && (
          <button
            type="button"
            onClick={onClose}
            aria-label="Close symptom triage"
            className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-[#5C716B] hover:bg-[#EEF3F1]"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        )}
      </div>

      <form onSubmit={handleSubmit} className="mt-5 space-y-3">
        <div className="grid grid-cols-1 sm:grid-cols-12 gap-3">
          <div className="sm:col-span-9">
            <label htmlFor="triage-symptoms" className="block text-xs font-medium text-[#4A615B] mb-1">
              {language === 'bn' ? 'আপনার লক্ষণসমূহ' : 'Describe symptoms'}
            </label>
            <textarea
              id="triage-symptoms"
              rows={2}
              value={symptoms}
              onChange={(e) => setSymptoms(e.target.value)}
              placeholder={
                language === 'bn'
                  ? 'যেমন: ২ দিন ধরে জ্বর, মাথা ব্যথা ও গলা ব্যথা…'
                  : 'e.g., Persistent dry cough and mild wheezing at night for a week…'
              }
              className="w-full rounded-lg border border-[#CED9D5] bg-white px-3.5 py-2.5 text-sm text-[#0E1F1B] placeholder:text-[#8A9D97] focus:border-[#0B6E5B]"
            />
          </div>
          <div className="sm:col-span-3">
            <label htmlFor="triage-age" className="block text-xs font-medium text-[#4A615B] mb-1">
              {language === 'bn' ? 'বয়স (ঐচ্ছিক)' : 'Age (optional)'}
            </label>
            <input
              id="triage-age"
              type="text"
              inputMode="numeric"
              value={age}
              onChange={(e) => setAge(e.target.value)}
              placeholder="e.g. 34"
              className="w-full min-h-[42px] rounded-lg border border-[#CED9D5] bg-white px-3.5 text-sm text-[#0E1F1B] placeholder:text-[#8A9D97] focus:border-[#0B6E5B]"
            />
            <button
              type="submit"
              disabled={loading}
              className="mt-2 w-full inline-flex min-h-[40px] items-center justify-center gap-2 rounded-lg bg-[#0B6E5B] px-4 text-xs font-semibold text-white hover:bg-[#085748] disabled:opacity-60"
            >
              {loading && <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />}
              {language === 'bn' ? 'যাচাই করুন' : 'Check Department'}
            </button>
          </div>
        </div>

        <div className="flex flex-wrap gap-1.5">
          {examples.map((ex) => (
            <button
              key={ex}
              type="button"
              onClick={() => setSymptoms(ex)}
              className="rounded-md bg-[#F3F6F4] px-2.5 py-1 text-[11px] font-medium text-[#4A615B] hover:bg-[#E6F4F0] hover:text-[#0B6E5B] transition-colors"
            >
              {ex}
            </button>
          ))}
        </div>
      </form>

      {error && (
        <div className="mt-4 flex items-start gap-2 rounded-lg border border-[#EBD5D5] bg-[#FDF9F9] px-3.5 py-2.5 text-xs text-[#B91C1C]">
          <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5" aria-hidden="true" />
          <span>{error}</span>
        </div>
      )}

      {result && (
        <div className="mt-5 space-y-4 border-t border-[#EEF2F0] pt-5">
          {isRedFlag && (
            <div className="rounded-lg border border-[#DC2626]/30 bg-[#FEF2F2] p-3.5 flex items-start gap-2.5">
              <AlertTriangle className="h-5 w-5 text-[#B91C1C] shrink-0 mt-0.5" aria-hidden="true" />
              <div className="text-xs sm:text-sm text-[#7F1D1D]">
                <p className="font-semibold">
                  {language === 'bn'
                    ? 'সম্ভাব্য জরুরি লক্ষণ শনাক্ত হয়েছে — অবিলম্বে হাসপাতালে যান বা ১৬৭৮৯ / ৯৯৯-এ কল করুন।'
                    : 'Possible emergency red flag detected — seek immediate ER care or call 16789 / 999.'}
                </p>
                <p className="mt-0.5 text-xs opacity-90 tabular-nums">
                  Red-flag probability: {Math.round(result.redFlag.probability * 100)}%
                </p>
              </div>
            </div>
          )}

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {/* Recommended specialty */}
            <div className="rounded-lg border border-[#DDE5E2] bg-[#F8FAF9] p-4 flex flex-col justify-between">
              <div>
                <p className="text-[11px] font-medium text-[#5C716B]">
                  {language === 'bn' ? 'প্রস্তাবিত বিভাগ' : 'Recommended Specialty'}
                </p>
                <p className="mt-1 font-display text-lg font-bold text-[#0E1F1B]">
                  {result.specialty.selected}
                </p>
                <p className="mt-0.5 text-xs text-[#4A615B] tabular-nums">
                  Confidence: {Math.round(result.specialty.confidence * 100)}%
                </p>
                <div className="mt-3 space-y-1">
                  {result.specialty.topAlternatives.slice(0, 3).map((alt) => (
                    <div key={alt.name} className="flex items-center justify-between text-[11px] text-[#5C716B]">
                      <span className="truncate pr-2">{alt.name}</span>
                      <span className="tabular-nums font-medium">{Math.round(alt.probability * 100)}%</span>
                    </div>
                  ))}
                </div>
              </div>
              <button
                type="button"
                onClick={() => onSelectSpecialty(result.specialty.selected)}
                className="mt-4 inline-flex min-h-[36px] items-center justify-center gap-1.5 rounded-lg bg-[#0B6E5B] px-3 text-xs font-semibold text-white hover:bg-[#085748]"
              >
                {language === 'bn'
                  ? 'এই বিভাগের ডাক্তার দেখুন'
                  : `View ${result.specialty.selected} doctors`}
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </div>

            {/* Urgency rubric score */}
            <div className="rounded-lg border border-[#DDE5E2] bg-[#F8FAF9] p-4">
              <p className="text-[11px] font-medium text-[#5C716B]">
                {language === 'bn' ? 'গুরুত্বের মাত্রা' : 'Urgency Score'}
              </p>
              <p className={`mt-1 font-display text-lg font-bold ${urgencyMeta.color}`}>
                {language === 'bn' ? urgencyMeta.labelBn : urgencyMeta.label}
              </p>
              <p className="mt-0.5 text-xs text-[#4A615B] tabular-nums">
                {result.urgency.score.toFixed(2)} / {result.urgency.maxScore}
              </p>
              <div className="mt-3 h-2 w-full overflow-hidden rounded-full bg-[#DCE5E1]">
                <div
                  className={`h-full rounded-full transition-all ${urgencyMeta.bar}`}
                  style={{ width: `${Math.max(8, Math.round(result.urgency.normalized * 100))}%` }}
                />
              </div>
              <div className="mt-2 flex justify-between text-[10px] text-[#5C716B]">
                <span>Routine</span>
                <span>Urgent</span>
                <span>ER</span>
              </div>
            </div>

            {/* Consultation mode & red-flag summary */}
            <div className="rounded-lg border border-[#DDE5E2] bg-[#F8FAF9] p-4 space-y-3">
              <div>
                <p className="text-[11px] font-medium text-[#5C716B]">
                  {language === 'bn' ? 'ভিডিও পরামর্শের উপযোগিতা' : 'Video Consult Suitability'}
                </p>
                <p className="mt-1 inline-flex items-center gap-1.5 text-sm font-bold text-[#0E1F1B]">
                  <Video className="h-4 w-4 text-[#0B6E5B]" aria-hidden="true" />
                  {videoYes
                    ? language === 'bn'
                      ? 'প্রথমে ভিডিওতে কথা বলা যাবে'
                      : 'Suitable for initial video consult'
                    : language === 'bn'
                    ? 'সরাসরি চেম্বার/হাসপাতাল ভালো'
                    : 'In-person visit recommended'}
                </p>
                <p className="mt-0.5 text-xs text-[#5C716B] tabular-nums">
                  {Math.round(result.videoSuitable.probability * 100)}% likelihood
                </p>
              </div>
              <div className="border-t border-[#E3EAE7] pt-2.5 flex items-center gap-1.5 text-xs text-[#4A615B] tabular-nums">
                {isRedFlag ? (
                  <AlertTriangle className="h-3.5 w-3.5 text-[#B91C1C]" aria-hidden="true" />
                ) : (
                  <CheckCircle2 className="h-3.5 w-3.5 text-[#0B6E5B]" aria-hidden="true" />
                )}
                <span>
                  Red-flag signal: {Math.round(result.redFlag.probability * 100)}%
                </span>
              </div>
            </div>
          </div>

          <p className="text-[11px] text-[#5C716B]">
            {language === 'bn'
              ? 'সতর্কতা: এটি শুধুমাত্র প্রাথমিক দিকনির্দেশনার জন্য — চিকিৎসা নির্ণয় নয়। গুরুতর অবস্থায় সরাসরি চিকিৎসকের পরামর্শ নিন।'
              : 'Informational routing tool only — not a medical diagnosis. Always consult a qualified physician.'}
          </p>
        </div>
      )}
    </section>
  );
}
