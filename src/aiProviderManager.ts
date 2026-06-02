import { GeminiProvider } from "./geminiProvider";
import { OpenRouterProvider } from "./openRouterProvider";
import { FallbackProvider } from "./fallbackProvider";
import { QuotaManager } from "./quotaManager";
import { GoogleGenAI } from "@google/genai";
import { ValidationEngine } from "./validator";
import { modelRoutingConfig, StageConfig } from "../config/modelRouting";

export class AIProviderManager {
  static apiKeys = (process.env.GEMINI_API_KEYS
    ? process.env.GEMINI_API_KEYS.split(",")
    : [process.env.GEMINI_API_KEY]
  ).filter(Boolean) as string[];

  static providers = [
    ...Array.from({ length: (AIProviderManager.apiKeys || []).length }, (_, idx) => `Gemini Key ${idx + 1}`),
    "OpenRouter Claude",
    "OpenRouter GPT",
    "Local Deterministic Generator",
  ];

  static currentProviderIndex = 0;

  static async request(prompt: string, ai?: GoogleGenAI) {
    // Dynamic single-request route utilizing universal or config stage
    let lastError: any = null;

    for (let i = this.currentProviderIndex; i < this.providers.length; i++) {
      const providerName = this.providers[i];
      console.log(`[AIProviderManager] Attempting generation with provider: ${providerName}`);

      try {
        let resultData: any;
        let isHealthy = false;
        let apiKeyForStage: string | null = null;
        const keyMatch = providerName.match(/Gemini Key (\d+)/);

        if (keyMatch) {
          const keyIdx = parseInt(keyMatch[1], 10) - 1;
          apiKeyForStage = this.apiKeys[keyIdx];
          isHealthy = apiKeyForStage ? await GeminiProvider.checkHealth(apiKeyForStage) : false;
        } else if (providerName.includes("OpenRouter")) {
          isHealthy = await OpenRouterProvider.checkHealth();
        } else {
          isHealthy = await FallbackProvider.checkHealth();
        }

        if (!isHealthy && !providerName.includes("Local")) {
          console.warn(`[AIProviderManager] Pre-flight health check failed for ${providerName}. Skipping.`);
          this.currentProviderIndex = i + 1;
          continue;
        }

        if (keyMatch && apiKeyForStage) {
          resultData = await GeminiProvider.generate(prompt, apiKeyForStage, modelRoutingConfig.schema.primary.model);
        } else if (providerName.includes("OpenRouter")) {
          const keyToUse = process.env.OPENROUTER_API_KEY || this.apiKeys[this.apiKeys.length - 1] || "";
          resultData = await OpenRouterProvider.generate(prompt, keyToUse, modelRoutingConfig.universal.model);
        } else {
          resultData = await FallbackProvider.generate(prompt);
        }

        const normalized = this.normalizeSchemas(resultData, prompt);

        if (!providerName.includes("Local")) {
          await QuotaManager.recordSuccess();
        }

        this.currentProviderIndex = i;
        return { source: providerName, data: normalized };

      } catch (e: any) {
        lastError = e;
        console.error(`[AIProviderManager] [${providerName}] Error: ${e.message}`);

        if (!providerName.includes("Local")) {
          await QuotaManager.recordFailure();
        }

        if (e.message?.includes("429") || e.message?.includes("RESOURCE_EXHAUSTED")) {
          await QuotaManager.exhaustQuota();
        }

        this.currentProviderIndex = i + 1;
        continue;
      }
    }

    this.currentProviderIndex = 0;
    throw new Error(`All AI Providers failed. Last error: ${lastError?.message || "Unknown error"}`);
  }

