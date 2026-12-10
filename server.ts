import 'dotenv/config';
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import express from 'express';
import { GoogleGenAI } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

type VoiceName = 'Puck' | 'Charon' | 'Kore' | 'Fenrir' | 'Zephyr';

interface TtsBody {
  text?: string;
  speaker?: string;
  emotion?: string;
  gender?: string;
  language?: string;
}

const LANGUAGE_NAMES: Record<string, string> = {
  'pt-PT': 'European Portuguese (Portugal)',
  'pt-BR': 'Brazilian Portuguese',
  es: 'Spanish',
  fr: 'French',
  en: 'English',
  it: 'Italian',
  'zh-CN': 'Mandarin Chinese',
};

function selectGeminiVoice(speaker: string, gender: string): {
  voiceName: VoiceName;
  personaStyle: string;
} {
  switch (speaker) {
    case 'narrator':
      return {
        voiceName: 'Charon',
        personaStyle: 'Atmospheric dark horror game narrator, grave and suspenseful pacing',
      };
    case 'player':
      return gender === 'female'
        ? { voiceName: 'Kore', personaStyle: 'Young female student trapped in a haunted school, expressive' }
        : { voiceName: 'Fenrir', personaStyle: 'Young male student trapped in a haunted school, natural and earnest' };
    case 'yumo':
      return { voiceName: 'Zephyr', personaStyle: 'Helpful, lively young classmate student, warm and supportive' };
    case 'lucy':
      return { voiceName: 'Kore', personaStyle: 'Melancholic gentle ghost girl, soft haunting tone' };
    case 'blonde_ghost':
      return { voiceName: 'Puck', personaStyle: 'Mysterious, unsettling ghostly girl, eerie whispery edge' };
    case 'red_girl':
      return { voiceName: 'Puck', personaStyle: 'Chilling vengeful red-dressed spirit, cold menacing tone' };
    case 'stalker':
      return { voiceName: 'Charon', personaStyle: 'Sinister relentless stalker, deep menacing growl' };
    case 'janitor':
      return { voiceName: 'Charon', personaStyle: 'Creepy sinister school janitor villain, cold gravelly voice' };
    case 'fg_puppet':
      return { voiceName: 'Puck', personaStyle: 'Theatrical twisted mechanical puppet mastermind, chilling mockery' };
    case 'fg_teacher':
      return { voiceName: 'Fenrir', personaStyle: 'Stressed brave school teacher in danger, urgent and firm' };
    case 'wl_milita':
      return { voiceName: 'Kore', personaStyle: 'Sweet, sincere female student in a labyrinth nightmare' };
    case 'wl_spirit':
      return { voiceName: 'Charon', personaStyle: 'Ancient sinister labyrinth demon spirit, echoing dread' };
    case 'mother':
      return { voiceName: 'Kore', personaStyle: 'Caring warm mother, comforting and gentle' };
    case 'night_guard':
      return { voiceName: 'Charon', personaStyle: 'Weary veteran night security guard, gruff and cautious' };
    case 'guardian_ghost':
      return { voiceName: 'Charon', personaStyle: 'Solemn spectral school guardian, echoing grave voice' };
    case 'sebastian':
    case 'mateus_1984':
    case 'first_victim':
      return { voiceName: 'Fenrir', personaStyle: 'Young school student caught in a supernatural tragedy' };
    default:
      return { voiceName: 'Kore', personaStyle: 'Horror story voice actor' };
  }
}

function getEmotionDirection(emotion: string): string {
  switch (emotion) {
    case 'panicked':
      return 'breathless, panicked, urgent fear';
    case 'scared':
      return 'trembling, fearful, tense hush';
    case 'hurt':
      return 'weak, pained, struggling to speak';
    case 'menacing':
      return 'cold, threatening, sinister slow cadence';
    case 'determined':
      return 'firm, resolute, courageous';
    case 'relieved':
      return 'soft relief, gentle exhale, calm';
    default:
      return 'grounded, dramatic storytelling';
  }
}

const ttsCache = new Map<string, { audioBase64: string; voiceName: VoiceName }>();
const MAX_CACHE_ENTRIES = 120;

function setCachedAudio(key: string, value: { audioBase64: string; voiceName: VoiceName }) {
  if (ttsCache.has(key)) {
    ttsCache.delete(key);
  } else if (ttsCache.size >= MAX_CACHE_ENTRIES) {
    const oldestKey = ttsCache.keys().next().value;
    if (oldestKey !== undefined) ttsCache.delete(oldestKey);
  }
  ttsCache.set(key, value);
}

let cachedTtsClient: { apiKey: string; client: GoogleGenAI } | null = null;

