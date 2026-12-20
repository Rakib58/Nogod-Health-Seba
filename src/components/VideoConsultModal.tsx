import {
  MessageSquare,
  Mic,
  MicOff,
  PhoneOff,
  Send,
  User,
  Video,
  VideoOff,
  X,
} from 'lucide-react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { DOCTORS } from '../data/catalog';
import type { Appointment, Language } from '../types';

interface ChatMessage {
  id: string;
  sender: 'doctor' | 'patient';
  text: string;
  time: string;
}

interface VideoConsultModalProps {
  appointment: Appointment | null;
  language: Language;
  onClose: () => void;
}

const SIMULATED_REPLIES_EN = [
  'Thank you for sharing that. Have you noticed how long this symptom has been present?',
  'Understood — I have noted this in your consultation notes. Please keep any recent lab reports ready to mention.',
  'That is helpful context. I will review your medication options and follow-up timeline carefully.',
  'Noted. If anything feels urgent or worsens rapidly before our next check-in, please visit an emergency room or call 16789.',
];

const SIMULATED_REPLIES_BN = [
  'জানানোর জন্য ধন্যবাদ। এই লক্ষণটি কতদিন ধরে হচ্ছে অনুগ্রহ করে বলবেন কি?',
  'বুঝেছি — আমি এটি আপনার পরামর্শের নোটে লিখে রেখেছি। সাম্প্রতিক কোনো রিপোর্ট থাকলে সাথে রাখুন।',
  'ধন্যবাদ, তথ্যটি গুরুত্বপূর্ণ। আমি আপনার ওষুধ ও পরবর্তী ফলো-আপের সময়সূচি যাচাই করে নিচ্ছি।',
  'নোট করা হলো। কোনো সমস্যা হঠাৎ বেড়ে গেলে দেরি না করে হাসপাতালে যান অথবা ১৬৭৮৯ নম্বরে কল করুন।',
];

const QUICK_MESSAGES_EN = [
  'Can I take my current medicine?',
  'Do I need any lab tests?',
  'When should I follow up?',
];

const QUICK_MESSAGES_BN = [
  'আমি কি আগের ওষুধ চালিয়ে যাবো?',
  'কোনো ল্যাব টেস্ট করাতে হবে কি?',
  'কবে আবার ফলো-আপ করবো?',
];

function formatTimeNow(): string {
  return new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}

function formatCallDuration(seconds: number): string {
  const mins = Math.floor(seconds / 60);
  const secs = seconds % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

function getInitials(name: string): string {
  return name
    .replace(/^(Dr\.|Prof\.|Assoc\.|Asst\.)\s*/i, '')
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? '')
    .join('') || 'PT';
}

