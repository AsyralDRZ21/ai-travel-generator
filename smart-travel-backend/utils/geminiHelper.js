const { GoogleGenAI } = require('@google/genai');
const Groq = require('groq-sdk');

// Verified working Gemini models ordered by speed & reliability
const GEMINI_MODELS = [
  'gemini-flash-lite-latest',
  'gemini-3-flash-preview',
  'gemini-3.1-flash-lite',
  'gemini-3.5-flash-lite',
  'gemini-flash-latest',
];

const GROQ_MODELS = [
  'openai/gpt-oss-120b',
  'openai/gpt-oss-20b',
  'qwen/qwen3.8-27b',
];

function getGeminiClient() {
  if (!process.env.GEMINI_API_KEY) return null;
  return new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
}

function getGroqClient() {
  if (!process.env.GROQ_API_KEY) return null;
  return new Groq({ apiKey: process.env.GROQ_API_KEY });
}

async function generateWithGroq(prompt) {
  const groq = getGroqClient();
  if (!groq) return null;

  let lastError;
  for (const model of GROQ_MODELS) {
    try {
      const completion = await groq.chat.completions.create({
        model,
        messages: [{ role: 'user', content: prompt }],
        temperature: 0.7,
      });
      const text = completion?.choices?.[0]?.message?.content;
      if (text) return text;
    } catch (err) {
      console.warn(`Groq model ${model} failed:`, err.message?.substring(0, 80));
      lastError = err;
    }
  }
  throw lastError || new Error('All Groq models failed');
}

/**
 * Generates text using Gemini with automatic fallback across verified models,
 * and falls back to Groq if Gemini is unavailable or geo-restricted on the server.
 */
async function generateWithFallback(prompt) {
  const ai = getGeminiClient();
  const hasGroq = Boolean(process.env.GROQ_API_KEY);

  if (!ai && !hasGroq) {
    throw new Error('Neither GEMINI_API_KEY nor GROQ_API_KEY is configured');
  }

  let lastError;
  if (ai) {
    for (const model of GEMINI_MODELS) {
      try {
        const result = await ai.models.generateContent({ model, contents: prompt });
        if (result && result.text) {
          return result.text;
        }
      } catch (err) {
        const msg = err.message || '';
        console.warn(`Model ${model} failed:`, msg.substring(0, 100));
        lastError = err;
        // Geo-location restriction applies to all Gemini models from this server IP — skip retrying others
        if (/location is not supported|FAILED_PRECONDITION/i.test(msg)) {
          break;
        }
      }
    }
  }

  if (hasGroq) {
    try {
      return await generateWithGroq(prompt);
    } catch (groqErr) {
      lastError = groqErr;
    }
  }

  throw lastError || new Error('All AI models failed to respond');
}

/**
 * Extracts and parses the first JSON object or array from an AI text response.
 */
function parseJsonFromAI(text, type = 'object') {
  if (!text) return null;
  const regex = type === 'array' ? /\[[\s\S]*\]/ : /\{[\s\S]*\}/;
  const match = text.match(regex);
  if (!match) return null;
  return JSON.parse(match[0]);
}

module.exports = {
  GEMINI_MODELS,
  getGeminiClient,
  generateWithFallback,
  parseJsonFromAI,
};