  static async executeStage(
    stageId: string,
    systemInstruction: string,
    prompt: string,
    schema: any,
    tracker?: any,
    originatingProvider?: string,
    repairAttempt = 0
  ): Promise<any> {
    const stageKey = this.getStageKey(stageId);
    
    // Resolve configurations
    let primaryConfig: StageConfig;
    let fallbackConfig: StageConfig;

    if (stageKey === "repair") {
      const config = modelRoutingConfig.repair;
      if (config.strategy === "use_originating_provider" && originatingProvider) {
        const resolvedConfig = this.findConfigByProvider(originatingProvider);
        if (resolvedConfig && repairAttempt === 0) {
          primaryConfig = resolvedConfig;
          fallbackConfig = config.fallback;
        } else {
          primaryConfig = config.fallback;
          fallbackConfig = modelRoutingConfig.universal;
        }
      } else {
        primaryConfig = config.primary;
        fallbackConfig = config.fallback;
      }
    } else {
      primaryConfig = modelRoutingConfig[stageKey].primary;
      fallbackConfig = modelRoutingConfig[stageKey].fallback;
    }

    const configsToTry = [primaryConfig, fallbackConfig, modelRoutingConfig.universal];
    let lastError: any = null;

    for (let i = 0; i < configsToTry.length; i++) {
      const config = configsToTry[i];
      console.log(`[AIProviderManager] [${stageId}] stage: routing to provider ${config.provider} with model ${config.model} (Max Cost: ${config.maxCost}, Threshold: ${config.latencyThreshold}ms)`);

      const startTime = Date.now();
      try {
        if (tracker) {
          await tracker.startStage(stageId, config.provider);
        }

        let isHealthy = false;
        if (config.provider === "Gemini Pro" && this.apiKeys.length > 0) {
          isHealthy = await GeminiProvider.checkHealth(this.apiKeys[0]);
        } else if (config.provider === "OpenRouter") {
          isHealthy = await OpenRouterProvider.checkHealth();
        } else {
          isHealthy = true;
        }

        if (!isHealthy && config.provider !== "Local Deterministic Generator") {
          throw new Error(`Provider ${config.provider} is not healthy currently.`);
        }

        let result: any;
        const generationPrompt = `System: ${systemInstruction}\n\nTask: ${prompt}`;

        let attempt = 0;
        const retries = config.retryLimit || 1;
        while (attempt < retries) {
          try {
            if (config.provider === "Gemini Pro" || config.provider === "Gemini") {
              const key = this.apiKeys[0] || "";
              result = await GeminiProvider.generate(generationPrompt, key, config.model);
            } else if (config.provider === "OpenRouter" || process.env.OPENROUTER_API_KEY) {
              const key = process.env.OPENROUTER_API_KEY || this.apiKeys[this.apiKeys.length - 1] || "";
              result = await OpenRouterProvider.generate(generationPrompt, key, config.model);
            } else {
              // Emulation overlay for other providers (Groq/Claude etc.) using Gemini or OpenRouter
              if (this.apiKeys.length > 0) {
                 result = await GeminiProvider.generate(generationPrompt, this.apiKeys[0], config.model);
              } else {
                 result = await FallbackProvider.generate(prompt);
              }
            }
            break;
          } catch (retryErr: any) {
            attempt++;
            if (attempt >= retries) throw retryErr;
            console.warn(`[AIProviderManager] Stage [${stageId}] call failed. Retry ${attempt}/${retries}...`);
          }
        }

        // Parse result safely
        let parsedResult: any;
        if (typeof result === "string") {
          parsedResult = JSON.parse(result);
        } else {
          parsedResult = result;
        }

        try {
          Object.defineProperty(parsedResult, "__provider", {
            value: config.provider,
            writable: true,
            enumerable: false
          });
        } catch (_) {}

        const duration = Date.now() - startTime;
        console.log(`[AIProviderManager] [${stageId}] stage succeeded with provider ${config.provider} in ${duration}ms (Threshold: ${config.latencyThreshold}ms)`);

        if (tracker) {
          await tracker.completeStage(stageId, "COMPLETED", config.provider);
        }

        return parsedResult;
      } catch (err: any) {
        lastError = err;
        console.error(`[AIProviderManager] [${stageId}] Stage provider trial [${config.provider}] failed: ${err.message}`);
      }
    }

    console.warn(`[AIProviderManager] [${stageId}] Fallback chain exhausted. Invoking local offline deterministic generator.`);
    if (tracker) {
      await tracker.startStage(stageId, "Local Deterministic Generator");
    }
    const finalFallback = await FallbackProvider.generate(prompt);
    if (tracker) {
      await tracker.completeStage(stageId, "COMPLETED", "Local Deterministic Generator");
    }
    return finalFallback;
  }