export function VideoConsultModal({
  appointment,
  language,
  onClose,
}: VideoConsultModalProps) {
  const [micMuted, setMicMuted] = useState(false);
  const [cameraOn, setCameraOn] = useState(true);
  const [mediaNotice, setMediaNotice] = useState<string | null>(null);
  const [hasLiveVideo, setHasLiveVideo] = useState(false);
  const [chatOpen, setChatOpen] = useState(true);
  const [unreadCount, setUnreadCount] = useState(0);
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [draftMessage, setDraftMessage] = useState('');
  const [messages, setMessages] = useState<ChatMessage[]>([]);

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const replyIndexRef = useRef(0);
  const replyTimerRef = useRef<number | null>(null);
  const chatEndRef = useRef<HTMLDivElement | null>(null);

  const matchedDoctor = useMemo(
    () => (appointment ? DOCTORS.find((d) => d.id === appointment.doctorId) : undefined),
    [appointment]
  );

  const stopMediaTracks = useCallback(() => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
    setHasLiveVideo(false);
  }, []);

  const handleClose = useCallback(() => {
    if (replyTimerRef.current !== null) {
      window.clearTimeout(replyTimerRef.current);
      replyTimerRef.current = null;
    }
    stopMediaTracks();
    onClose();
  }, [onClose, stopMediaTracks]);

  // Initialize chat & timer when modal opens for an appointment
  useEffect(() => {
    if (!appointment) return;

    replyIndexRef.current = 0;
    setMicMuted(false);
    setCameraOn(true);
    setMediaNotice(null);
    setChatOpen(true);
    setUnreadCount(0);
    setElapsedSeconds(0);
    setDraftMessage('');

    const greeting =
      language === 'bn'
        ? `আসসালামু আলাইকুম ${appointment.patientName}, আমি ${appointment.doctorName}। আপনার ${appointment.symptoms ? `"${appointment.symptoms}" সংক্রান্ত ` : ''}সমস্যার বিষয়ে বলুন — আমি শুনছি।`
        : `Hello ${appointment.patientName}, I am ${appointment.doctorName}. ${
            appointment.symptoms
              ? `I see your note about "${appointment.symptoms}". `
              : ''
          }How are you feeling right now?`;

    setMessages([
      {
        id: `init-${appointment.id}`,
        sender: 'doctor',
        text: greeting,
        time: formatTimeNow(),
      },
    ]);

    const timer = window.setInterval(() => {
      setElapsedSeconds((s) => s + 1);
    }, 1000);

    return () => {
      window.clearInterval(timer);
      if (replyTimerRef.current !== null) {
        window.clearTimeout(replyTimerRef.current);
        replyTimerRef.current = null;
      }
    };
  }, [appointment, language]);

  // Request optional local camera & mic preview for the simulated self-view
  useEffect(() => {
    if (!appointment) {
      stopMediaTracks();
      return;
    }

    let cancelled = false;

    const initMedia = async () => {
      if (!navigator.mediaDevices?.getUserMedia) {
        if (!cancelled) {
          setMediaNotice(
            language === 'bn'
              ? 'এই ব্রাউজারে ক্যামেরা প্রিভিউ উপলব্ধ নেই'
              : 'Camera preview unavailable in this browser'
          );
          setCameraOn(false);
        }
        return;
      }

      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: 'user' },
          audio: true,
        });
        if (cancelled) {
          stream.getTracks().forEach((t) => t.stop());
          return;
        }
        streamRef.current = stream;
        const hasVideoTrack = stream.getVideoTracks().length > 0;
        setHasLiveVideo(hasVideoTrack);
        setCameraOn(hasVideoTrack);
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          void videoRef.current.play().catch(() => undefined);
        }
      } catch {
        if (!cancelled) {
          setMediaNotice(
            language === 'bn'
              ? 'ক্যামেরা/মাইক অনুমতি পাওয়া যায়নি — সিমুলেটেড মোড চালু আছে'
              : 'Camera/mic permission denied — continuing in preview mode'
          );
          setHasLiveVideo(false);
          setCameraOn(false);
        }
      }
    };

    void initMedia();

    return () => {
      cancelled = true;
      stopMediaTracks();
    };
  }, [appointment, language, stopMediaTracks]);

  // Sync camera track enabled state
  useEffect(() => {
    if (!streamRef.current) return;
    streamRef.current.getVideoTracks().forEach((track) => {
      track.enabled = cameraOn;
    });
  }, [cameraOn]);

  // Sync audio track enabled state
  useEffect(() => {
    if (!streamRef.current) return;
    streamRef.current.getAudioTracks().forEach((track) => {
      track.enabled = !micMuted;
    });
  }, [micMuted]);

  // Scroll chat to newest message
  useEffect(() => {
    if (chatOpen) {
      chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
      setUnreadCount(0);
    }
  }, [messages, chatOpen]);

  const sendMessage = (rawText: string) => {
    const text = rawText.trim();
    if (!text || !appointment) return;

    const patientMsg: ChatMessage = {
      id: `p-${Date.now()}`,
      sender: 'patient',
      text,
      time: formatTimeNow(),
    };
    setMessages((prev) => [...prev, patientMsg]);
    setDraftMessage('');

    const pool = language === 'bn' ? SIMULATED_REPLIES_BN : SIMULATED_REPLIES_EN;
    const replyText = pool[replyIndexRef.current % pool.length];
    replyIndexRef.current += 1;

    if (replyTimerRef.current !== null) {
      window.clearTimeout(replyTimerRef.current);
    }
    replyTimerRef.current = window.setTimeout(() => {
      replyTimerRef.current = null;
      setMessages((prev) => [
        ...prev,
        {
          id: `d-${Date.now()}`,
          sender: 'doctor',
          text: replyText,
          time: formatTimeNow(),
        },
      ]);
      if (!chatOpen) {
        setUnreadCount((c) => c + 1);
      }
    }, 900);
  };

  if (!appointment) return null;

  const quickMessages = language === 'bn' ? QUICK_MESSAGES_BN : QUICK_MESSAGES_EN;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-2 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="video-consult-title"
    >
      <div className="flex h-[92vh] sm:h-[640px] max-h-[92vh] w-full max-w-5xl flex-col overflow-hidden rounded-2xl border border-[#243B35] bg-[#0C1815] shadow-2xl">
        {/* Top bar */}
        <div className="flex items-center justify-between gap-3 border-b border-white/10 bg-[#0F201C] px-4 sm:px-5 py-3 text-white">
          <div className="min-w-0">
            <div className="flex items-center gap-2 text-xs text-white/75 tabular-nums">
              <span className="font-semibold text-[#5EEAD4]">
                {language === 'bn' ? 'সিমুলেটেড ভিডিও পরামর্শ' : 'Simulated Video Consult'}
              </span>
              <span aria-hidden="true">·</span>
              <span>{appointment.reference}</span>
              <span aria-hidden="true">·</span>
              <span className="font-mono text-white/90">{formatCallDuration(elapsedSeconds)}</span>
            </div>
            <h2 id="video-consult-title" className="truncate font-display text-sm sm:text-base font-bold text-white">
              {appointment.doctorName} · {appointment.specialty}
            </h2>
          </div>

          <button
            type="button"
            onClick={handleClose}
            aria-label="Close consultation modal"
            className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-white/70 hover:bg-white/10 hover:text-white"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        {/* Main stage + chat sidebar */}
        <div className="flex flex-1 min-h-0 flex-col lg:flex-row">
          {/* Video stage */}
          <div className="relative flex flex-1 flex-col min-h-[260px] bg-[#0C1815]">
            <div className="relative flex-1 flex items-center justify-center p-6 overflow-hidden">
              {/* Simulated doctor video card */}
              <div className="flex flex-col items-center text-center max-w-sm">
                <div className="h-28 w-28 sm:h-36 sm:w-36 overflow-hidden rounded-2xl border-2 border-[#0B6E5B]/60 bg-[#15312B] shadow-lg">
                  {matchedDoctor?.avatar ? (
                    <img
                      src={matchedDoctor.avatar}
                      alt={appointment.doctorName}
                      referrerPolicy="no-referrer"
                      className="h-full w-full object-cover object-top"
                    />
                  ) : (
                    <div className="flex h-full w-full items-center justify-center font-display text-3xl sm:text-4xl font-bold text-[#5EEAD4]">
                      {matchedDoctor?.initials ?? getInitials(appointment.doctorName)}
                    </div>
                  )}
                </div>

                <p className="mt-4 font-display text-lg font-bold text-white">
                  {appointment.doctorName}
                </p>
                <p className="text-xs text-white/70">
                  {appointment.specialty} · {appointment.hospital}
                </p>
                <p className="mt-2 text-xs text-[#5EEAD4]">
                  {language === 'bn'
                    ? 'সংযুক্ত (সিমুলেটেড কল)'
                    : 'Connected (Simulated demo room)'}
                </p>

                {mediaNotice && (
                  <p className="mt-3 rounded-lg bg-white/10 px-3 py-1.5 text-[11px] text-white/80">
                    {mediaNotice}
                  </p>
                )}
              </div>

              {/* Patient self-view PiP */}
              <div className="absolute bottom-4 right-4 h-24 w-32 sm:h-28 sm:w-40 overflow-hidden rounded-xl border border-white/20 bg-[#142723] shadow-lg">
                <video
                  ref={videoRef}
                  autoPlay
                  playsInline
                  muted
                  className={`h-full w-full object-cover scale-x-[-1] ${
                    hasLiveVideo && cameraOn ? 'block' : 'hidden'
                  }`}
                />
                {(!hasLiveVideo || !cameraOn) && (
                  <div className="flex h-full w-full flex-col items-center justify-center text-white/75">
                    <User className="h-6 w-6 text-white/50" aria-hidden="true" />
                    <span className="mt-1 text-[10px] font-medium">
                      {cameraOn ? 'No camera' : 'Camera off'}
                    </span>
                  </div>
                )}
                <div className="absolute bottom-1.5 left-1.5 right-1.5 flex items-center justify-between text-[10px] text-white/90">
                  <span className="rounded bg-black/55 px-1.5 py-0.5 truncate max-w-[90px]">
                    {language === 'bn' ? 'আপনি' : 'You'}
                  </span>
                  {micMuted && (
                    <span className="rounded bg-[#B91C1C] p-0.5" title="Muted">
                      <MicOff className="h-2.5 w-2.5" aria-hidden="true" />
                    </span>
                  )}
                </div>
              </div>
            </div>

            {/* Bottom call controls */}
            <div className="flex items-center justify-center gap-3 border-t border-white/10 bg-[#0F201C] px-4 py-3.5">
              <button
                type="button"
                onClick={() => setMicMuted((m) => !m)}
                aria-label={micMuted ? 'Unmute microphone' : 'Mute microphone'}
                aria-pressed={micMuted}
                className={`inline-flex h-11 w-11 items-center justify-center rounded-full transition-colors ${
                  micMuted
                    ? 'bg-[#B91C1C] text-white hover:bg-[#991B1B]'
                    : 'bg-white/12 text-white hover:bg-white/20'
                }`}
              >
                {micMuted ? <MicOff className="h-5 w-5" /> : <Mic className="h-5 w-5" />}
              </button>

              <button
                type="button"
                onClick={() => setCameraOn((c) => !c)}
                aria-label={cameraOn ? 'Turn camera off' : 'Turn camera on'}
                aria-pressed={!cameraOn}
                className={`inline-flex h-11 w-11 items-center justify-center rounded-full transition-colors ${
                  !cameraOn
                    ? 'bg-[#B91C1C] text-white hover:bg-[#991B1B]'
                    : 'bg-white/12 text-white hover:bg-white/20'
                }`}
              >
                {cameraOn ? <Video className="h-5 w-5" /> : <VideoOff className="h-5 w-5" />}
              </button>

              <button
                type="button"
                onClick={() => {
                  setChatOpen((o) => !o);
                  setUnreadCount(0);
                }}
                aria-label="Toggle live chat"
                aria-pressed={chatOpen}
                className={`relative inline-flex h-11 w-11 items-center justify-center rounded-full transition-colors ${
                  chatOpen
                    ? 'bg-[#0B6E5B] text-white hover:bg-[#085748]'
                    : 'bg-white/12 text-white hover:bg-white/20'
                }`}
              >
                <MessageSquare className="h-5 w-5" />
                {unreadCount > 0 && !chatOpen && (
                  <span className="absolute -top-1 -right-1 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-[#B91C1C] px-1 text-[10px] font-bold text-white tabular-nums">
                    {unreadCount}
                  </span>
                )}
              </button>

              <button
                type="button"
                onClick={handleClose}
                aria-label="End consultation"
                className="inline-flex h-11 items-center gap-2 rounded-full bg-[#B91C1C] px-5 text-xs font-semibold text-white hover:bg-[#991B1B] transition-colors"
              >
                <PhoneOff className="h-4 w-4" aria-hidden="true" />
                <span>{language === 'bn' ? 'কল কাটুন' : 'End Call'}</span>
              </button>
            </div>
          </div>

          {/* Live chat sidebar */}
          {chatOpen && (
            <aside className="flex h-[260px] lg:h-auto w-full lg:w-80 shrink-0 flex-col border-t lg:border-t-0 lg:border-l border-[#DDE5E2] bg-white">
              <div className="flex items-center justify-between border-b border-[#EEF2F0] px-4 py-3">
                <div>
                  <p className="font-display text-sm font-bold text-[#0E1F1B]">
                    {language === 'bn' ? 'লাইভ চ্যাট' : 'Consultation Chat'}
                  </p>
                  <p className="text-[11px] text-[#5C716B]">
                    {language === 'bn'
                      ? 'শুধু এই সিমুলেটেড সেশনে সংরক্ষিত'
                      : 'Local simulated messages'}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setChatOpen(false)}
                  aria-label="Hide chat panel"
                  className="inline-flex h-7 w-7 items-center justify-center rounded-md text-[#5C716B] hover:bg-[#EEF3F1]"
                >
                  <X className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>

              <div className="flex-1 overflow-y-auto p-3.5 space-y-2.5 bg-[#F8FAF9]">
                {messages.map((msg) => (
                  <div
                    key={msg.id}
                    className={`flex flex-col ${
                      msg.sender === 'patient' ? 'items-end' : 'items-start'
                    }`}
                  >
                    <div
                      className={`max-w-[85%] rounded-xl px-3 py-2 text-xs leading-relaxed ${
                        msg.sender === 'patient'
                          ? 'bg-[#0B6E5B] text-white'
                          : 'border border-[#DDE5E2] bg-white text-[#0E1F1B]'
                      }`}
                    >
                      {msg.text}
                    </div>
                    <span className="mt-0.5 text-[10px] text-[#6B8079] tabular-nums">
                      {msg.sender === 'patient'
                        ? language === 'bn'
                          ? 'আপনি'
                          : 'You'
                        : appointment.doctorName.split(' ').slice(0, 2).join(' ')}{' '}
                      · {msg.time}
                    </span>
                  </div>
                ))}
                <div ref={chatEndRef} />
              </div>

              <div className="border-t border-[#EEF2F0] bg-white p-3 space-y-2">
                <div className="flex gap-1.5 overflow-x-auto pb-0.5">
                  {quickMessages.map((q) => (
                    <button
                      key={q}
                      type="button"
                      onClick={() => sendMessage(q)}
                      className="shrink-0 rounded-md bg-[#F3F6F4] px-2.5 py-1 text-[10px] font-medium text-[#4A615B] hover:bg-[#E6F4F0] hover:text-[#0B6E5B] whitespace-nowrap"
                    >
                      {q}
                    </button>
                  ))}
                </div>

                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    sendMessage(draftMessage);
                  }}
                  className="flex items-center gap-2"
                >
                  <input
                    type="text"
                    value={draftMessage}
                    onChange={(e) => setDraftMessage(e.target.value)}
                    placeholder={
                      language === 'bn' ? 'বার্তা লিখুন…' : 'Type a message…'
                    }
                    className="flex-1 min-h-[38px] rounded-lg border border-[#CED9D5] bg-white px-3 text-xs text-[#0E1F1B] placeholder:text-[#8A9D97] focus:border-[#0B6E5B]"
                  />
                  <button
                    type="submit"
                    disabled={!draftMessage.trim()}
                    aria-label="Send message"
                    className="inline-flex h-[38px] w-[38px] shrink-0 items-center justify-center rounded-lg bg-[#0B6E5B] text-white hover:bg-[#085748] disabled:opacity-45"
                  >
                    <Send className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                </form>
              </div>
            </aside>
          )}
        </div>
      </div>
    </div>
  );
}
