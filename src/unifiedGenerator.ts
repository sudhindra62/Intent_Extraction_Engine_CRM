import { GoogleGenAI } from "@google/genai";
import { QuotaManager } from "./quotaManager";
import { PromptCache } from "./promptCache";
import { AIProviderManager } from "./aiProviderManager";
import { RecoveryExecutor } from "./recoveryExecutor";
import { PipelinePayloadSchema } from "./validator";

export class UnifiedGenerator {
  static async generateAll(prompt: string, ai: GoogleGenAI) {
    const cached = await PromptCache.get(prompt);
    if (cached) {
      return { source: "CACHE", data: cached.schemas, logs: ["Cache hit. Bypassed AI entirely."] };
    }

    let actualSource = "GEMINI";

    const generatorFn = async () => {
      const { source, data } = await AIProviderManager.request(`Generate all schemas for: ${prompt}`, ai);
      actualSource = source;
      return JSON.stringify(data);
    };

    const payloadSchemaDef = {
       type: "OBJECT",
       properties: {
          intent: { type: "OBJECT" },
          architecture: { type: "OBJECT" },
          database: { type: "OBJECT" },
          api: { type: "OBJECT" },
          ui: { type: "OBJECT" },
          auth: { type: "OBJECT" }
       }
    };

    // Note: PipelinePayloadSchema uses { intent, architecture ... } not { intentSchema ... }
    // We already normalized it in AIProviderManager to standard PipelinePayloadSchema (intent, architecture, database, api, ui, auth)
    
    // We'll trust AIProviderManager returned standard fields.
    const fallbackData = AIProviderManager.callLocal(prompt);

    const result = await RecoveryExecutor.execute(
       "Unified Schema Generation",
       generatorFn,
       PipelinePayloadSchema,
       payloadSchemaDef,
       fallbackData
    );

    const unifiedData = result.data as any;

    if (result.success) {
       await PromptCache.set(prompt, unifiedData);
    }

    return { 
       source: actualSource, 
       data: unifiedData,
       logs: result.logs,
       repairAttempts: result.repairAttempts,
       success: result.success,
       error: result.error
    };
  }
}

