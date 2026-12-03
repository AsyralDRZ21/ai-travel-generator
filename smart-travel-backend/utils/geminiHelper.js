const { GoogleGenAI } = require('@google/genai');

// Verified working Gemini models ordered by speed & reliability
const GEMINI_MODELS = [
  'gemini-flash-lite-latest',
  'gemini-3-flash-preview',
  'gemini-3.1-flash-lite',
  'gemini-3.5-flash-lite',
  'gemini-flash-latest',
];

function getGeminiClient() {
  if (!process.env.GEMINI_API_KEY) return null;
  return new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
}

/**
 * Generates text using Gemini with automatic fallback across verified models.
 */
async function generateWithFallback(prompt) {
  const ai = getGeminiClient();
  if (!ai) {
    throw new Error('GEMINI_API_KEY is not configured');
  }

  let lastError;
  for (const model of GEMINI_MODELS) {
    try {
      const result = await ai.models.generateContent({ model, contents: prompt });
      if (result && result.text) {
        return result.text;
      }
    } catch (err) {
      console.warn(`Model ${model} failed, trying next... (${err.message?.substring(0, 80)})`);
      lastError = err;
    }
  }
  throw lastError || new Error('All Gemini models failed to respond');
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
