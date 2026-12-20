import { AlertTriangle, Languages, Loader2, Mic, Square, Volume2, X } from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';
import type { Language } from '../types';

interface LiveTranslateModalProps {
  open: boolean;
  language: Language;
  onClose: () => void;
}

const TARGET_LANGUAGES = [
  { code: 'en', label: 'English', labelBn: 'ইংরেজি' },
  { code: 'bn', label: 'Bengali (বাংলা)', labelBn: 'বাংলা' },
  { code: 'hi', label: 'Hindi (हिन्दी)', labelBn: 'হিন্দি' },
  { code: 'ar', label: 'Arabic (العربية)', labelBn: 'আরবি' },
  { code: 'ur', label: 'Urdu (اردو)', labelBn: 'উর্দু' },
  { code: 'es', label: 'Spanish (Español)', labelBn: 'স্প্যানিশ' },
  { code: 'fr', label: 'French (Français)', labelBn: 'ফরাসি' },
];

const VOICE_OPTIONS = [
  { value: '', label: 'Mirror speaker voice' },
  { value: 'Kore', label: 'Kore (warm preset)' },
  { value: 'Zephyr', label: 'Zephyr (bright preset)' },
  { value: 'Puck', label: 'Puck (clear preset)' },
  { value: 'Charon', label: 'Charon (calm preset)' },
];

function float32ToBase64Pcm16(input: Float32Array): string {
  const pcm16 = new Int16Array(input.length);
  for (let i = 0; i < input.length; i++) {
    const s = Math.max(-1, Math.min(1, input[i]));
    pcm16[i] = s < 0 ? s * 0x8000 : s * 0x7fff;
  }
  const bytes = new Uint8Array(pcm16.buffer);
  let binary = '';
  const chunkSize = 0x8000;
  for (let i = 0; i < bytes.length; i += chunkSize) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunkSize));
  }
  return btoa(binary);
}

function base64Pcm16ToFloat32(base64: string): Float32Array {
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  const view = new DataView(bytes.buffer);
  const samples = Math.floor(bytes.byteLength / 2);
  const output = new Float32Array(samples);
  for (let i = 0; i < samples; i++) {
    output[i] = view.getInt16(i * 2, true) / 0x8000;
  }
  return output;
}