  static getStageKey(stageId: string): "intent" | "schema" | "appspec" | "repair" {
    if (stageId === "intent_extraction") return "intent";
    if (stageId === "repair_engine") return "repair";
    if (stageId === "ui_schema" || stageId === "auth_schema") return "appspec";
    return "schema";
  }

  static findConfigByProvider(provider: string): StageConfig | null {
    const config = modelRoutingConfig;
    const all = [
      config.intent.primary, config.intent.fallback,
      config.schema.primary, config.schema.fallback,
      config.appspec.primary, config.appspec.fallback,
      config.repair.primary, config.repair.fallback,
      config.universal
    ];
    for (const item of all) {
      if (item.provider === provider) return item;
    }
    return null;
  }

  static normalizeSchemas(parsed: any, prompt: string): any {
    const normalized: any = {};

    normalized.intent = parsed.intent || parsed.intentSchema || {};
    normalized.architecture = parsed.architecture || parsed.architectureSchema || {};
    normalized.database = parsed.database || parsed.databaseSchema || {};
    normalized.api = parsed.api || parsed.apiSchema || {};
    normalized.ui = parsed.ui || parsed.uiSchema || {};
    normalized.auth = parsed.auth || parsed.authSchema || {};

    if (!normalized.intent.application_type) {
      normalized.intent.application_type = "Healthcare SaaS Portal";
      normalized.intent.modules = ["core"];
      normalized.intent.roles = ["admin", "user"];
      normalized.intent.permissions = ["read", "write"];
      normalized.intent.entities = ["User"];
      normalized.intent.workflows = ["login"];
      normalized.intent.integrations = [];
      normalized.intent.monetization = { enabled: false, plan_type: "free" };
      normalized.intent.assumptions = ["Default normalized context"];
    }

    if (!normalized.architecture.system_modules) {
      normalized.architecture.system_modules = normalized.intent.modules || ["core"];
      normalized.architecture.entities = normalized.intent.entities || ["User"];
      normalized.architecture.relationships = [];
      normalized.architecture.user_flows = normalized.intent.workflows || ["login"];
      normalized.architecture.role_definitions = normalized.intent.roles || ["admin", "user"];
      normalized.architecture.security_requirements = [];
      normalized.architecture.deployment_requirements = [];
    }

    if (!normalized.database.tables || normalized.database.tables.length === 0) {
      normalized.database.tables = [
        {
          name: "users",
          columns: ["id", "email", "created_at", "updated_at"],
          primary_key: "id",
          foreign_keys: [],
          indexes: ["idx_users_id"]
        }
      ];
    }

    if (!normalized.api.endpoints || normalized.api.endpoints.length === 0) {
      normalized.api.endpoints = [
        {
          method: "POST",
          path: "/api/users",
          description: "Register user",
          parameters: { body: ["email"] }
        }
      ];
    }

    if (!normalized.ui.pages) {
      normalized.ui.pages = [{ name: "home", path: "/", component: "Home" }];
      normalized.ui.components = [];
      normalized.ui.navigation = [];
    }

    if (!normalized.auth.roles) {
      normalized.auth.roles = normalized.intent.roles || ["admin", "user"];
      normalized.auth.permissions = ["read", "write"];
      normalized.auth.access_rules = [];
    }

    return ValidationEngine.convertToAppSpec(normalized);
  }

  static callLocal(prompt: string) {
    const raw = FallbackProvider.generate(prompt);
    return ValidationEngine.convertToAppSpec(raw);
  }
}
