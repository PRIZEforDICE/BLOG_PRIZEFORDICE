import 'dotenv/config';
import express from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const distDir = path.join(__dirname, 'dist');
const indexHtmlPath = path.join(distDir, 'index.html');
const port = Number(process.env.PORT) || 3000;
const isServerJsEntry = Boolean(process.argv[1] && path.basename(process.argv[1]) === 'server.js');
const isProduction =
  process.env.NODE_ENV === 'production' || (isServerJsEntry && fs.existsSync(indexHtmlPath));

app.disable('x-powered-by');
app.set('trust proxy', 1);

const VALID_LANGS = new Set(['th', 'en', 'zh', 'ja', 'ko']);

const LANG_FULL_NAME = {
  th: 'Thai (ภาษาไทย)',
  en: 'English',
  zh: 'Simplified Chinese (简体中文)',
  ja: 'Japanese (日本語)',
  ko: 'Korean (한국어)',
};

function getGeminiClient() {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) return null;
  return new GoogleGenAI({
    apiKey,
    httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
  });
}

function getSystemInstruction(targetLang) {
  return [
    `You are an expert bilingual editorial translator for "PRIZE FOR DICE | BLOG", an independent T-POP music publication dedicated to the 10-member Thai boy group DICE (under SONRAY MUSIC) and their fandom PRIZE.`,
    `Translate the provided article fields accurately, naturally, and fluently into ${LANG_FULL_NAME[targetLang]} while preserving the warm, refined music-journalism tone.`,
    ``,
    `Proper nouns & brand terms to KEEP consistent (do not awkwardly translate or alter spelling):`,
    `- Group & agency: DICE, SONRAY MUSIC, 789TRAINEE, DICEBLUE, DICERED`,
    `- Fandom: PRIZE`,
    `- Members: Min, Alex, Jay, Apo, Jisung, Obo, Cheese, Maddoc, Otto, Frame`,
    `- Release & song titles: Mona Lisa, POSSIBILITIES, BANG!, BILLIONAIRE, y(our) song, Teach Me, The Entertainer, LOCK PAO`,
    ``,
    `CRITICAL Formatting Rules:`,
    `1. Keep the EXACT number, order, and markdown prefixes of every item in the "body" array.`,
    `2. If a body item starts with "## ", "### ", "> ", "- ", "1. ", "[center] ", or "[right] ", keep that exact prefix at the start of the translated item.`,
    `3. If a body item is "---" or an image block matching "![alt](url)", keep it unchanged (you may translate image alt text only inside ![...], NEVER alter URLs).`,
    `4. Preserve inline markdown syntax (**bold**, *italic*, ~~strikethrough~~, [label](https://...)) and NEVER modify any URL.`,
    `5. Return strictly valid JSON matching the schema with "title", "leadHeading", "excerpt", and "body".`,
  ].join('\n');
}

function extractRetryDelayMs(err) {
  const msg = err instanceof Error ? err.message : String(err);
  const match = msg.match(/retry[^\d]*(\d+(?:\.\d+)?)\s*s/i);
  if (match) {
    const sec = Number(match[1]);
    if (Number.isFinite(sec) && sec > 0 && sec <= 10) return Math.ceil(sec * 1000);
  }
  return 0;
}

async function withGeminiRetry(fn, maxRetries = 1) {
  let lastError;
  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    try {
      return await fn();
    } catch (err) {
      lastError = err;
      const status = err?.status ?? err?.statusCode ?? err?.code;
      const retryable = status === 429 || status === 500 || status === 503 || status === 504;
      if (!retryable || attempt === maxRetries) {
        throw err;
      }
      const suggested = extractRetryDelayMs(err);
      const delayMs = suggested || 800 * Math.pow(2, attempt);
      await new Promise((resolve) => setTimeout(resolve, delayMs));
    }
  }
  throw lastError;
}

