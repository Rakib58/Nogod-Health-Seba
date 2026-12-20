import {
  AlertTriangle,
  Camera,
  Check,
  Loader2,
  Minus,
  Plus,
  RotateCcw,
  ScanLine,
  ShoppingBag,
  Upload,
  X,
} from 'lucide-react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { MEDICINES } from '../data/catalog';
import type { Language } from '../types';
import { formatBDT } from '../utils/storage';

interface ScannedLineItem {
  writtenName: string;
  genericGuess: string;
  strength: string;
  dosageInstruction: string;
  duration: string;
  quantitySuggested: number;
  confidence: 'high' | 'medium' | 'low';
  matchedMedicineId: string | null;
  matchedReason: string;
}

interface OcrResponse {
  doctorName: string;
  patientName: string;
  prescriptionDate: string;
  items: ScannedLineItem[];
  warnings: string[];
}

interface ReviewItem extends ScannedLineItem {
  rowId: string;
  selected: boolean;
  selectedMedicineId: string;
  quantity: number;
}

interface PrescriptionScannerModalProps {
  open: boolean;
  language: Language;
  onClose: () => void;
  onAddScannedItems: (
    items: { medicineId: string; quantity: number }[],
    meta: { fileName: string; note: string }
  ) => void;
}

async function compressImageToJpeg(source: Blob | File): Promise<{
  base64: string;
  mimeType: 'image/jpeg';
  previewUrl: string;
}> {
  const objectUrl = URL.createObjectURL(source);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error('Could not decode image file.'));
      el.src = objectUrl;
    });

    const maxEdge = 1600;
    let width = img.naturalWidth || img.width;
    let height = img.naturalHeight || img.height;
    if (width > maxEdge || height > maxEdge) {
      const scale = maxEdge / Math.max(width, height);
      width = Math.round(width * scale);
      height = Math.round(height * scale);
    }

    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Image processing unavailable in this browser.');
    ctx.drawImage(img, 0, 0, width, height);

    const dataUrl = canvas.toDataURL('image/jpeg', 0.86);
    const base64 = dataUrl.split(',')[1] ?? '';
    return { base64, mimeType: 'image/jpeg', previewUrl: dataUrl };
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}