export function LiveTranslateModal({ open, language, onClose }: LiveTranslateModalProps) {
  const [targetLang, setTargetLang] = useState(language === 'bn' ? 'en' : 'bn');
  const [voice, setVoice] = useState('');
  const [status, setStatus] = useState<'idle' | 'connecting' | 'live' | 'error'>('idle');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [inputLines, setInputLines] = useState<string[]>([]);
  const [outputLines, setOutputLines] = useState<string[]>([]);

  const wsRef = useRef<WebSocket | null>(null);
  const inputCtxRef = useRef<AudioContext | null>(null);
  const outputCtxRef = useRef<AudioContext | null>(null);
  const processorRef = useRef<ScriptProcessorNode | null>(null);
  const sourceRef = useRef<MediaStreamAudioSourceNode | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const nextStartTimeRef = useRef<number>(0);
  const activeSourcesRef = useRef<Set<AudioBufferSourceNode>>(new Set());

  const stopPlaybackQueue = useCallback(() => {
    activeSourcesRef.current.forEach((src) => {
      try {
        src.stop();
      } catch {
        // Ignore already-stopped nodes
      }
    });
    activeSourcesRef.current.clear();
    if (outputCtxRef.current) {
      nextStartTimeRef.current = outputCtxRef.current.currentTime;
    } else {
      nextStartTimeRef.current = 0;
    }
  }, []);

  const stopSession = useCallback(() => {
    stopPlaybackQueue();

    if (processorRef.current) {
      processorRef.current.onaudioprocess = null;
      try {
        processorRef.current.disconnect();
      } catch {
        // Ignore disconnect errors
      }
      processorRef.current = null;
    }
    if (sourceRef.current) {
      try {
        sourceRef.current.disconnect();
      } catch {
        // Ignore disconnect errors
      }
      sourceRef.current = null;
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    if (inputCtxRef.current) {
      void inputCtxRef.current.close().catch(() => undefined);
      inputCtxRef.current = null;
    }
    if (outputCtxRef.current) {
      void outputCtxRef.current.close().catch(() => undefined);
      outputCtxRef.current = null;
    }
    if (wsRef.current) {
      try {
        wsRef.current.close();
      } catch {
        // Ignore close errors
      }
      wsRef.current = null;
    }

    setStatus((prev) => (prev === 'error' ? 'error' : 'idle'));
  }, [stopPlaybackQueue]);

  useEffect(() => {
    if (!open) {
      stopSession();
      setErrorMsg(null);
      setStatus('idle');
    }
  }, [open, stopSession]);

  useEffect(() => {
    return () => {
      stopSession();
    };
  }, [stopSession]);

  const scheduleAudioChunk = useCallback((base64Audio: string) => {
    const outCtx = outputCtxRef.current;
    if (!outCtx) return;

    const samples = base64Pcm16ToFloat32(base64Audio);
    if (samples.length === 0) return;

    const buffer = outCtx.createBuffer(1, samples.length, 24000);
    buffer.getChannelData(0).set(samples);

    const source = outCtx.createBufferSource();
    source.buffer = buffer;
    source.connect(outCtx.destination);

    const now = outCtx.currentTime;
    const startAt = Math.max(now + 0.02, nextStartTimeRef.current);
    nextStartTimeRef.current = startAt + buffer.duration;

    activeSourcesRef.current.add(source);
    source.onended = () => {
      activeSourcesRef.current.delete(source);
    };
    source.start(startAt);
  }, []);

  const startSession = async () => {
    stopSession();
    setErrorMsg(null);
    setInputLines([]);
    setOutputLines([]);
    setStatus('connecting');

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      streamRef.current = stream;

      const inputCtx = new AudioContext({ sampleRate: 16000 });
      const outputCtx = new AudioContext({ sampleRate: 24000 });
      inputCtxRef.current = inputCtx;
      outputCtxRef.current = outputCtx;
      nextStartTimeRef.current = outputCtx.currentTime;

      const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
      const params = new URLSearchParams({ target: targetLang });
      if (voice) params.set('voice', voice);
      const ws = new WebSocket(`${protocol}//${window.location.host}/api/ws/live-translate?${params.toString()}`);
      wsRef.current = ws;

      ws.onmessage = (event) => {
        try {
          const msg = JSON.parse(String(event.data)) as {
            ready?: boolean;
            audio?: string;
            inputTranscript?: string;
            outputTranscript?: string;
            interrupted?: boolean;
            error?: string;
            closed?: boolean;
            reason?: string;
          };

          if (msg.ready) {
            setStatus('live');
            const source = inputCtx.createMediaStreamSource(stream);
            const processor = inputCtx.createScriptProcessor(4096, 1, 1);
            sourceRef.current = source;
            processorRef.current = processor;

            processor.onaudioprocess = (audioEvent) => {
              const socket = wsRef.current;
              if (!socket || socket.readyState !== WebSocket.OPEN) return;
              const pcmBase64 = float32ToBase64Pcm16(
                audioEvent.inputBuffer.getChannelData(0)
              );
              socket.send(JSON.stringify({ audio: pcmBase64 }));
            };

            source.connect(processor);
            processor.connect(inputCtx.destination);
          }

          if (msg.audio) {
            scheduleAudioChunk(msg.audio);
          }
          if (msg.interrupted) {
            stopPlaybackQueue();
          }
          if (msg.inputTranscript) {
            setInputLines((prev) => [...prev.slice(-19), msg.inputTranscript!]);
          }
          if (msg.outputTranscript) {
            setOutputLines((prev) => [...prev.slice(-19), msg.outputTranscript!]);
          }
          if (msg.error) {
            setErrorMsg(msg.error);
            setStatus('error');
            stopSession();
          } else if (msg.closed) {
            if (msg.reason) {
              setErrorMsg(msg.reason);
              setStatus('error');
            }
            stopSession();
          }
        } catch {
          // Ignore malformed frame
        }
      };

      ws.onerror = () => {
        setErrorMsg('Unable to connect to live translation server.');
        setStatus('error');
        stopSession();
      };

      ws.onclose = () => {
        if (wsRef.current === ws) {
          stopSession();
        }
      };
    } catch (err: unknown) {
      const msg =
        err instanceof Error
          ? err.message
          : 'Microphone access is required for live voice translation.';
      setErrorMsg(msg);
      setStatus('error');
      stopSession();
    }
  };

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="live-translate-title"
    >
      <div className="w-full max-w-2xl rounded-2xl border border-[#DDE5E2] bg-white shadow-xl overflow-hidden">
        <div className="flex items-start justify-between gap-4 border-b border-[#EEF2F0] px-6 py-4">
          <div className="flex items-start gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-[#E6F4F0] text-[#0B6E5B]">
              <Languages className="h-5 w-5" aria-hidden="true" />
            </div>
            <div>
              <h2 id="live-translate-title" className="font-display text-lg font-bold text-[#0E1F1B]">
                {language === 'bn'
                  ? 'লাইভ ভয়েস অনুবাদক'
                  : 'Live Voice Interpreter'}
              </h2>
              <p className="text-xs text-[#4A615B]">
                {language === 'bn'
                  ? 'রোগী ও ডাক্তারের মধ্যে তাৎক্ষণিক বাংলা, ইংরেজি ও অন্যান্য ভাষায় ভয়েস অনুবাদ।'
                  : 'Real-time speech-to-speech translation for patient–doctor conversations.'}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => {
              stopSession();
              onClose();
            }}
            aria-label="Close live translator"
            className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-[#5C716B] hover:bg-[#EEF3F1]"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <div className="p-6 space-y-5">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label htmlFor="translate-target" className="block text-xs font-medium text-[#4A615B] mb-1">
                {language === 'bn' ? 'অনুবাদের ভাষা' : 'Translate speech into'}
              </label>
              <select
                id="translate-target"
                disabled={status === 'live' || status === 'connecting'}
                value={targetLang}
                onChange={(e) => setTargetLang(e.target.value)}
                className="w-full min-h-[40px] rounded-lg border border-[#CED9D5] bg-white px-3 text-sm text-[#0E1F1B] disabled:opacity-60 focus:border-[#0B6E5B]"
              >
                {TARGET_LANGUAGES.map((l) => (
                  <option key={l.code} value={l.code}>
                    {language === 'bn' ? l.labelBn : l.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="translate-voice" className="block text-xs font-medium text-[#4A615B] mb-1">
                {language === 'bn' ? 'কণ্ঠের ধরন' : 'Output voice'}
              </label>
              <select
                id="translate-voice"
                disabled={status === 'live' || status === 'connecting'}
                value={voice}
                onChange={(e) => setVoice(e.target.value)}
                className="w-full min-h-[40px] rounded-lg border border-[#CED9D5] bg-white px-3 text-sm text-[#0E1F1B] disabled:opacity-60 focus:border-[#0B6E5B]"
              >
                {VOICE_OPTIONS.map((v) => (
                  <option key={v.value || 'mirror'} value={v.value}>
                    {v.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#DDE5E2] bg-[#F8FAF9] px-4 py-3">
            <div className="flex items-center gap-2 text-sm font-medium text-[#0E1F1B]">
              {status === 'live' ? (
                <>
                  <Volume2 className="h-4 w-4 text-[#0B6E5B]" aria-hidden="true" />
                  <span>{language === 'bn' ? 'সরাসরি শুনছি ও অনুবাদ করছি…' : 'Listening & translating live…'}</span>
                </>
              ) : status === 'connecting' ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin text-[#0B6E5B]" aria-hidden="true" />
                  <span>{language === 'bn' ? 'সংযুক্ত হচ্ছে…' : 'Connecting microphone…'}</span>
                </>
              ) : (
                <>
                  <Mic className="h-4 w-4 text-[#5C716B]" aria-hidden="true" />
                  <span className="text-[#4A615B]">
                    {language === 'bn' ? 'শুরু করতে নিচের বাটনে চাপ দিন' : 'Ready — press Start to speak'}
                  </span>
                </>
              )}
            </div>

            {status === 'live' || status === 'connecting' ? (
              <button
                type="button"
                onClick={stopSession}
                className="inline-flex min-h-[40px] items-center gap-2 rounded-lg bg-[#B91C1C] px-4 text-xs font-semibold text-white hover:bg-[#991B1B]"
              >
                <Square className="h-3.5 w-3.5 fill-current" aria-hidden="true" />
                {language === 'bn' ? 'বন্ধ করুন' : 'Stop'}
              </button>
            ) : (
              <button
                type="button"
                onClick={startSession}
                className="inline-flex min-h-[40px] items-center gap-2 rounded-lg bg-[#0B6E5B] px-5 text-xs font-semibold text-white hover:bg-[#085748]"
              >
                <Mic className="h-3.5 w-3.5" aria-hidden="true" />
                {language === 'bn' ? 'শুরু করুন' : 'Start Listening'}
              </button>
            )}
          </div>

          {errorMsg && (
            <div className="flex items-start gap-2 rounded-lg border border-[#EBD5D5] bg-[#FDF9F9] px-3.5 py-2.5 text-xs text-[#B91C1C]">
              <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5" aria-hidden="true" />
              <span>{errorMsg}</span>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="rounded-xl border border-[#DDE5E2] bg-white p-3.5 min-h-[140px] max-h-[200px] overflow-y-auto">
              <p className="text-[11px] font-semibold text-[#5C716B] mb-2">
                {language === 'bn' ? 'আপনার কথা' : 'Heard Speech'}
              </p>
              {inputLines.length === 0 ? (
                <p className="text-xs text-[#8A9D97]">
                  {language === 'bn' ? 'কথা বললে এখানে দেখাবে…' : 'Spoken words will appear here…'}
                </p>
              ) : (
                <p className="text-sm text-[#0E1F1B] leading-relaxed">{inputLines.join(' ')}</p>
              )}
            </div>

            <div className="rounded-xl border border-[#0B6E5B]/25 bg-[#F4FAF8] p-3.5 min-h-[140px] max-h-[200px] overflow-y-auto">
              <p className="text-[11px] font-semibold text-[#0B6E5B] mb-2">
                {language === 'bn' ? 'অনুবাদিত কথা' : 'Translated Output'}
              </p>
              {outputLines.length === 0 ? (
                <p className="text-xs text-[#6B8079]">
                  {language === 'bn' ? 'অনুবাদ এখানে দেখাবে ও শোনাবে…' : 'Live translation text and audio will play here…'}
                </p>
              ) : (
                <p className="text-sm text-[#0E1F1B] leading-relaxed">{outputLines.join(' ')}</p>
              )}
            </div>
          </div>

          <p className="text-[11px] text-[#5C716B]">
            {language === 'bn'
              ? 'সর্বোত্তম ফলের জন্য হেডফোন ব্যবহার করুন এবং শান্ত পরিবেশে পরিষ্কারভাবে কথা বলুন।'
              : 'Use headphones if possible to avoid mic feedback. Speech is processed live without being saved locally.'}
          </p>
        </div>
      </div>
    </div>
  );
}