async function createTranslationInteraction(ai, params) {
  let timer;
  try {
    return await Promise.race([
      ai.interactions.create({
        model: 'gemini-4-hydrogen',
        system_instruction: params.system_instruction,
        input: params.input,
        generation_config: { thinking_level: 'low' },
        store: false,
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: params.schema,
        },
      }),
      new Promise((_, reject) => {
        timer = setTimeout(() => {
          const err = new Error('Primary model timeout');
          err.status = 504;
          reject(err);
        }, 10000);
      }),
    ]);
  } catch (primaryErr) {
    const status = primaryErr?.status ?? primaryErr?.statusCode ?? primaryErr?.code;
    if (status === 503 || status === 429 || status === 500 || status === 504) {
      return withGeminiRetry(
        () =>
          ai.interactions.create({
            model: 'gemini-3.5-flash-lite',
            system_instruction: params.system_instruction,
            input: params.input,
            store: false,
            response_format: {
              type: 'text',
              mime_type: 'application/json',
              schema: params.schema,
            },
          }),
        1
      );
    }
    throw primaryErr;
  } finally {
    if (timer) clearTimeout(timer);
  }
}

async function translateSingleTarget(ai, payload, targetLang) {
  const inputJson = JSON.stringify({
    title: payload.title,
    leadHeading: payload.leadHeading,
    excerpt: payload.excerpt,
    body: payload.body,
  });

  const interaction = await createTranslationInteraction(ai, {
    system_instruction: getSystemInstruction(targetLang),
    input: `Translate this article JSON into ${LANG_FULL_NAME[targetLang]}:\n\n${inputJson}`,
    schema: {
      type: 'object',
      properties: {
        title: { type: 'string', description: 'Translated article headline.' },
        leadHeading: {
          type: 'string',
          description: 'Translated lead heading (empty string if source was empty).',
        },
        excerpt: { type: 'string', description: 'Translated short excerpt / summary.' },
        body: {
          type: 'array',
          items: { type: 'string' },
          description:
            'Translated article body blocks matching the exact order and markdown prefixes of the source body array.',
        },
      },
      required: ['title', 'leadHeading', 'excerpt', 'body'],
    },
  });

  const rawText = interaction.output_text?.trim();
  if (!rawText) {
    throw new Error('Model returned an empty translation response.');
  }

  const parsed = JSON.parse(rawText);
  const rawBody = Array.isArray(parsed.body)
    ? parsed.body.map((p) => (typeof p === 'string' ? p.trim() : ''))
    : [];

  const restoredBody = payload.body.map((origBlock, idx) => {
    const trimmedOrig = origBlock.trim();
    if (trimmedOrig === '---') return '---';
    const imgMatch = trimmedOrig.match(/^!\[([^\]]*)\]\(([^)]+)\)$/);
    if (imgMatch) {
      const candidate = rawBody[idx] || '';
      const candImg = candidate.match(/^!\[([^\]]*)\]\(([^)]+)\)$/);
      if (candImg) {
        return `![${candImg[1]}](${imgMatch[2]})`;
      }
      return trimmedOrig;
    }
    return rawBody[idx] || trimmedOrig;
  });

  return {
    title: typeof parsed.title === 'string' && parsed.title.trim() ? parsed.title.trim() : payload.title,
    leadHeading:
      typeof parsed.leadHeading === 'string' && parsed.leadHeading.trim()
        ? parsed.leadHeading.trim()
        : payload.leadHeading || undefined,
    excerpt:
      typeof parsed.excerpt === 'string' && parsed.excerpt.trim()
        ? parsed.excerpt.trim()
        : payload.excerpt,
    body: restoredBody.filter(Boolean),
  };
}

function formatTranslationError(err) {
  const msg = err?.message || String(err);
  const status =
    typeof err?.status === 'number'
      ? err.status
      : typeof err?.statusCode === 'number'
        ? err.statusCode
        : 500;

  if (msg.includes('API_KEY_INVALID') || msg.includes('PERMISSION_DENIED') || status === 403) {
    return {
      status: 502,
      message: 'API Key ของระบบแปลภาษาไม่ถูกต้องหรือยังไม่ได้ตั้งค่า (GEMINI_API_KEY)',
    };
  }
  if (msg.includes('RESOURCE_EXHAUSTED') || status === 429) {
    return {
      status: 429,
      message: 'โควตาการแปลอัตโนมัติชั่วคราวเต็ม กรุณารอสักครู่แล้วลองใหม่อีกครั้ง',
    };
  }
  if (status === 503) {
    return {
      status: 503,
      message: 'เซิร์ฟเวอร์แปลภาษาใช้งานหนาแน่นชั่วคราว กรุณาลองใหม่อีกครั้ง',
    };
  }
  return {
    status: status >= 400 && status < 600 ? status : 500,
    message: 'ระบบแปลบทความอัตโนมัติขัดข้องชั่วคราว กรุณาลองใหม่อีกครั้ง',
  };
}

