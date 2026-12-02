import { Router } from 'express';
import dotenv from 'dotenv';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
dotenv.config({ path: path.resolve(__dirname, '../../.env'), override: true });
dotenv.config();

/**
 * Resolves GEMINI_API_KEY from process.env or .env file on disk
 * (same resilient pattern as english-app for cPanel Passenger).
 */
export function getGeminiApiKey() {
  const key = process.env.GEMINI_API_KEY;
  if (key && !key.includes('your_') && key.trim().length > 10) {
    return key.trim();
  }

  const candidatePaths = [
    path.resolve(__dirname, '../../.env'),
    path.resolve(__dirname, '../.env'),
    path.resolve(process.cwd(), '.env'),
  ];

  for (const envPath of candidatePaths) {
    try {
      if (fs.existsSync(envPath)) {
        const content = fs.readFileSync(envPath, 'utf8');
        for (const line of content.split('\n')) {
          const trimmed = line.trim();
          if (trimmed.startsWith('GEMINI_API_KEY=')) {
            const val = trimmed.replace('GEMINI_API_KEY=', '').trim().replace(/^['"]|['"]$/g, '');
            if (val && !val.includes('your_') && val.length > 10) {
              process.env.GEMINI_API_KEY = val;
              return val;
            }
          }
        }
      }
    } catch {
      // ignore
    }
  }
  return null;
}

const DEFAULT_MODELS = [
  'gemini-3.1-flash-lite',
  'gemini-3.5-flash-lite',
  'gemini-flash-latest',
];

const SYSTEM_INSTRUCTION = `
You are an encouraging, practical UP Board Class 10 (NCERT) Study Coach helping a self-study student prepare in a focused 60-day sprint (December 2026 - January 2027) for Feb/March 2027 board exams.
Rules:
1. Keep explanations simple, clear, and exam-focused (NCERT Class 10 level). Sprinkle helpful Hindi/Hinglish if it makes concepts easier to grasp.
2. When asked about chapter selection or skipping, give smart high-yield advice based on UP Board Class 10 exam weightage.
3. Format answers cleanly with bold headings and short bullet points so the student can revise fast.
`;

const router = Router();

// POST /api/ai/study-helper
router.post('/study-helper', async (req, res) => {
  try {
    const apiKey = getGeminiApiKey();
    if (!apiKey) {
      return res.status(503).json({
        error: 'GEMINI_API_KEY is not configured. Add it to your .env or cPanel Environment Variables.',
      });
    }

    const { prompt, subject, lesson, question_type } = req.body;
    if (!prompt || !prompt.trim()) {
      return res.status(400).json({ error: 'Prompt is required' });
    }

    const contextLines = [];
    if (subject) contextLines.push(`Subject: ${subject}`);
    if (lesson) contextLines.push(`Lesson/Chapter: ${lesson}`);
    if (question_type) contextLines.push(`Question Type: ${question_type}`);

    const fullPrompt = contextLines.length > 0
      ? `[Study Context: ${contextLines.join(' | ')}]\n\nStudent Question: ${prompt.trim()}`
      : prompt.trim();

    const preferredModel = process.env.GEMINI_MODEL || 'gemini-3.1-flash-lite';
    const modelsToTry = [preferredModel, ...DEFAULT_MODELS.filter((m) => m !== preferredModel)];

    let lastError = null;
    for (const modelName of modelsToTry) {
      try {
        const url = `https://generativelanguage.googleapis.com/v1beta/models/${modelName}:generateContent`;
        const response = await fetch(url, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'X-goog-api-key': apiKey,
          },
          body: JSON.stringify({
            systemInstruction: {
              parts: [{ text: SYSTEM_INSTRUCTION }],
            },
            contents: [
              {
                role: 'user',
                parts: [{ text: fullPrompt }],
              },
            ],
          }),
        });

        const data = await response.json();
        if (!response.ok) {
          throw new Error(data?.error?.message || `HTTP ${response.status}`);
        }

        const reply = data?.candidates?.[0]?.content?.parts?.map((p) => p.text).join('') || '';
        if (!reply) {
          throw new Error('Empty response from Gemini');
        }
        return res.json({ reply, model: modelName });
      } catch (err) {
        lastError = err;
        console.warn(`[Gemini] Model ${modelName} failed: ${err.message}`);
      }
    }

    res.status(502).json({ error: lastError?.message || 'All Gemini models failed' });
  } catch (err) {
    console.error('Error in POST /api/ai/study-helper:', err);
    res.status(500).json({ error: 'AI study helper failed' });
  }
});

export default router;
