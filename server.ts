import 'dotenv/config';
import { GoogleGenAI, type LiveServerMessage, Modality } from '@google/genai';
import express, { type Request, type Response } from 'express';
import http from 'http';
import path from 'path';
import { fileURLToPath } from 'url';
import { WebSocket, WebSocketServer } from 'ws';
import { MEDICINES } from './src/data/catalog.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const isProduction = process.env.NODE_ENV === 'production';

// Dedicated clients for Interactions API (default v1) and v1beta APIs
function getApiKey(): string | undefined {
  return process.env.GEMINI_API_KEY;
}

const ai = new GoogleGenAI({
  apiKey: getApiKey(),
  httpOptions: {
    headers: {
      'User-Agent': 'aistudio-build',
    },
  },
});

const decisionsAi = new GoogleGenAI({
  apiKey: getApiKey(),
  apiVersion: 'v1beta',
  httpOptions: {
    headers: {
      'User-Agent': 'aistudio-build',
    },
  },
});

const liveAi = new GoogleGenAI({
  apiKey: getApiKey(),
  apiVersion: 'v1beta',
  httpOptions: {
    headers: {
      'User-Agent': 'aistudio-build',
    },
  },
});

// Alphabetically sorted specialty options matching DOCTORS catalog in src/data/catalog.ts
const SPECIALTY_CRITERIA: Record<string, string> = {
  'Burn & Plastic Surgery': 'Burns, reconstructive surgery, skin grafts, severe scars.',
  Cardiology: 'Chest pain, palpitations, high blood pressure, heart disease, shortness of breath from heart.',
  'Chest & Respiratory': 'Asthma, chronic cough, wheezing, COPD, tuberculosis, lung infection.',
  Dental: 'Toothache, gum bleeding, cavities, dental infection, jaw pain.',
  Dermatology: 'Skin rash, itching, acne, eczema, fungal infection, hair fall, allergies on skin.',
  'Diabetes & Endocrinology': 'Diabetes, high or low blood sugar, thyroid disorder, hormonal imbalance.',
  ENT: 'Ear pain, sinusitis, sore throat, tonsillitis, nasal blockage, vertigo, hearing loss.',
  Gastroenterology: 'Acidity, ulcer, stomach pain, diarrhea, constipation, liver disease, jaundice, IBS.',
  'General Medicine': 'Fever, viral flu, typhoid, dengue, weakness, body ache, adult multi-system illness.',
  'General Physician': 'Routine checkup, mild cold, common fever, general primary health concerns.',
  'General Surgery': 'Hernia, piles, gallbladder stones, appendix pain, abscess, surgical lumps.',
  Gynecology: 'Pregnancy, menstrual issues, PCOS, women reproductive health, pelvic pain.',
  Hematology: 'Anemia, blood clotting disorders, leukemia, thalassemia, abnormal CBC counts.',
  Nephrology: 'Kidney pain, swelling from kidney disease, dialysis, creatinine elevation, CKD.',
  Neurology: 'Migraine, headache, stroke symptoms, seizures, numbness, tingling, nerve pain.',
  Neurosurgery: 'Brain tumor, severe head injury, spine disc herniation, surgical nerve compression.',
  Oncology: 'Cancer screening, tumor evaluation, chemotherapy follow-up, unexplained weight loss.',
  Ophthalmology: 'Blurred vision, eye redness, cataract, eye pain, conjunctivitis, vision changes.',
  Orthopedics: 'Fracture, joint pain, knee or back pain, sprain, sports injury, bone issues.',
  Pediatrics: 'Child or infant fever, vaccination, newborn care, child cough, growth concerns.',
  'Physical Medicine': 'Rehabilitation, physiotherapy, chronic muscle stiffness, post-stroke recovery.',
  Psychiatry: 'Anxiety, depression, insomnia, panic attacks, stress, mood or mental health concerns.',
  Rheumatology: 'Autoimmune joint swelling, rheumatoid arthritis, lupus, chronic inflammatory pain.',
  Urology: 'Urinary tract infection, kidney stones, prostate issues, painful urination.',
};