// Non-conflicting backend namespace (reserved away from PocketBase /api/ and /_/)
app.use('/backend', (req, res, next) => {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
  if (req.method === 'OPTIONS') {
    res.status(204).end();
    return;
  }
  next();
});
app.use('/backend', express.json({ limit: '256kb' }));

app.get('/backend/health', (_req, res) => {
  res.json({
    ok: true,
    service: 'prize-for-dice-blog',
    translationEnabled: Boolean(process.env.GEMINI_API_KEY?.trim()),
  });
});

app.post('/backend/translate', async (req, res) => {
  const ai = getGeminiClient();
  if (!ai) {
    res.status(503).json({
      error: 'ยังไม่ได้ตั้งค่า GEMINI_API_KEY บนเซิร์ฟเวอร์สำหรับระบบแปลอัตโนมัติ',
    });
    return;
  }

  const bodyObj = req.body || {};
  const title = typeof bodyObj.title === 'string' ? bodyObj.title.trim().slice(0, 300) : '';
  const leadHeading =
    typeof bodyObj.leadHeading === 'string' ? bodyObj.leadHeading.trim().slice(0, 400) : '';
  const excerpt =
    typeof bodyObj.excerpt === 'string' ? bodyObj.excerpt.trim().slice(0, 700) : '';
  const blocks = Array.isArray(bodyObj.body)
    ? bodyObj.body
        .filter((item) => typeof item === 'string' && item.trim().length > 0)
        .map((item) => item.trim().slice(0, 5000))
        .slice(0, 60)
    : [];

  const targetLangs = Array.isArray(bodyObj.targetLangs)
    ? Array.from(
        new Set(bodyObj.targetLangs.filter((lang) => typeof lang === 'string' && VALID_LANGS.has(lang)))
      ).slice(0, 5)
    : [];

  if (!title && !excerpt && blocks.length === 0) {
    res.status(400).json({ error: 'กรุณาระบุหัวข้อหรือเนื้อหาบทความก่อนทำการแปล' });
    return;
  }

  if (targetLangs.length === 0) {
    res.status(400).json({ error: 'กรุณาระบุภาษาปลายทางที่ต้องการแปล' });
    return;
  }

  try {
    const entries = await Promise.all(
      targetLangs.map(async (lang) => {
        const translated = await translateSingleTarget(
          ai,
          {
            title: title || excerpt || 'Article',
            leadHeading,
            excerpt,
            body: blocks,
          },
          lang
        );
        return [lang, translated];
      })
    );

    res.json({
      translations: Object.fromEntries(entries),
    });
  } catch (err) {
    console.error('Article translation error:', err);
    const formatted = formatTranslationError(err);
    res.status(formatted.status).json({ error: formatted.message });
  }
});