export function PrescriptionScannerModal({
  open,
  language,
  onClose,
  onAddScannedItems,
}: PrescriptionScannerModalProps) {
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [fileName, setFileName] = useState('');
  const [scanning, setScanning] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<OcrResponse | null>(null);
  const [reviewItems, setReviewItems] = useState<ReviewItem[]>([]);

  // Live camera capture state
  const [cameraActive, setCameraActive] = useState(false);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const uploadInputRef = useRef<HTMLInputElement | null>(null);
  const mobileCameraRef = useRef<HTMLInputElement | null>(null);

  const medicineById = useMemo(() => {
    const map: Record<string, (typeof MEDICINES)[number]> = {};
    for (const m of MEDICINES) map[m.id] = m;
    return map;
  }, []);

  const stopCamera = useCallback(() => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
    setCameraActive(false);
  }, []);

  const resetAll = useCallback(() => {
    stopCamera();
    setPreviewUrl(null);
    setFileName('');
    setScanning(false);
    setError(null);
    setResult(null);
    setReviewItems([]);
  }, [stopCamera]);

  useEffect(() => {
    if (!open) {
      resetAll();
    }
  }, [open, resetAll]);

  useEffect(() => {
    return () => {
      stopCamera();
    };
  }, [stopCamera]);

  const runOcr = async (blob: Blob, label: string) => {
    stopCamera();
    setError(null);
    setResult(null);
    setReviewItems([]);
    setScanning(true);
    setFileName(label);

    try {
      const { base64, mimeType, previewUrl: url } = await compressImageToJpeg(blob);
      setPreviewUrl(url);

      const res = await fetch('/api/prescription-ocr', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ imageBase64: base64, mimeType }),
      });

      const data = await res.json();
      if (!res.ok) {
        setError(data?.error || `Scan failed (${res.status}).`);
        return;
      }

      const ocr = data as OcrResponse;
      setResult(ocr);
      setReviewItems(
        ocr.items.map((item, idx) => ({
          ...item,
          rowId: `rx-${idx}-${item.writtenName}`,
          selected: Boolean(item.matchedMedicineId),
          selectedMedicineId: item.matchedMedicineId ?? '',
          quantity: item.quantitySuggested || 1,
        }))
      );
    } catch (err: unknown) {
      setError(
        err instanceof Error
          ? err.message
          : 'Unable to scan prescription right now. Please try a clearer photo.'
      );
    } finally {
      setScanning(false);
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      setError('Please select a JPG, PNG, or WebP image file.');
      return;
    }
    void runOcr(file, file.name);
  };

  const startCamera = async () => {
    setError(null);
    if (!navigator.mediaDevices?.getUserMedia) {
      mobileCameraRef.current?.click();
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: { ideal: 'environment' } },
      });
      streamRef.current = stream;
      setCameraActive(true);
      requestAnimationFrame(() => {
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          void videoRef.current.play().catch(() => undefined);
        }
      });
    } catch {
      // Fallback to native file camera input if webcam permission fails/unavailable
      mobileCameraRef.current?.click();
    }
  };

  const captureFrame = () => {
    const video = videoRef.current;
    if (!video || video.videoWidth === 0) return;
    const canvas = document.createElement('canvas');
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
    canvas.toBlob(
      (blob) => {
        if (blob) {
          void runOcr(blob, `prescription-${Date.now()}.jpg`);
        }
      },
      'image/jpeg',
      0.9
    );
  };

  const updateRow = (rowId: string, patch: Partial<ReviewItem>) => {
    setReviewItems((prev) =>
      prev.map((row) => (row.rowId === rowId ? { ...row, ...patch } : row))
    );
  };

  const selectedReadyItems = reviewItems.filter(
    (r) => r.selected && r.selectedMedicineId && medicineById[r.selectedMedicineId]
  );

  const selectedTotal = selectedReadyItems.reduce((sum, r) => {
    const med = medicineById[r.selectedMedicineId];
    return sum + (med ? med.price * r.quantity : 0);
  }, 0);

  const handleConfirmAdd = () => {
    if (selectedReadyItems.length === 0) return;

    const noteParts: string[] = [];
    if (result?.doctorName) noteParts.push(`Dr: ${result.doctorName}`);
    if (result?.prescriptionDate) noteParts.push(`Date: ${result.prescriptionDate}`);
    const unmatchedNames = reviewItems
      .filter((r) => !r.selectedMedicineId)
      .map((r) => `${r.writtenName}${r.strength ? ` ${r.strength}` : ''}`);
    if (unmatchedNames.length > 0) {
      noteParts.push(`Not matched in catalog: ${unmatchedNames.join(', ')}`);
    }

    onAddScannedItems(
      selectedReadyItems.map((r) => ({
        medicineId: r.selectedMedicineId,
        quantity: r.quantity,
      })),
      {
        fileName: fileName || 'scanned-prescription.jpg',
        note: noteParts.join(' · '),
      }
    );
    onClose();
  };

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="rx-scanner-title"
    >
      <div className="flex max-h-[90vh] w-full max-w-3xl flex-col rounded-2xl border border-[#DDE5E2] bg-white shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="flex items-start justify-between gap-4 border-b border-[#EEF2F0] px-6 py-4">
          <div className="flex items-start gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-[#E6F4F0] text-[#0B6E5B]">
              <ScanLine className="h-5 w-5" aria-hidden="true" />
            </div>
            <div>
              <h2 id="rx-scanner-title" className="font-display text-lg font-bold text-[#0E1F1B]">
                {language === 'bn' ? 'প্রেসক্রিপশন স্ক্যানার' : 'Scan Doctor Prescription'}
              </h2>
              <p className="text-xs text-[#4A615B]">
                {language === 'bn'
                  ? 'হাতে লেখা প্রেসক্রিপশনের ছবি তুলে সরাসরি ওষুধ কার্টে যোগ করুন।'
                  : 'Take a photo or upload a handwritten prescription to match medicines and add them to your cart.'}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close prescription scanner"
            className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-[#5C716B] hover:bg-[#EEF3F1]"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-6 space-y-5">
          {!previewUrl && !cameraActive && (
            <div className="rounded-xl border border-dashed border-[#B7CBC4] bg-[#F8FAF9] p-8 text-center">
              <ScanLine className="mx-auto h-9 w-9 text-[#0B6E5B]" aria-hidden="true" />
              <h3 className="mt-3 font-display text-base font-bold text-[#0E1F1B]">
                {language === 'bn'
                  ? 'প্রেসক্রিপশনের পরিষ্কার ছবি নিন'
                  : 'Capture a clear, well-lit photo'}
              </h3>
              <p className="mx-auto mt-1 max-w-md text-xs leading-relaxed text-[#4A615B]">
                {language === 'bn'
                  ? 'সম্পূর্ণ Rx তালিকা যেন ফ্রেমে স্পষ্টভাবে আসে। JPG, PNG বা WebP ফাইল সমর্থিত।'
                  : 'Keep the medicine names and strengths flat and in focus. Supports English, Bangla, and common shorthand (Tab., Cap., 1+0+1).'}
              </p>

              <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
                <button
                  type="button"
                  onClick={() => void startCamera()}
                  className="inline-flex min-h-[42px] items-center gap-2 rounded-lg bg-[#0B6E5B] px-5 text-xs font-semibold text-white hover:bg-[#085748]"
                >
                  <Camera className="h-4 w-4" aria-hidden="true" />
                  {language === 'bn' ? 'ক্যামেরায় ছবি তুলুন' : 'Take Photo'}
                </button>

                <button
                  type="button"
                  onClick={() => uploadInputRef.current?.click()}
                  className="inline-flex min-h-[42px] items-center gap-2 rounded-lg border border-[#CED9D5] bg-white px-5 text-xs font-semibold text-[#0E1F1B] hover:bg-[#EEF3F1]"
                >
                  <Upload className="h-4 w-4" aria-hidden="true" />
                  {language === 'bn' ? 'ছবি আপলোড করুন' : 'Upload Image'}
                </button>
              </div>

              <input
                ref={uploadInputRef}
                type="file"
                accept="image/jpeg,image/png,image/webp,image/*"
                className="hidden"
                onChange={handleFileChange}
              />
              <input
                ref={mobileCameraRef}
                type="file"
                accept="image/*"
                capture="environment"
                className="hidden"
                onChange={handleFileChange}
              />
            </div>
          )}

          {cameraActive && (
            <div className="space-y-3">
              <div className="relative overflow-hidden rounded-xl border border-[#DDE5E2] bg-black aspect-[4/3] max-h-[360px] w-full flex items-center justify-center">
                <video
                  ref={videoRef}
                  playsInline
                  muted
                  className="h-full w-full object-contain"
                />
              </div>
              <div className="flex items-center justify-center gap-3">
                <button
                  type="button"
                  onClick={stopCamera}
                  className="min-h-[40px] rounded-lg border border-[#DDE5E2] px-4 text-xs font-semibold text-[#4A615B] hover:bg-[#F3F6F4]"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={captureFrame}
                  className="inline-flex min-h-[40px] items-center gap-2 rounded-lg bg-[#0B6E5B] px-5 text-xs font-semibold text-white hover:bg-[#085748]"
                >
                  <Camera className="h-4 w-4" aria-hidden="true" />
                  Capture Prescription
                </button>
              </div>
            </div>
          )}

          {previewUrl && (
            <div className="flex flex-col sm:flex-row gap-4 rounded-xl border border-[#DDE5E2] bg-[#F8FAF9] p-3.5 items-start">
              <img
                src={previewUrl}
                alt="Scanned prescription preview"
                className="h-28 w-28 sm:h-24 sm:w-24 shrink-0 rounded-lg border border-[#DDE5E2] object-cover bg-white"
              />
              <div className="min-w-0 flex-1 space-y-1">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="text-xs font-semibold text-[#0E1F1B] truncate">{fileName}</p>
                  <button
                    type="button"
                    onClick={resetAll}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-[#0B6E5B] hover:underline"
                  >
                    <RotateCcw className="h-3 w-3" aria-hidden="true" />
                    Scan another
                  </button>
                </div>
                {scanning && (
                  <p className="inline-flex items-center gap-2 pt-2 text-xs font-medium text-[#0B6E5B]">
                    <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                    {language === 'bn'
                      ? 'হাতে লেখা প্রেসক্রিপশন পড়া ও ওষুধ মিলানো হচ্ছে…'
                      : 'Reading handwriting and matching medicines in our catalog…'}
                  </p>
                )}
                {result && (
                  <div className="pt-1 text-xs text-[#4A615B] space-y-0.5">
                    {(result.doctorName || result.prescriptionDate) && (
                      <p>
                        {result.doctorName ? `Doctor: ${result.doctorName}` : ''}
                        {result.doctorName && result.prescriptionDate ? ' · ' : ''}
                        {result.prescriptionDate ? `Date: ${result.prescriptionDate}` : ''}
                      </p>
                    )}
                    {result.patientName && <p>Patient: {result.patientName}</p>}
                    <p className="font-medium text-[#0E1F1B] tabular-nums">
                      Found {reviewItems.length} medicine line{reviewItems.length === 1 ? '' : 's'}
                    </p>
                  </div>
                )}
              </div>
            </div>
          )}

          {error && (
            <div className="flex items-start gap-2 rounded-lg border border-[#EBD5D5] bg-[#FDF9F9] px-3.5 py-2.5 text-xs text-[#B91C1C]">
              <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5" aria-hidden="true" />
              <span>{error}</span>
            </div>
          )}

          {result && result.warnings.length > 0 && (
            <div className="rounded-lg border border-amber-200 bg-amber-50 px-3.5 py-2.5 text-xs text-amber-900 space-y-1">
              {result.warnings.map((w, idx) => (
                <p key={idx} className="flex items-start gap-2">
                  <AlertTriangle className="h-3.5 w-3.5 shrink-0 mt-0.5 text-amber-700" aria-hidden="true" />
                  <span>{w}</span>
                </p>
              ))}
            </div>
          )}

          {result && reviewItems.length === 0 && !error && (
            <div className="rounded-xl border border-[#DDE5E2] bg-white p-6 text-center text-sm text-[#4A615B]">
              No readable medicine lines were detected in this image. Try taking a closer, brighter photo of the prescription.
            </div>
          )}

          {reviewItems.length > 0 && (
            <div className="space-y-3">
              <p className="text-xs font-semibold text-[#4A615B]">
                {language === 'bn'
                  ? 'তালিকা যাচাই করুন ও কার্টে যোগ করার জন্য টিক দিন:'
                  : 'Review matched medicines and adjust quantities before adding:'}
              </p>

              {reviewItems.map((row) => {
                const matchedMed = row.selectedMedicineId ? medicineById[row.selectedMedicineId] : null;
                return (
                  <div
                    key={row.rowId}
                    className={`rounded-xl border p-4 transition-colors ${
                      row.selected && matchedMed
                        ? 'border-[#0B6E5B]/45 bg-[#F4FAF8]/60'
                        : 'border-[#DDE5E2] bg-white'
                    }`}
                  >
                    <div className="flex items-start gap-3">
                      <button
                        type="button"
                        role="checkbox"
                        aria-checked={Boolean(row.selected && matchedMed)}
                        disabled={!matchedMed}
                        onClick={() => updateRow(row.rowId, { selected: !row.selected })}
                        className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded border transition-colors ${
                          row.selected && matchedMed
                            ? 'border-[#0B6E5B] bg-[#0B6E5B] text-white'
                            : 'border-[#B7CBC4] bg-white text-transparent disabled:opacity-40'
                        }`}
                      >
                        <Check className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>

                      <div className="min-w-0 flex-1 space-y-2.5">
                        <div className="flex flex-wrap items-start justify-between gap-2">
                          <div>
                            <p className="font-display text-sm font-bold text-[#0E1F1B]">
                              {row.writtenName}
                              {row.strength ? ` ${row.strength}` : ''}
                            </p>
                            <p className="text-xs text-[#5C716B]">
                              {[
                                row.genericGuess || null,
                                row.dosageInstruction || null,
                                row.duration || null,
                              ]
                                .filter(Boolean)
                                .join(' · ') || 'No extra dosage notes'}
                            </p>
                          </div>
                          <span
                            className={`text-[11px] font-medium ${
                              row.confidence === 'high'
                                ? 'text-[#0B6E5B]'
                                : row.confidence === 'medium'
                                ? 'text-amber-700'
                                : 'text-[#B91C1C]'
                            }`}
                          >
                            {row.confidence === 'high'
                              ? 'High match'
                              : row.confidence === 'medium'
                              ? 'Verify reading'
                              : 'Unclear handwriting'}
                          </span>
                        </div>

                        <div className="flex flex-col sm:flex-row sm:items-center gap-2.5">
                          <select
                            aria-label={`Catalog medicine for ${row.writtenName}`}
                            value={row.selectedMedicineId}
                            onChange={(e) => {
                              const nextId = e.target.value;
                              updateRow(row.rowId, {
                                selectedMedicineId: nextId,
                                selected: Boolean(nextId),
                              });
                            }}
                            className="flex-1 min-h-[38px] rounded-lg border border-[#CED9D5] bg-white px-3 text-xs font-medium text-[#0E1F1B] focus:border-[#0B6E5B]"
                          >
                            <option value="">— Not matched / Choose manually —</option>
                            {MEDICINES.map((m) => (
                              <option key={m.id} value={m.id}>
                                {m.name} ({m.generic}) · {formatBDT(m.price)}
                              </option>
                            ))}
                          </select>

                          {matchedMed && (
                            <div className="flex items-center justify-between sm:justify-end gap-3 shrink-0">
                              <div className="inline-flex items-center rounded-md border border-[#DDE5E2] bg-white">
                                <button
                                  type="button"
                                  aria-label="Decrease quantity"
                                  onClick={() =>
                                    updateRow(row.rowId, { quantity: Math.max(1, row.quantity - 1) })
                                  }
                                  className="flex h-8 w-8 items-center justify-center text-[#4A615B] hover:bg-[#F3F6F4]"
                                >
                                  <Minus className="h-3 w-3" aria-hidden="true" />
                                </button>
                                <span className="min-w-[26px] text-center text-xs font-bold tabular-nums">
                                  {row.quantity}
                                </span>
                                <button
                                  type="button"
                                  aria-label="Increase quantity"
                                  onClick={() =>
                                    updateRow(row.rowId, { quantity: Math.min(20, row.quantity + 1) })
                                  }
                                  className="flex h-8 w-8 items-center justify-center text-[#4A615B] hover:bg-[#F3F6F4]"
                                >
                                  <Plus className="h-3 w-3" aria-hidden="true" />
                                </button>
                              </div>
                              <span className="min-w-[54px] text-right text-xs font-bold text-[#0E1F1B] tabular-nums">
                                {formatBDT(matchedMed.price * row.quantity)}
                              </span>
                            </div>
                          )}
                        </div>

                        {matchedMed && (
                          <p className="text-[11px] text-[#4A615B]">
                            {matchedMed.manufacturer} · {matchedMed.packSize}
                            {matchedMed.requiresPrescription ? ' · Rx Required' : ' · OTC'}
                            {row.matchedReason ? ` · ${row.matchedReason}` : ''}
                          </p>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          <p className="text-[11px] text-[#5C716B]">
            {language === 'bn'
              ? 'সতর্কতা: অস্পষ্ট হাতের লেখা স্ক্যানে ভুল হতে পারে। অর্ডারের আগে প্রতিটি ওষুধের নাম, মাত্রা ও শক্তি মূল প্রেসক্রিপশন ও ফার্মাসিস্টের সাথে যাচাই করুন।'
              : 'Important: Automated OCR may misread unclear handwriting. Always verify medicine names, strengths, and dosages against the physical prescription and with a licensed pharmacist.'}
          </p>
        </div>

        {/* Footer */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#EEF2F0] bg-[#F8FAF9] px-6 py-4">
          <p className="text-xs text-[#4A615B] tabular-nums">
            {selectedReadyItems.length > 0
              ? `${selectedReadyItems.length} item${selectedReadyItems.length === 1 ? '' : 's'} selected · ${formatBDT(selectedTotal)}`
              : 'No items selected yet'}
          </p>
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={onClose}
              className="min-h-[40px] rounded-lg border border-[#DDE5E2] bg-white px-4 text-xs font-semibold text-[#4A615B] hover:bg-[#EEF3F1]"
            >
              Cancel
            </button>
            <button
              type="button"
              disabled={selectedReadyItems.length === 0}
              onClick={handleConfirmAdd}
              className="inline-flex min-h-[40px] items-center gap-2 rounded-lg bg-[#0B6E5B] px-5 text-xs font-semibold text-white hover:bg-[#085748] disabled:opacity-50"
            >
              <ShoppingBag className="h-3.5 w-3.5" aria-hidden="true" />
              {language === 'bn'
                ? `${selectedReadyItems.length}টি কার্টে যোগ করুন`
                : `Add ${selectedReadyItems.length} to Cart`}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
