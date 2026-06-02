import { robustGenerateContent } from "./aiWrapper";
import { GoogleGenAI } from "@google/genai";
import { z } from "zod";

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY || "dummy_key_for_local_load_safety" });

export interface RecoveryExecutorResult<T> {
  success: boolean;
  data: T;
  error?: {
    stage: string;
    message: string;
    stack?: string;
    rootCause: string;
  };
  repairAttempts: number;
  logs: string[];
}

export class RecoveryExecutor {
  static async execute<T>(
    stage: string,
    generatorFn: () => Promise<string>,
    zodSchema: z.ZodType<any>,
    schemaSpec: any,
    fallbackData: T
  ): Promise<RecoveryExecutorResult<T>> {
    let repairAttempts = 0;
    const maxRetries = 3;
    let lastError: any = null;
    const logs: string[] = [];

    const addLog = (msg: string) => logs.push(msg);

    for (let attempt = 1; attempt <= maxRetries; attempt++) {
      try {
        if (attempt > 1) {
          await new Promise(resolve => setTimeout(resolve, Math.pow(2, attempt) * 500));
        }

        const rawResult = await generatorFn();
        
        let parsed: any;
        try {
          parsed = JSON.parse(rawResult);
        } catch (e: any) {
          addLog(`[Repair Engine Activated]`);
          repairAttempts++;
          addLog(`[Attempt ${repairAttempts}] JSON parsing failed for ${stage}. Trying manual repair.`);
          try {
             // Attempt 1: naive bracket pairing or fallback
             const match = rawResult.match(/\{[\s\S]*\}|\[[\s\S]*\]/);
             if (match) parsed = JSON.parse(match[0]);
             else throw new Error("No JSON object found");
          } catch(e2: any) {
             repairAttempts++;
             addLog(`[Attempt ${repairAttempts}] Manual JSON repair failed. Asking LLM to regenerate valid JSON only.`);
             const regenerateRes = await robustGenerateContent({
               model: "gemini-3.5-flash",
               contents: `Fix this broken JSON. Return ONLY valid JSON, nothing else.\n\n${rawResult}`,
               config: { responseMimeType: "application/json", responseSchema: schemaSpec },
             });
             parsed = JSON.parse(regenerateRes.text || "{}");
          }
        }

        const validationResult = zodSchema.safeParse(parsed);
        if (!validationResult.success) {
           addLog(`[Repair Engine Activated]`);
           repairAttempts++;
           addLog(`[Attempt ${repairAttempts}] Schema Validation Failed. Fixing.`);
           
           const errors = validationResult.error.issues.map(e => `${e.path.join('.')}: ${e.message}`).join(', ');
           const fixedRes = await robustGenerateContent({
               model: "gemini-3.5-flash",
               contents: `Fix only the validation errors. Preserve all valid content.\nBroken JSON:\n${JSON.stringify(parsed)}\n\nValidation Errors:\n${errors}`,
               config: { responseMimeType: "application/json", responseSchema: schemaSpec },
           });
           parsed = JSON.parse(fixedRes.text || "{}");
           const finalValidation = zodSchema.safeParse(parsed);
           if (!finalValidation.success) {
             throw new Error("Validation still failed after repair: " + finalValidation.error.message);
           }
        }

        addLog(`[Recovered Successfully]`);
        return {
           success: true,
           data: parsed as T,
           repairAttempts,
           logs
        };
      } catch (err: any) {
        lastError = err;
        addLog(`[Stage ${stage}] Attempt ${attempt} failed: ${err.message}`);
      }
    }

    addLog(`All retries failed for ${stage}. Using deterministic fallback.`);
    return {
       success: false,
       data: fallbackData,
       error: {
          stage,
          message: lastError?.message || "Generation failed",
          stack: lastError?.stack,
          rootCause: "All retries and repairs exhausted"
       },
       repairAttempts,
       logs
    };
  }
}
