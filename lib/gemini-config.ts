/** Server-only Gemini configuration shared by all provider operations. */
export function getGeminiApiKey() {
  return process.env.GEMINI_API_KEY?.trim() || "";
}