const URGENCY_CRITERIA = [
  'Routine: minor, mild, or long-standing symptom that can wait for a scheduled appointment.',
  'Same-day or soon: moderate discomfort or new acute symptom best reviewed within 24 hours.',
  'Urgent: worsening pain, high persistent fever, or significant symptom needing prompt doctor evaluation.',
  'Emergency: life-threatening or red-flag symptom requiring immediate emergency room care (call 16789/999).',
];

const ALLOWED_TRANSLATE_TARGETS = new Set([
  'bn',
  'en',
  'hi',
  'ar',
  'ur',
  'es',
  'fr',
  'zh',
  'ms',
  'ja',
]);

const ALLOWED_PRESET_VOICES = new Set(['Kore', 'Zephyr', 'Puck', 'Charon', 'Fenrir']);

const ALLOWED_OCR_MIME_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp']);
const VALID_MEDICINE_IDS = new Set(MEDICINES.map((m) => m.id));
const MEDICINE_CATALOG_COMPACT = MEDICINES.map(
  (m) => `${m.id} | ${m.name} | ${m.generic} | ${m.manufacturer} | ${m.packSize}`
).join('\n');

function extractErrorStatus(err: unknown): number {
  if (typeof err === 'object' && err !== null) {
    const candidate = err as { status?: unknown; code?: unknown };
    const statusNum = Number(candidate.status ?? candidate.code);
    if (Number.isInteger(statusNum) && statusNum >= 400 && statusNum < 600) {
      return statusNum;
    }
  }
  return 500;
}

function extractErrorMessage(err: unknown): string {
  if (err instanceof Error && err.message) {
    return err.message;
  }
  return 'Request failed on the server.';
}

