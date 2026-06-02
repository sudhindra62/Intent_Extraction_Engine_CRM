import { runGenerationPipeline } from "./aiPipeline";
import { getDb } from "./pgDb";
import { ValidationEngine } from "./validator";
import { LocalDeterministicGenerator } from "./localDeterministicGenerator";
import { QuotaManager } from "./quotaManager";

export interface DeterminismResult {
  runId: string;
  determinismScore: number;
  schemaConsistency: number;
  conflictCount: number;
  duplicateCount: number;
  validationPassed: boolean;
  status: 'PASSED' | 'FAILED' | 'RECOVERED';
}

function deepEqual(obj1: any, obj2: any): boolean {
  if (obj1 === obj2) return true;
  if (typeof obj1 !== 'object' || typeof obj2 !== 'object' || obj1 == null || obj2 == null) {
    return false;
  }
  const keys1 = Object.keys(obj1);
  const keys2 = Object.keys(obj2);
  if (keys1.length !== keys2.length) return false;
  for (let key of keys1) {
    if (!keys2.includes(key) || !deepEqual(obj1[key], obj2[key])) return false;
  }
  return true;
}

async function withTimeout<T>(promise: Promise<T>, timeoutMs: number, errorMsg: string): Promise<T> {
  let timeoutHandle: NodeJS.Timeout;
  const timeoutPromise = new Promise<never>((_, reject) => {
    timeoutHandle = setTimeout(() => {
      reject(new Error(errorMsg));
    }, timeoutMs);
  });
  return Promise.race([promise, timeoutPromise]).finally(() => {
    clearTimeout(timeoutHandle);
  });
}

export class DeterministicEngine {
  private runId: string;
  private prompt: string;
  private wsClients: Set<any>;

  constructor(runId: string, prompt: string, wsClients: Set<any>) {
    this.runId = runId;
    this.prompt = prompt;
    this.wsClients = wsClients;
  }

  private broadcast(msg: any) {
    const payload = JSON.stringify(msg);
    this.wsClients.forEach(client => {
      if (client.readyState === 1) { // OPEN
        client.send(payload);
      }
    });
  }