function getTtsClient(): GoogleGenAI | null {
  const apiKey = (process.env.GEMINI_API_KEY || '').trim();
  const paidTierConfirmed = process.env.GEMINI_API_PAID_TIER_CONFIRMED === 'true';
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY' || !paidTierConfirmed) return null;
  if (cachedTtsClient && cachedTtsClient.apiKey === apiKey) {
    return cachedTtsClient.client;
  }
  const client = new GoogleGenAI({
    apiKey,
    apiVersion: 'v1beta',
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
  cachedTtsClient = { apiKey, client };
  return client;
}

function ensurePlayableWavBase64(base64Data: string, mimeType?: string): string {
  const rawBuf = Buffer.from(base64Data, 'base64');
  // Already a complete WAV file (RIFF header)
  if (
    rawBuf.length >= 12 &&
    rawBuf.subarray(0, 4).toString('ascii') === 'RIFF' &&
    rawBuf.subarray(8, 12).toString('ascii') === 'WAVE'
  ) {
    return base64Data;
  }
  const lowerMime = (mimeType || '').toLowerCase();
  if (!lowerMime || lowerMime.includes('l16') || lowerMime.includes('pcm')) {
    const rateMatch = lowerMime.match(/rate=(\d+)/);
    const sampleRate = rateMatch ? Number(rateMatch[1]) || 24000 : 24000;
    const header = Buffer.alloc(44);
    const dataSize = rawBuf.length;
    header.write('RIFF', 0);
    header.writeUInt32LE(36 + dataSize, 4);
    header.write('WAVE', 8);
    header.write('fmt ', 12);
    header.writeUInt32LE(16, 16); // PCM chunk size
    header.writeUInt16LE(1, 20); // PCM format
    header.writeUInt16LE(1, 22); // mono
    header.writeUInt32LE(sampleRate, 24);
    header.writeUInt32LE(sampleRate * 2, 28); // byte rate
    header.writeUInt16LE(2, 32); // block align
    header.writeUInt16LE(16, 34); // bits per sample
    header.write('data', 36);
    header.writeUInt32LE(dataSize, 40);
    return Buffer.concat([header, rawBuf]).toString('base64');
  }
  return base64Data;
}

async function startServer() {
  const app = express();
  const httpServer = http.createServer(app);
  app.use(express.json({ limit: '16kb' }));

  app.get('/api/tts/status', (_req, res) => {
    const configured = Boolean(getTtsClient());
    res.json({ configured });
  });

  app.post('/api/tts', async (req, res) => {
    const ttsAi = getTtsClient();
    if (!ttsAi) {
      res.status(503).json({ error: 'GEMINI_API_KEY not configured on server' });
      return;
    }

    const body = (req.body || {}) as TtsBody;
    const rawText = typeof body.text === 'string' ? body.text.replace(/[*_`~#<>]/g, '').replace(/\s+/g, ' ').trim() : '';
    if (!rawText) {
      res.status(400).json({ error: 'Missing text to synthesize' });
      return;
    }

    const clippedText = rawText.slice(0, 680);
    const speaker = typeof body.speaker === 'string' ? body.speaker : 'narrator';
    const emotion = typeof body.emotion === 'string' ? body.emotion : 'neutral';
    const gender = typeof body.gender === 'string' ? body.gender : 'male';
    const language = typeof body.language === 'string' ? body.language : 'pt-PT';

    const cacheKey = `${language}|${speaker}|${gender}|${emotion}|${clippedText}`;
    const cached = ttsCache.get(cacheKey);
    if (cached) {
      res.json({
        audioBase64: cached.audioBase64,
        mimeType: 'audio/wav',
        voiceName: cached.voiceName,
        cached: true,
      });
      return;
    }

    const { voiceName, personaStyle } = selectGeminiVoice(speaker, gender);
    const langName = LANGUAGE_NAMES[language] || 'Portuguese';
    const emotionDir = getEmotionDirection(emotion);

    try {
      const response = await ttsAi.models.generateContent({
        model: 'gemini-3.8-flash-lite-tts',
        contents: [
          {
            role: 'user',
            parts: [
              {
                text: clippedText,
                speechMetadata: {
                  style: `Speak naturally in ${langName}. ${personaStyle}; emotion: ${emotionDir}.`,
                },
              },
            ],
          },
        ],
        config: {
          responseModalities: ['AUDIO'],
          speechConfig: {
            voiceConfig: {
              prebuiltVoiceConfig: { voiceName },
            },
          },
        },
      });

      const inlineData = response.candidates?.[0]?.content?.parts?.[0]?.inlineData;
      const rawAudio = inlineData?.data;
      if (!rawAudio) {
        res.status(502).json({ error: 'TTS model returned empty audio payload' });
        return;
      }

      const wavBase64 = ensurePlayableWavBase64(rawAudio, inlineData?.mimeType);
      setCachedAudio(cacheKey, { audioBase64: wavBase64, voiceName });
      res.json({
        audioBase64: wavBase64,
        mimeType: 'audio/wav',
        voiceName,
      });
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'TTS generation failed';
      const status =
        msg.includes('429') || msg.includes('RESOURCE_EXHAUSTED')
          ? 429
          : msg.includes('403') || msg.includes('401') || msg.includes('API_KEY_INVALID')
            ? 403
            : msg.includes('400') || msg.includes('INVALID_ARGUMENT')
              ? 400
              : 500;
      res.status(status).json({ error: msg });
    }
  });

  const port = Number(process.env.PORT || 3000);
  const isProd = process.env.NODE_ENV === 'production';
  if (!isProd) {
    const hmrDisabled = process.env.DISABLE_HMR === 'true';
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        port,
        allowedHosts: true,
        hmr: !hmrDisabled,
        ws: { server: httpServer },
        watch: hmrDisabled ? null : undefined,
      },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('/api/*', (_req, res) => {
      res.status(404).json({ error: 'API endpoint not found' });
    });
    app.get('/downloads/*', (_req, res) => {
      res.status(404).type('text/plain').send('Download package not found');
    });
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  httpServer.listen(port, '0.0.0.0', () => {
    console.log(`Maldicao Estudantil server listening on http://0.0.0.0:${port}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