async function createApp() {
  const app = express();
  const defaultJsonParser = express.json({ limit: '256kb' });
  app.use((req, res, next) => {
    if (req.path === '/api/prescription-ocr') {
      next();
      return;
    }
    defaultJsonParser(req, res, next);
  });

  app.get('/api/health', (_req: Request, res: Response) => {
    res.json({ ok: true, hasGeminiKey: Boolean(getApiKey()) });
  });

  // AI Prescription OCR Scanner via gemini-helium Interactions API (multimodal image -> structured JSON)
  app.post(
    '/api/prescription-ocr',
    express.json({ limit: '10mb' }),
    async (req: Request, res: Response) => {
      if (!getApiKey()) {
        res.status(503).json({
          error: 'GEMINI_API_KEY is not configured on the server.',
        });
        return;
      }

      const rawBase64 = typeof req.body?.imageBase64 === 'string' ? req.body.imageBase64.trim() : '';
      const rawMime = typeof req.body?.mimeType === 'string' ? req.body.mimeType.trim().toLowerCase() : '';

      if (!rawBase64) {
        res.status(400).json({ error: 'Please provide a prescription photo to scan.' });
        return;
      }
      if (!ALLOWED_OCR_MIME_TYPES.has(rawMime)) {
        res.status(400).json({ error: 'Unsupported image format. Please upload a JPG, PNG, or WebP photo.' });
        return;
      }
      if (rawBase64.length > 9_000_000) {
        res.status(413).json({ error: 'Image is too large. Please upload a photo smaller than 6 MB.' });
        return;
      }

      try {
        const interaction = await ai.interactions.create({
          model: 'gemini-helium',
          store: false,
          system_instruction:
            'You are a careful pharmacy prescription OCR assistant for Bangladesh. ' +
            'Read handwritten or printed doctor prescriptions (in English, Bangla, or shorthand such as Tab., Cap., Syp., 1+0+1, BD, TDS, OD). ' +
            'Extract each prescribed medicine line accurately and match it against the provided pharmacy catalog ONLY when the brand name OR generic + strength clearly corresponds. ' +
            'Never invent medicines that are not on the prescription, and never guess a catalog ID if uncertain—leave matchedMedicineId empty string "" when there is no strong match. ' +
            'Always flag illegible handwriting or ambiguous dosages inside warnings.',
          input: [
            {
              type: 'image',
              mime_type: rawMime,
              data: rawBase64,
            },
            {
              type: 'text',
              text:
                'Analyze this doctor prescription image and return structured JSON matching the schema.\n\n' +
                'Available pharmacy catalog (format: id | brand name | generic | manufacturer | pack size):\n' +
                MEDICINE_CATALOG_COMPACT,
            },
          ],
          response_format: {
            type: 'text',
            mime_type: 'application/json',
            schema: {
              type: 'object',
              properties: {
                doctorName: { type: 'string', description: 'Doctor name if legible, else empty string.' },
                patientName: { type: 'string', description: 'Patient name if legible, else empty string.' },
                prescriptionDate: { type: 'string', description: 'Date printed/written if legible, else empty string.' },
                items: {
                  type: 'array',
                  items: {
                    type: 'object',
                    properties: {
                      writtenName: { type: 'string', description: 'Medicine name as written on the prescription.' },
                      genericGuess: { type: 'string', description: 'Likely generic ingredient if known, else empty string.' },
                      strength: { type: 'string', description: 'Strength e.g. 500mg, 20mg, 100ml, else empty string.' },
                      dosageInstruction: { type: 'string', description: 'Frequency/instructions e.g. 1+0+1 after meal, else empty string.' },
                      duration: { type: 'string', description: 'Duration e.g. 7 days, 1 month, else empty string.' },
                      quantitySuggested: { type: 'integer', description: 'Suggested number of packs/strips to order (minimum 1).' },
                      confidence: { type: 'string', enum: ['high', 'medium', 'low'] },
                      matchedMedicineId: { type: 'string', description: 'Exact catalog id from the list above, or empty string if no reliable match.' },
                      matchedReason: { type: 'string', description: 'Short explanation e.g. Exact brand match or Same generic equivalent.' },
                    },
                    required: [
                      'writtenName',
                      'genericGuess',
                      'strength',
                      'dosageInstruction',
                      'duration',
                      'quantitySuggested',
                      'confidence',
                      'matchedMedicineId',
                      'matchedReason',
                    ],
                  },
                },
                warnings: {
                  type: 'array',
                  items: { type: 'string' },
                  description: 'Any legibility warnings or items requiring pharmacist verification.',
                },
              },
              required: ['doctorName', 'patientName', 'prescriptionDate', 'items', 'warnings'],
            },
          },
        });

        const outputText = interaction.output_text;
        if (!outputText) {
          res.status(502).json({ error: 'OCR service returned an empty response.' });
          return;
        }

        let parsed: {
          doctorName?: string;
          patientName?: string;
          prescriptionDate?: string;
          items?: Array<{
            writtenName?: string;
            genericGuess?: string;
            strength?: string;
            dosageInstruction?: string;
            duration?: string;
            quantitySuggested?: number;
            confidence?: string;
            matchedMedicineId?: string;
            matchedReason?: string;
          }>;
          warnings?: string[];
        };

        try {
          parsed = JSON.parse(outputText);
        } catch {
          res.status(502).json({ error: 'Unable to parse structured prescription output. Please retake a clearer photo.' });
          return;
        }

        const sanitizedItems = (Array.isArray(parsed.items) ? parsed.items : [])
          .filter((item) => typeof item?.writtenName === 'string' && item.writtenName.trim().length > 0)
          .map((item) => {
            const rawId = typeof item.matchedMedicineId === 'string' ? item.matchedMedicineId.trim() : '';
            const matchedMedicineId = VALID_MEDICINE_IDS.has(rawId) ? rawId : null;
            const qtyNum = Number(item.quantitySuggested);
            const quantitySuggested = Number.isInteger(qtyNum) && qtyNum >= 1 && qtyNum <= 20 ? qtyNum : 1;
            const conf =
              item.confidence === 'high' || item.confidence === 'medium' || item.confidence === 'low'
                ? item.confidence
                : 'low';

            return {
              writtenName: item.writtenName!.trim(),
              genericGuess: typeof item.genericGuess === 'string' ? item.genericGuess.trim() : '',
              strength: typeof item.strength === 'string' ? item.strength.trim() : '',
              dosageInstruction: typeof item.dosageInstruction === 'string' ? item.dosageInstruction.trim() : '',
              duration: typeof item.duration === 'string' ? item.duration.trim() : '',
              quantitySuggested,
              confidence: conf as 'high' | 'medium' | 'low',
              matchedMedicineId,
              matchedReason:
                matchedMedicineId && typeof item.matchedReason === 'string'
                  ? item.matchedReason.trim()
                  : '',
            };
          });

        res.json({
          doctorName: typeof parsed.doctorName === 'string' ? parsed.doctorName.trim() : '',
          patientName: typeof parsed.patientName === 'string' ? parsed.patientName.trim() : '',
          prescriptionDate: typeof parsed.prescriptionDate === 'string' ? parsed.prescriptionDate.trim() : '',
          items: sanitizedItems,
          warnings: Array.isArray(parsed.warnings)
            ? parsed.warnings.filter((w): w is string => typeof w === 'string' && w.trim().length > 0)
            : [],
        });
      } catch (err: unknown) {
        const status = extractErrorStatus(err);
        const message = extractErrorMessage(err);
        console.error('[prescription-ocr] error:', status, message);
        res.status(status).json({ error: message });
      }
    }
  );

  // Calibrated Symptom Triage & Department Router via Gemini Decision 2 (v1beta Decisions API)
  app.post('/api/triage-decision', async (req: Request, res: Response) => {
    if (!getApiKey()) {
      res.status(503).json({
        error: 'GEMINI_API_KEY is not configured on the server.',
      });
      return;
    }

    const rawSymptoms = typeof req.body?.symptoms === 'string' ? req.body.symptoms.trim() : '';
    const rawAge = typeof req.body?.age === 'string' ? req.body.age.trim() : '';
    const rawGender = typeof req.body?.gender === 'string' ? req.body.gender.trim() : '';

    if (rawSymptoms.length < 4) {
      res.status(400).json({
        error: 'Please enter at least a brief description of your symptoms.',
      });
      return;
    }

    if (rawSymptoms.length > 1500) {
      res.status(400).json({
        error: 'Symptom description is too long (maximum 1,500 characters).',
      });
      return;
    }

    const patientPayload = {
      symptoms: rawSymptoms,
      age: rawAge || undefined,
      gender: rawGender || undefined,
    };

    try {
      const result = await decisionsAi.decisions.create({
        model: 'gemini-decision-2',
        input: [{ type: 'text', text: JSON.stringify(patientPayload) }],
        questions: {
          urgent_red_flag: {
            type: 'noul',
            instructions:
              'Does the patient describe an emergency red-flag symptom that warrants immediate emergency room care (such as severe chest pain/pressure, trouble breathing, stroke signs like face drooping or slurred speech, uncontrolled bleeding, unconsciousness, severe allergic reaction, or sudden severe head trauma)?',
            criteria: {
              true_description: 'Possible medical emergency or life-threatening red-flag symptom.',
              false_description: 'Non-emergent or routine symptom without acute red-flag warning signs.',
            },
          },
          recommended_specialty: {
            type: 'choice',
            instructions:
              'Which single medical department or specialty is best suited to evaluate the patient symptoms described?',
            criteria: SPECIALTY_CRITERIA,
          },
          urgency_level: {
            type: 'score',
            instructions:
              'How urgently should this patient seek medical attention based on the described symptoms?',
            criteria: URGENCY_CRITERIA,
          },
          video_suitable: {
            type: 'noul',
            instructions:
              'Is an initial online video consultation likely suitable as a safe first step before deciding on an in-person exam or hospital visit?',
            criteria: {
              true_description:
                'Mild, stable, skin/follow-up, or general question where remote triage/advice is reasonable first.',
              false_description:
                'Needs physical exam, emergency intervention, acute injury imaging, or bedside procedure.',
            },
          },
        },
      });

      const promptFeedback = result.prompt_feedback;
      if (promptFeedback?.block_reason) {
        res.status(422).json({
          error: `Input could not be evaluated (${promptFeedback.block_reason}). Please rephrase the symptoms clearly.`,
        });
        return;
      }

      const answers = result.answers;
      if (!answers) {
        res.status(502).json({
          error: 'Decision service returned no answers.',
        });
        return;
      }

      const redFlag = answers.urgent_red_flag;
      const specialty = answers.recommended_specialty;
      const urgency = answers.urgency_level;
      const video = answers.video_suitable;

      if (
        redFlag?.type !== 'noul' ||
        specialty?.type !== 'choice' ||
        urgency?.type !== 'score' ||
        video?.type !== 'noul'
      ) {
        res.status(502).json({
          error: 'Unexpected response format from decision service.',
        });
        return;
      }

      const sortedSpecialtyProbs = Object.entries(specialty.probabilities ?? {})
        .sort(([, a], [, b]) => b - a)
        .slice(0, 4)
        .map(([name, probability]) => ({ name, probability }));

      const urgencyProbs = urgency.probabilities ?? {};
      const topUrgencyEntry = Object.entries(urgencyProbs).sort(([, a], [, b]) => b - a)[0];

      res.json({
        model: 'gemini-decision-2',
        redFlag: {
          probability: redFlag.noul,
          confidence: redFlag.confidence,
        },
        specialty: {
          selected: specialty.choice,
          confidence: specialty.confidence,
          topAlternatives: sortedSpecialtyProbs,
        },
        urgency: {
          score: urgency.score,
          maxScore: URGENCY_CRITERIA.length - 1,
          normalized: urgency.score / (URGENCY_CRITERIA.length - 1),
          confidence: urgency.confidence,
          topLevelIndex: topUrgencyEntry ? Number(topUrgencyEntry[0]) : Math.round(urgency.score),
          legend: urgency.legend ?? {},
          probabilities: urgencyProbs,
        },
        videoSuitable: {
          probability: video.noul,
          confidence: video.confidence,
        },
      });
    } catch (err: unknown) {
      const status = extractErrorStatus(err);
      const message = extractErrorMessage(err);
      console.error('[triage-decision] error:', status, message);
      res.status(status).json({ error: message });
    }
  });

  // Frontend middleware (Vite in dev, static dist in prod)
  if (!isProduction) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req: Request, res: Response) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  const server = http.createServer(app);

  // WebSocket bridge for real-time speech-to-speech translation (gemini-4-live-translate on v1beta)
  const wss = new WebSocketServer({ noServer: true });

  server.on('upgrade', (req, socket, head) => {
    try {
      const url = new URL(req.url ?? '/', `http://${req.headers.host ?? 'localhost'}`);
      if (url.pathname === '/api/ws/live-translate') {
        wss.handleUpgrade(req, socket, head, (ws) => {
          wss.emit('connection', ws, req);
        });
      }
      // Leave other upgrade paths (e.g., Vite) untouched
    } catch {
      socket.destroy();
    }
  });

  wss.on('connection', async (clientWs: WebSocket, req: http.IncomingMessage) => {
    const sendJson = (payload: Record<string, unknown>) => {
      if (clientWs.readyState === WebSocket.OPEN) {
        clientWs.send(JSON.stringify(payload));
      }
    };

    if (!getApiKey()) {
      sendJson({ error: 'GEMINI_API_KEY is not configured on the server.' });
      clientWs.close(1011, 'Missing API key');
      return;
    }

    const reqUrl = new URL(req.url ?? '/api/ws/live-translate', `http://${req.headers.host ?? 'localhost'}`);
    const rawTarget = (reqUrl.searchParams.get('target') ?? 'en').trim().toLowerCase();
    const targetLanguageCode = ALLOWED_TRANSLATE_TARGETS.has(rawTarget) ? rawTarget : 'en';
    const rawVoice = (reqUrl.searchParams.get('voice') ?? '').trim();
    const voiceName = ALLOWED_PRESET_VOICES.has(rawVoice) ? rawVoice : undefined;

    let session: Awaited<ReturnType<typeof liveAi.live.connect>> | null = null;
    let isClosed = false;

    const cleanupSession = () => {
      if (isClosed) return;
      isClosed = true;
      if (session) {
        try {
          session.close();
        } catch {
          // Ignore close errors during teardown
        }
        session = null;
      }
    };

    clientWs.on('close', cleanupSession);
    clientWs.on('error', cleanupSession);

    try {
      const liveConfig: Parameters<typeof liveAi.live.connect>[0]['config'] = {
        responseModalities: [Modality.AUDIO],
        inputAudioTranscription: {},
        outputAudioTranscription: {},
        translationConfig: {
          targetLanguageCode,
          echoTargetLanguage: false,
        },
        // Optional preset voice only (omit speechConfig to mirror speaker voice)
        ...(voiceName
          ? {
              speechConfig: {
                voiceConfig: {
                  prebuiltVoiceConfig: { voiceName },
                },
              },
            }
          : {}),
      };

      session = await liveAi.live.connect({
        model: 'gemini-4-live-translate',
        config: liveConfig,
        callbacks: {
          onopen: () => {
            sendJson({ ready: true, targetLanguageCode, voiceName: voiceName ?? 'mirror' });
          },
          onmessage: (message: LiveServerMessage) => {
            const content = message.serverContent;
            if (content?.inputTranscription?.text) {
              sendJson({ inputTranscript: content.inputTranscription.text });
            }
            if (content?.outputTranscription?.text) {
              sendJson({ outputTranscript: content.outputTranscription.text });
            }
            if (content?.interrupted) {
              sendJson({ interrupted: true });
            }
            for (const part of content?.modelTurn?.parts ?? []) {
              if (part.inlineData?.data) {
                sendJson({ audio: part.inlineData.data });
              }
            }
          },
          onerror: (event: ErrorEvent) => {
            console.error('[live-translate] upstream error:', event?.message ?? event);
            sendJson({ error: event?.message || 'Live translation connection encountered an error.' });
          },
          onclose: (event: CloseEvent) => {
            if (!isClosed) {
              isClosed = true;
              if (event?.reason) {
                sendJson({ closed: true, reason: event.reason });
              }
              if (clientWs.readyState === WebSocket.OPEN) {
                clientWs.close();
              }
            }
          },
        },
      });

      clientWs.on('message', (data) => {
        if (!session || isClosed) return;
        try {
          const parsed = JSON.parse(data.toString()) as { audio?: unknown };
          if (typeof parsed.audio === 'string' && parsed.audio.length > 0) {
            session.sendRealtimeInput({
              audio: { data: parsed.audio, mimeType: 'audio/pcm;rate=16000' },
            });
          }
        } catch (err) {
          console.error('[live-translate] invalid client frame:', err);
        }
      });
    } catch (err: unknown) {
      const msg = extractErrorMessage(err);
      console.error('[live-translate] connect failed:', msg);
      sendJson({ error: msg });
      cleanupSession();
      clientWs.close(1011, 'Connect failed');
    }
  });

  server.listen(PORT, '0.0.0.0', () => {
    console.log(`Nogod Health Seba server listening on http://localhost:${PORT}`);
  });
}

createApp().catch((err) => {
  console.error('Fatal server startup error:', err);
  process.exit(1);
});
