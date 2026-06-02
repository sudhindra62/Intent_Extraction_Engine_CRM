import { QuotaManager } from "./quotaManager";

export class GeminiProvider {
  static readonly providerName = "GeminiProvider";

  static async checkHealth(apiKey: string): Promise<boolean> {
    const url = `https://generativelanguage.googleapis.com/v1beta/models?key=${apiKey}`;
    try {
      console.log(`[Gemini Diagnostics] GET URL: https://generativelanguage.googleapis.com/v1beta/models?key=***`);
      const response = await fetch(url, { method: "GET" });
      const contentType = response.headers.get("content-type") || "";

      console.log(`[Gemini Diagnostics] Status Code: ${response.status}`);
      console.log(`[Gemini Diagnostics] Content Type: ${contentType}`);

      const text = await response.text();
      console.log(`[Gemini Diagnostics] Response Preview: ${text.substring(0, 150)}`);

      if (text.trim().startsWith("<!doctype html>") || text.trim().startsWith("<html")) {
         console.error("[Gemini Diagnostics] Accidental frontend route HTML detected!");
         return false;
      }

      if (!response.ok || !contentType.includes("application/json")) {
        return false;
      }
      return true;
    } catch (e) {
      console.error("[Gemini Diagnostics] Health check failed:", e);
      return false;
    }
  }

  static async generate(prompt: string, apiKey: string, model = "gemini-2.5-flash"): Promise<any> {
    const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${apiKey}`;
    
    // Perform health check first
    const isHealthy = await this.checkHealth(apiKey);
    if (!isHealthy) {
       const err = new Error("PROVIDER_CONFIGURATION_ERROR: Gemini provider failed pre-flight health check");
       (err as any).isConfigError = true;
       throw err;
    }

    const payload = {
      contents: [
        {
          parts: [
            {
              text: prompt
            }
          ]
        }
      ],
      generationConfig: {
        systemInstruction: {
          parts: [
            {
              text: "You are a Pipeline Schema Generator. Generate intentSchema, architectureSchema, databaseSchema, apiSchema, uiSchema, authSchema as a single JSON object. VERY IMPORTANT: ensure all 6 keys exist at the root of the JSON. Return only the raw JSON payload with no markdown formatting."
            }
          ]
        },
        responseMimeType: "application/json"
      }
    };

    console.log(`[Gemini Diagnostics] Sending generation request to https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=***`);
    
    const response = await fetch(url, {
      method: "POST",
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify(payload)
    });

    const contentType = response.headers.get("content-type") || "";
    console.log(`[Gemini Diagnostics] Status Code: ${response.status}`);
    console.log(`[Gemini Diagnostics] Content Type: ${contentType}`);

    const raw = await response.text();
    console.log(`[Gemini Diagnostics] Response Preview: ${raw.substring(0, 300)}`);

    if (raw.trim().startsWith("<!doctype html>") || raw.trim().startsWith("<html")) {
       const err = new Error("PROVIDER_CONFIGURATION_ERROR: Received HTML instead of JSON from Gemini API");
       (err as any).isConfigError = true;
       throw err;
    }

    if (!response.ok) {
       throw new Error(`Gemini API Error (HTTP ${response.status}): ${raw.substring(0, 500)}`);
    }

    if (!contentType.includes("application/json")) {
       throw new Error(`Expected JSON but received: ${raw.substring(0, 500)}`);
    }

    const parsed = JSON.parse(raw);
    
    // Parse Gemini specific response format
    const candidateText = parsed.candidates?.[0]?.content?.parts?.[0]?.text;
    if (!candidateText) {
       throw new Error("Invalid Gemini response format (missing text candidate)");
    }

    return JSON.parse(candidateText);
  }
}
