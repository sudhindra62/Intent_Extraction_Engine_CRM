import { AIProviderManager } from "./aiProviderManager";
import { FallbackProvider } from "./fallbackProvider";
import { PromptCache } from "./promptCache";
import { GoogleGenAI } from "@google/genai";

export class UnifiedGenerationEngine {
  static async generateAll(prompt: string, ai?: GoogleGenAI) {
    // Audit caches
    const cached = await PromptCache.get(prompt);
    if (cached) {
      return { source: "CACHE", data: cached.schemas, success: true };
    }

    try {
      console.log(`[UnifiedGenerationEngine] Running Schema Generation Pipeline: "${prompt}"`);
      const result = await AIProviderManager.request(prompt, ai);

      if (result.data) {
        await PromptCache.set(prompt, result.data);
      }

      return {
        source: result.source,
        data: result.data,
        success: true,
        logs: [`Successfully generated via ${result.source}`]
      };
    } catch (err: any) {
      console.error(`[UnifiedGenerationEngine] API providers exhausted. Triggering final offline local recovery generator.`);
      const localData = await FallbackProvider.generate(prompt);
      
      return {
        source: "Local Deterministic Generator",
        data: localData,
        success: true,
        logs: [`All cloud providers failed: ${err.message}. Offline local recovery fallback activated.`]
      };
    }
  }
}