app.post('/backend/translate-batch', async (req, res) => {
  const ai = getGeminiClient();
  if (!ai) {
    res.status(503).json({
      error: 'ยังไม่ได้ตั้งค่า GEMINI_API_KEY บนเซิร์ฟเวอร์สำหรับระบบแปลอัตโนมัติ',
    });
    return;
  }

  const bodyObj = req.body || {};
  const targetLang =
    typeof bodyObj.targetLang === 'string' && VALID_LANGS.has(bodyObj.targetLang)
      ? bodyObj.targetLang
      : null;

  if (!targetLang) {
    res.status(400).json({ error: 'ภาษาปลายทางไม่ถูกต้อง' });
    return;
  }

  const rawItems = Array.isArray(bodyObj.items) ? bodyObj.items.slice(0, 12) : [];
  const items = rawItems
    .map((item) => {
      if (!item || typeof item !== 'object') return null;
      const id = typeof item.id === 'string' ? item.id.trim().slice(0, 120) : '';
      const title = typeof item.title === 'string' ? item.title.trim().slice(0, 260) : '';
      const leadHeading =
        typeof item.leadHeading === 'string' ? item.leadHeading.trim().slice(0, 320) : '';
      const excerpt = typeof item.excerpt === 'string' ? item.excerpt.trim().slice(0, 500) : '';
      if (!id || !title) return null;
      return { id, title, leadHeading, excerpt };
    })
    .filter(Boolean);

  if (items.length === 0) {
    res.json({ translations: {} });
    return;
  }

  try {
    const interaction = await createTranslationInteraction(ai, {
      system_instruction: [
        `You are an editorial translator for "PRIZE FOR DICE | BLOG" (T-POP group DICE / SONRAY MUSIC / fandom PRIZE).`,
        `Translate every article card's title, leadHeading, and excerpt accurately into ${LANG_FULL_NAME[targetLang]}.`,
        `Preserve proper names verbatim: DICE, PRIZE, SONRAY MUSIC, 789TRAINEE, DICEBLUE, DICERED, Min, Alex, Jay, Apo, Jisung, Obo, Cheese, Maddoc, Otto, Frame, Mona Lisa, POSSIBILITIES, y(our) song, BANG!, BILLIONAIRE, Teach Me.`,
        `Keep each item's "id" unchanged.`,
      ].join('\n'),
      input: `Translate these article summaries into ${LANG_FULL_NAME[targetLang]}:\n\n${JSON.stringify(items)}`,
      schema: {
        type: 'array',
        items: {
          type: 'object',
          properties: {
            id: { type: 'string' },
            title: { type: 'string' },
            leadHeading: { type: 'string' },
            excerpt: { type: 'string' },
          },
          required: ['id', 'title', 'excerpt'],
        },
      },
    });

    const rawText = interaction.output_text?.trim() || '[]';
    const parsedList = JSON.parse(rawText);

    const translations = {};
    if (Array.isArray(parsedList)) {
      for (const entry of parsedList) {
        if (!entry || typeof entry.id !== 'string' || !entry.title?.trim()) continue;
        translations[entry.id] = {
          title: entry.title.trim(),
          leadHeading: entry.leadHeading?.trim() || undefined,
          excerpt: entry.excerpt?.trim() || '',
        };
      }
    }

    res.json({ translations });
  } catch (err) {
    console.error('Batch summary translation error:', err);
    const formatted = formatTranslationError(err);
    res.status(formatted.status).json({ error: formatted.message });
  }
});

// Never allow Express/SPA fallback to intercept PocketBase reserved prefixes
app.use(['/api', '/_'], (_req, res) => {
  res.status(404).json({
    error: 'Reserved PocketBase route (/api/ or /_/) is handled by Hostinger proxy.',
  });
});

async function startServer() {
  if (!isProduction) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'custom',
    });

    app.use(vite.middlewares);

    app.use(async (req, res, next) => {
      if (req.method !== 'GET' && req.method !== 'HEAD') {
        next();
        return;
      }
      try {
        const rawHtml = fs.readFileSync(path.join(__dirname, 'index.html'), 'utf-8');
        const transformed = await vite.transformIndexHtml(req.originalUrl, rawHtml);
        res.status(200).set({ 'Content-Type': 'text/html' }).end(transformed);
      } catch (err) {
        vite.ssrFixStacktrace(err);
        next(err);
      }
    });
  } else {
    app.use(
      express.static(distDir, {
        index: false,
        maxAge: '30d',
        immutable: true,
        setHeaders(res, filePath) {
          if (path.basename(filePath) === 'index.html') {
            res.setHeader('Cache-Control', 'no-cache');
          }
        },
      })
    );

    app.use((req, res) => {
      if (req.method !== 'GET' && req.method !== 'HEAD') {
        res.status(404).end();
        return;
      }

      if (!fs.existsSync(indexHtmlPath)) {
        res.status(503).send('Application build not found. Please run "npm run build".');
        return;
      }

      res.setHeader('Cache-Control', 'no-cache');
      res.sendFile(indexHtmlPath);
    });
  }

  app.listen(port, '0.0.0.0', () => {
    console.log(`Server listening on port ${port}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
