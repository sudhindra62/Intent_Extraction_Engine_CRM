import { GoogleGenAI } from "@google/genai";
import { QuotaManager } from "./quotaManager";

const apiKeys = (process.env.GEMINI_API_KEYS
  ? process.env.GEMINI_API_KEYS.split(",")
  : [process.env.GEMINI_API_KEY]
).filter(Boolean) as string[];

let currentKeyIndex = 0;

export async function robustGenerateContent(options: any) {
  let attempts = 0;
  const maxAttempts = Math.max(1, apiKeys.length);
  let lastError: any = null;

  while (attempts < maxAttempts) {
    const key = apiKeys[currentKeyIndex % apiKeys.length];
    if (!key) {
      currentKeyIndex = (currentKeyIndex + 1) % apiKeys.length;
      attempts++;
      continue;
    }

    const ai = new GoogleGenAI({ apiKey: key });

    try {
      const tail = key && key.length > 4 ? `***${key.slice(-4)}` : "(redacted)";
      console.log(`[robustGenerateContent] Attempting generation with API key index ${currentKeyIndex % apiKeys.length} (ends with ${tail})`);
      const res = await ai.models.generateContent(options);
      await QuotaManager.recordSuccess();
      return res;
    } catch (e: any) {
      lastError = e;
      const msg = e.message || "";
      const isQuotaError = msg.includes("429") || msg.includes("RESOURCE_EXHAUSTED") || msg.includes("quota") || msg.includes("Quota");

      if (isQuotaError && apiKeys.length > 1) {
        console.warn(`[robustGenerateContent] Key index ${currentKeyIndex % apiKeys.length} is rate-limited or exhausted (Error: ${msg}). Rotating key index.`);
        currentKeyIndex = (currentKeyIndex + 1) % apiKeys.length;
        attempts++;
        await QuotaManager.exhaustQuota();
        continue;
      }

      await QuotaManager.recordFailure();
      throw e;
    }
  }

  console.error("[robustGenerateContent] All configured Gemini API keys are exhausted.");
  throw lastError || new Error("All configured Gemini API keys are currently exhausted of quota.");
}
