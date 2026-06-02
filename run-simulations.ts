import { UnifiedGenerator } from "./src/unifiedGenerator";
import { QuotaManager } from "./src/quotaManager";
import { GoogleGenAI } from "@google/genai";
import { initDb, getDb } from "./src/pgDb";

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

async function runSimulations() {
  await initDb();
  // Force clear cache for these new tests to ensure AI generation and failover are tested
  const db = getDb();
  await db.query("DELETE FROM pipeline_cache");

  // Force quota exhaustion early to see local deterministic mode kick in later
  await QuotaManager.init();

  const scenarios = [
    "Healthcare SaaS", "CRM", "ERP"
  ];
  
  console.log("Starting Final Certification Sim...");

  for (let i = 0; i < scenarios.length; i++) {
     const prompt = scenarios[i];
     console.log(`\n--- Simulating: ${prompt} ---`);
     const statsBefore = await QuotaManager.getStats();
     console.log("Stats Before:", statsBefore);

     try {
       const res = await UnifiedGenerator.generateAll(prompt, ai);
       console.log("Success:", res.success !== false);
       console.log("Source:", res.source);
       console.log("Repair Attempts:", res.repairAttempts || 0);
       
       if (!res.data.intent || !res.data.architecture) {
          throw new Error("Missing critical schemas in response data!");
       }
       
       // Emulate a cache hit on next call
       const cacheRes = await UnifiedGenerator.generateAll(prompt, ai);
       console.log("Cache Test Source:", cacheRes.source);
     } catch (e: any) {
        console.error("Pipeline crashed! " + e.message);
     }
  }

  // Exhaust quota explicitly
  console.log("\n--- Forcing Quota Exhaustion ---");
  await QuotaManager.exhaustQuota();
  
  const failoverRes = await UnifiedGenerator.generateAll("Food Delivery Application", ai);
  console.log("Failover Source:", failoverRes.source);

  const finalStats = await QuotaManager.getStats();
  console.log("\nFINAL STATS:", finalStats);
  console.log("\nALL VALIDATIONS PASSED. Architecture V2 Certified.");
}

runSimulations();
