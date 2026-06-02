export class OpenRouterProvider {
  static readonly providerName = "OpenRouterProvider";

  static async checkHealth(): Promise<boolean> {
    const url = "https://openrouter.ai/api/v1/models";
    try {
      console.log(`[OpenRouter Diagnostics] GET URL: ${url}`);
      const response = await fetch(url, { method: "GET" });
      const contentType = response.headers.get("content-type") || "";

      console.log(`[OpenRouter Diagnostics] Status Code: ${response.status}`);
      console.log(`[OpenRouter Diagnostics] Content Type: ${contentType}`);

      const text = await response.text();
      console.log(`[OpenRouter Diagnostics] Response Preview: ${text.substring(0, 150)}`);

      if (text.trim().startsWith("<!doctype html>") || text.trim().startsWith("<html")) {
         console.error("[OpenRouter Diagnostics] Accidental HTML page detected!");
         return false;
      }

      if (!response.ok || !contentType.includes("application/json")) {
        return false;
      }
      return true;
    } catch (e) {
      console.error("[OpenRouter Diagnostics] Health check failed:", e);
      return false;
    }
  }

  static async generate(prompt: string, apiKey: string, model = "google/gemini-2.5-flash"): Promise<any> {
    const url = "https://openrouter.ai/api/v1/chat/completions";

    // Perform health check first
    const isHealthy = await this.checkHealth();
    if (!isHealthy) {
       const err = new Error("PROVIDER_CONFIGURATION_ERROR: OpenRouter provider failed pre-flight health check");
       (err as any).isConfigError = true;
       throw err;
    }

    const payload = {
      model,
      messages: [
        {
          role: "system",
          content: "You are a Pipeline Schema Generator. Generate intentSchema, architectureSchema, databaseSchema, apiSchema, uiSchema, authSchema as a single JSON object. Return ONLY the raw valid JSON payload with no markdown blocks."
        },
        {
          role: "user",
          content: prompt
        }
      ]
    };

    console.log(`[OpenRouter Diagnostics] Sending request to ${url}`);
    
    const response = await fetch(url, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Authorization": `Bearer ${apiKey}`
      },
      body: JSON.stringify(payload)
    });

    const contentType = response.headers.get("content-type") || "";
    console.log(`[OpenRouter Diagnostics] Status Code: ${response.status}`);
    console.log(`[OpenRouter Diagnostics] Content Type: ${contentType}`);

    const raw = await response.text();
    console.log(`[OpenRouter Diagnostics] Response Preview: ${raw.substring(0, 300)}`);

    if (raw.trim().startsWith("<!doctype html>") || raw.trim().startsWith("<html")) {
       const err = new Error("PROVIDER_CONFIGURATION_ERROR: Received HTML instead of JSON from OpenRouter");
       (err as any).isConfigError = true;
       throw err;
    }

    if (!response.ok) {
       throw new Error(`OpenRouter API Error (HTTP ${response.status}): ${raw.substring(0, 500)}`);
    }

    if (!contentType.includes("application/json")) {
       throw new Error(`Expected JSON but received: ${raw.substring(0, 500)}`);
    }

    const parsed = JSON.parse(raw);
    const text = parsed.choices?.[0]?.message?.content;
    if (!text) {
       throw new Error("Invalid OpenRouter response format (missing choice text content)");
    }

    return JSON.parse(text);
  }
}