  async runDeterminismCheck(): Promise<DeterminismResult> {
    const startTime = Date.now();
    let wasRecovered = false;

    this.broadcast({
      type: 'status',
      currentRun: `#${this.runId.slice(0, 8)}`,
      progress: '0/3 iterations',
      provider: 'Gemini Key 1',
      elapsed: '0s',
      status: 'Running',
      message: `Starting deterministic check for run ${this.runId}`
    });
    
    const results = [];
    let validationPassedAcc = true;

    for (let i = 0; i < 3; i++) {
      const iterStart = Date.now();
      const currentQuota = await QuotaManager.getStats();
      const pctProvider = currentQuota.quota_remaining > 0 ? `Gemini Key ${3 - (currentQuota.quota_remaining % 3)}` : 'Local Deterministic Mode';

      this.broadcast({
        type: 'status',
        currentRun: `#${this.runId.slice(0, 8)}`,
        progress: `${i}/3 iterations`,
        provider: pctProvider,
        elapsed: `${Math.round((Date.now() - startTime) / 1000)}s`,
        status: 'Running',
        message: `Running iteration ${i + 1}/3`
      });

      try {
        // Enforce the 30-second execution limit for the determinism check per iteration
        const payload = await withTimeout(
          runGenerationPipeline(this.prompt),
          30000,
          `Determinism Check Stage: Iteration ${i + 1} timed out at 30s`
        );
        
        // Validate
        const engine = new ValidationEngine(payload);
        const valRes = engine.runAllValidations();
        if (!valRes.valid) {
          validationPassedAcc = false;
        }

        results.push(payload);
        
        this.broadcast({
          type: 'status',
          currentRun: `#${this.runId.slice(0, 8)}`,
          progress: `${i + 1}/3 iterations`,
          provider: pctProvider,
          elapsed: `${Math.round((Date.now() - startTime) / 1000)}s`,
          status: 'Running',
          message: `Iteration ${i + 1} completed successfully.`
        });
      } catch (err: any) {
        console.warn(`Deterministic Iteration ${i + 1} failed: ${err.message}. Invoking Local Fallback.`);
        wasRecovered = true;
        
        try {
          const fallbackPayload = LocalDeterministicGenerator.generateFromPrompt(this.prompt);
          results.push(fallbackPayload);
          
          this.broadcast({
            type: 'status',
            currentRun: `#${this.runId.slice(0, 8)}`,
            progress: `${i + 1}/3 iterations`,
            provider: 'Local Deterministic Mode',
            elapsed: `${Math.round((Date.now() - startTime) / 1000)}s`,
            status: 'Running',
            message: `Iteration ${i + 1} Recovered via Local Fallback.`
          });
        } catch (fallbackErr) {
          validationPassedAcc = false;
          results.push(null);
          this.broadcast({
            type: 'error',
            message: `Iteration ${i + 1} fatal: Fallback failed.`
          });
        }
      }
    }

    this.broadcast({
      type: 'status',
      currentRun: `#${this.runId.slice(0, 8)}`,
      progress: '3/3 iterations',
      provider: results.filter(r => r !== null).length > 0 ? 'Hybrid Engine' : 'Unavailable',
      elapsed: `${Math.round((Date.now() - startTime) / 1000)}s`,
      status: 'Running',
      message: 'Analyzing differences...'
    });

    // Compare results
    let matchCount = 0;
    let totalChecks = 0;
    let conflictCount = 0;

    const validResults = results.filter(r => r !== null);
    
    if (validResults.length > 1) {
      // Compare each pair
      for (let i = 0; i < validResults.length; i++) {
        for (let j = i + 1; j < validResults.length; j++) {
           const r1 = validResults[i];
           const r2 = validResults[j];
           
           for (const key of ['intent', 'architecture', 'database', 'api', 'ui', 'auth']) {
             totalChecks++;
             if (r1 && r2 && deepEqual(r1[key as keyof typeof r1], r2[key as keyof typeof r2])) {
               matchCount++;
             } else {
               conflictCount++;
             }
           }
        }
      }
    }

    let determinismScore = 0;
    let schemaConsistency = 0;

    if (totalChecks > 0) {
      schemaConsistency = Math.round((matchCount / totalChecks) * 100);
      determinismScore = validationPassedAcc ? schemaConsistency : schemaConsistency - 10;
      if (determinismScore < 0) determinismScore = 0;
    } else if (validResults.length === 1) {
      schemaConsistency = 100;
      determinismScore = validationPassedAcc ? 100 : 90;
    }

    // Determine final status
    let finalStatus: 'PASSED' | 'FAILED' | 'RECOVERED' = 'PASSED';
    if (!validationPassedAcc && conflictCount > totalChecks * 0.5) {
      finalStatus = 'FAILED';
    } else if (wasRecovered) {
      finalStatus = 'RECOVERED';
    }

    const finalResult: DeterminismResult = {
      runId: this.runId,
      determinismScore,
      schemaConsistency,
      conflictCount,
      duplicateCount: 0,
      validationPassed: validationPassedAcc,
      status: finalStatus
    };

    this.broadcast({
      type: 'complete',
      result: finalResult,
      currentRun: `#${this.runId.slice(0, 8)}`,
      elapsed: `${Math.round((Date.now() - startTime) / 1000)}s`,
      status: finalStatus
    });

    // Store in Postgres
    try {
      const db = getDb();
      await db.query(`
        INSERT INTO determinism_metrics (run_id, determinism_score, schema_consistency, conflict_count, duplicate_count, validation_passed, status)
        VALUES ($1, $2, $3, $4, $5, $6, $7)
        ON CONFLICT (run_id) 
        DO UPDATE SET 
          determinism_score = $2, 
          schema_consistency = $3, 
          conflict_count = $4, 
          duplicate_count = $5, 
          validation_passed = $6,
          status = $7
      `, [
        finalResult.runId, 
        finalResult.determinismScore, 
        finalResult.schemaConsistency, 
        finalResult.conflictCount, 
        finalResult.duplicateCount, 
        finalResult.validationPassed,
        finalResult.status
      ]);
    } catch (err: any) {
      console.error("Failed to save to PostgreSQL", err);
    }

    return finalResult;
  }
}
