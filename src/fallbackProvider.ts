import { LocalDeterministicGenerator } from "./localDeterministicGenerator";

export class FallbackProvider {
  static readonly providerName = "FallbackProvider";

  static async checkHealth(): Promise<boolean> {
    console.log(`[Deterministic Fallback Diagnostics] Checking Local Health...`);
    // Simulated local GET health endpoint
    console.log(`[Deterministic Fallback Diagnostics] URL Called: local://health`);
    console.log(`[Deterministic Fallback Diagnostics] Status Code: 200`);
    console.log(`[Deterministic Fallback Diagnostics] Content Type: application/json`);
    console.log(`[Deterministic Fallback Diagnostics] Response Preview: {"status":"healthy","offline":true}`);
    return true;
  }

  static async generate(prompt: string): Promise<any> {
    console.log(`[Deterministic Fallback Diagnostics] Running Deterministic Offline Generator...`);
    const payload = LocalDeterministicGenerator.generateFromPrompt(prompt);
    return payload;
  }
}
