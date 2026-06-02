import { Pool } from "pg";

let pool: any = null;
let useInMemory = false;

class InMemoryDb {
  private tables: Record<string, any[]> = {
    quota_tracking: [],
    pipeline_cache: [],
    determinism_metrics: [],
    pipeline_stages: [],
    schema_repairs: [],
    runtime_validations: [],
    metrics_history: []
  };

  async query(text: string, params: any[] = []): Promise<any> {
    const q = text.trim();
    const qLower = q.toLowerCase();

    try {
      if (qLower.startsWith("create table") || qLower.startsWith("alter table")) {
        return { rows: [], rowCount: 0 };
      }

      // SELECT NOW()
      if (qLower.includes("select now()")) {
        return { rows: [{ now: new Date() }], rowCount: 1 };
      }

      // 1. Quota Tracking
      if (qLower.includes("from quota_tracking")) {
        if (qLower.startsWith("select")) {
          const dateKey = params[0];
          const rows = this.tables.quota_tracking.filter(r => r.date_key === dateKey);
          return { rows, rowCount: rows.length };
        }
      }

      if (qLower.includes("insert into quota_tracking")) {
        const dateKey = params[0];
        let row = this.tables.quota_tracking.find(r => r.date_key === dateKey);
        if (!row) {
          row = {
            id: this.tables.quota_tracking.length + 1,
            date_key: dateKey,
            daily_requests: 0,
            successful_requests: 0,
            failed_requests: 0,
            estimated_cost: 0.0,
            quota_remaining: 200,
            updated_at: new Date()
          };
          this.tables.quota_tracking.push(row);
        }
        return { rows: [row], rowCount: 1 };
      }

      if (qLower.includes("update quota_tracking")) {
        const dateKey = params[params.length - 1];
        const row = this.tables.quota_tracking.find(r => r.date_key === dateKey);
        if (row) {
          if (qLower.includes("quota_remaining = 0")) {
            row.quota_remaining = 0;
          } else if (qLower.includes("daily_requests = daily_requests + 1")) {
            row.daily_requests += 1;
            row.estimated_cost += (params[0] || 0.0);
          } else if (qLower.includes("successful_requests = successful_requests + 1")) {
            row.successful_requests += 1;
            row.quota_remaining = Math.max(0, row.quota_remaining - 1);
          } else if (qLower.includes("failed_requests = failed_requests + 1")) {
            row.failed_requests += 1;
          }
          row.updated_at = new Date();
          return { rows: [row], rowCount: 1 };
        }
        return { rows: [], rowCount: 0 };
      }

      // 2. Pipeline Cache
      if (qLower.includes("from pipeline_cache")) {
        if (qLower.startsWith("delete")) {
          this.tables.pipeline_cache = [];
          return { rows: [], rowCount: 0 };
        }
        const hash = params[0];
        const rows = this.tables.pipeline_cache.filter(r => r.prompt_hash === hash);
        return { rows, rowCount: rows.length };
      }

      if (qLower.includes("insert into pipeline_cache")) {
        const hash = params[0];
        const prompt = params[1];
        const payload = params[2];
        const existingIdx = this.tables.pipeline_cache.findIndex(r => r.prompt_hash === hash);
        const row = { prompt_hash: hash, prompt, payload, created_at: new Date() };
        if (existingIdx >= 0) {
          this.tables.pipeline_cache[existingIdx] = row;
        } else {
          this.tables.pipeline_cache.push(row);
        }
        return { rows: [row], rowCount: 1 };
      }

      // 3. Pipeline Stages
      if (qLower.includes("into pipeline_stages")) {
        const row = {
          id: this.tables.pipeline_stages.length + 1,
          run_id: params[0],
          stage_id: params[1],
          stage_name: params[2],
          started_at: params[3] || new Date(),
          completed_at: null,
          duration_ms: null,
          status: params[4],
          error: null,
          provider: null,
          created_at: new Date()
        };
        this.tables.pipeline_stages.push(row);
        return { rows: [row], rowCount: 1 };
      }

      if (qLower.includes("update pipeline_stages")) {
        if (qLower.includes("set completed_at")) {
          const runId = params[4];
          const stageId = params[5];
          const row = this.tables.pipeline_stages.find(r => r.run_id === runId && r.stage_id === stageId);
          if (row) {
            row.completed_at = params[0];
            row.duration_ms = params[1];
            row.status = params[2];
            row.error = params[3];
          }
          return { rows: row ? [row] : [], rowCount: row ? 1 : 0 };
        } else if (qLower.includes("set provider")) {
          const runId = params[0];
          const provider = params[1];
          const updated = this.tables.pipeline_stages.filter(r => r.run_id === runId);
          updated.forEach(u => u.provider = provider);
          return { rows: updated, rowCount: updated.length };
        }
      }

      if (qLower.includes("from pipeline_stages")) {
        if (qLower.includes("count(distinct run_id)")) {
          const runStates: Record<string, string> = {};
          for (const s of this.tables.pipeline_stages) {
            if (!runStates[s.run_id]) {
              runStates[s.run_id] = "SUCCESS";
            }
            if (s.status === "FAILED") {
              runStates[s.run_id] = "FAILED";
            }
          }
          const totalRuns = Object.keys(runStates).length;
          const passedRuns = Object.values(runStates).filter(st => st === "SUCCESS").length;
          const failedRuns = Object.values(runStates).filter(st => st === "FAILED").length;

          return {
            rows: [{
              total_runs: totalRuns,
              passed_runs: passedRuns,
              failed_runs: failedRuns
            }],
            rowCount: 1
          };
        }
        if (qLower.includes("stage_id = 'workflow'")) {
          const workflowStages = this.tables.pipeline_stages.filter(r => r.stage_id === 'workflow');
          const successCount = workflowStages.filter(r => r.status === 'SUCCESS' || r.status === 'REPAIRED').length;
          return {
            rows: [{
              count: workflowStages.length,
              success: successCount
            }],
            rowCount: 1
          };
        }
        if (qLower.includes("avg(duration_ms)")) {
          const successes = this.tables.pipeline_stages.filter(r => r.status === 'SUCCESS' || r.status === 'REPAIRED');
          const totalMs = successes.reduce((acc, r) => acc + (r.duration_ms || 0), 0);
          const avg = successes.length ? (totalMs / successes.length) : 0;
          return {
            rows: [{ latency: avg }],
            rowCount: 1
          };
        }
        if (qLower.includes("where run_id =")) {
          const runId = params[0];
          const rows = this.tables.pipeline_stages.filter(r => r.run_id === runId);
          return { rows, rowCount: rows.length };
        }
        // General list sorted by created_at DESC
        const rows = [...this.tables.pipeline_stages].sort((a, b) => b.created_at.getTime() - a.created_at.getTime());
        const limitStr = qLower.match(/limit\s+(\d+)/);
        const limit = limitStr ? parseInt(limitStr[1], 10) : 300;
        return { rows: rows.slice(0, limit), rowCount: Math.min(rows.length, limit) };
      }

      // 4. Schema Repairs
      if (qLower.includes("into schema_repairs")) {
        const row = {
          id: this.tables.schema_repairs.length + 1,
          run_id: params[0],
          issue_id: params[1],
          issue_type: params[2],
          severity: params[3],
          detected_at: params[4] || new Date(),
          repair_applied: params[5],
          repaired_at: params[6] || new Date(),
          success: params[7],
          strategy: params[8] || "StructuralRepair",
          error: params[9] || "",
          outcome: params[10] || "",
          latency: params[11] || 0,
          created_at: new Date()
        };
        this.tables.schema_repairs.push(row);
        return { rows: [row], rowCount: 1 };
      }

      if (qLower.includes("from schema_repairs")) {
        if (qLower.includes("count(*)")) {
          return { rows: [{ count: this.tables.schema_repairs.length }], rowCount: 1 };
        }
        if (qLower.includes("where run_id =")) {
          const runId = params[0];
          const rows = this.tables.schema_repairs.filter(r => r.run_id === runId);
          if (qLower.includes("order by detected_at")) {
            rows.sort((a, b) => new Date(a.detected_at).getTime() - new Date(b.detected_at).getTime());
          }
          return { rows, rowCount: rows.length };
        }
        // General limit list
        const rows = [...this.tables.schema_repairs].sort((a, b) => new Date(b.detected_at || 0).getTime() - new Date(a.detected_at || 0).getTime());
        const limitStr = qLower.match(/limit\s+(\d+)/);
        const limit = limitStr ? parseInt(limitStr[1], 10) : 100;
        return { rows: rows.slice(0, limit), rowCount: Math.min(rows.length, limit) };
      }

      // 5. Determinism Metrics
      if (qLower.includes("into determinism_metrics")) {
        const runId = params[0];
        const row = {
          run_id: runId,
          determinism_score: params[1],
          schema_consistency: params[2],
          conflict_count: params[3],
          duplicate_count: params[4],
          validation_passed: params[5],
          status: params[6],
          created_at: new Date()
        };
        const existingIdx = this.tables.determinism_metrics.findIndex(r => r.run_id === runId);
        if (existingIdx >= 0) {
          this.tables.determinism_metrics[existingIdx] = row;
        } else {
          this.tables.determinism_metrics.push(row);
        }
        return { rows: [row], rowCount: 1 };
      }

      if (qLower.includes("from determinism_metrics")) {
        if (qLower.includes("avg(determinism_score)")) {
          const scores = this.tables.determinism_metrics.map(r => r.determinism_score);
          const total = scores.reduce((acc, s) => acc + s, 0);
          const avg = scores.length ? (total / scores.length) : 100;
          return { rows: [{ score: avg }], rowCount: 1 };
        }
        if (qLower.includes("where run_id =")) {
          const runId = params[0];
          const rows = this.tables.determinism_metrics.filter(r => r.run_id === runId);
          return { rows, rowCount: rows.length };
        }
        // General list sorted
        const rows = [...this.tables.determinism_metrics].sort((a, b) => b.created_at.getTime() - a.created_at.getTime());
        const limitStr = qLower.match(/limit\s+(\d+)/);
        const limit = limitStr ? parseInt(limitStr[1], 10) : 50;
        return { rows: rows.slice(0, limit), rowCount: Math.min(rows.length, limit) };
      }

      // 6. Runtime Validations
      if (qLower.includes("into runtime_validations")) {
        const runId = params[0];
        const row = {
          run_id: runId,
          frontend_pass: params[1],
          backend_pass: params[2],
          database_pass: params[3],
          auth_pass: params[4],
          overall_score: params[5],
          details: params[6],
          created_at: new Date()
        };
        const existingIdx = this.tables.runtime_validations.findIndex(r => r.run_id === runId);
        if (existingIdx >= 0) {
          this.tables.runtime_validations[existingIdx] = row;
        } else {
          this.tables.runtime_validations.push(row);
        }
        return { rows: [row], rowCount: 1 };
      }

      if (qLower.includes("from runtime_validations")) {
        if (qLower.includes("count(*)")) {
          const passCount = this.tables.runtime_validations.filter(r => r.frontend_pass && r.backend_pass && r.database_pass && r.auth_pass).length;
          return {
            rows: [{
              count: this.tables.runtime_validations.length,
              pass: passCount
            }],
            rowCount: 1
          };
        }
        if (qLower.includes("where run_id =")) {
          const runId = params[0];
          const rows = this.tables.runtime_validations.filter(r => r.run_id === runId);
          return { rows, rowCount: rows.length };
        }
        const rows = [...this.tables.runtime_validations].sort((a, b) => b.created_at.getTime() - a.created_at.getTime());
        const limitStr = qLower.match(/limit\s+(\d+)/);
        const limit = limitStr ? parseInt(limitStr[1], 10) : 50;
        return { rows: rows.slice(0, limit), rowCount: Math.min(rows.length, limit) };
      }

      // 7. Metrics History
      if (qLower.includes("into metrics_history")) {
        const row = {
          id: this.tables.metrics_history.length + 1,
          timestamp: new Date(),
          success_rate: params[0],
          average_latency: params[1],
          repair_count: params[2],
          runtime_pass_rate: params[3],
          determinism_score: params[4],
          pipeline_health: params[5]
        };
        this.tables.metrics_history.push(row);
        return { rows: [row], rowCount: 1 };
      }

      if (qLower.includes("from metrics_history")) {
        const rows = [...this.tables.metrics_history].sort((a, b) => b.timestamp.getTime() - a.timestamp.getTime());
        const limitStr = qLower.match(/limit\s+(\d+)/);
        const limit = limitStr ? parseInt(limitStr[1], 10) : 50;
        return { rows: rows.slice(0, limit), rowCount: Math.min(rows.length, limit) };
      }

    } catch (e: any) {
      console.error("InMemoryDb emulation query error:", e.message, "on query:", text);
    }

    return { rows: [], rowCount: 0 };
  }
}

export function getDb() {
  if (!pool) {
    if (useInMemory) {
      pool = new InMemoryDb();
    } else {
      const connectionString = process.env.DATABASE_URL;
      try {
        pool = new Pool({
          connectionString:
            connectionString ||
            "postgresql://postgres:postgres@localhost:5432/postgres",
          connectionTimeoutMillis: 3000,
        });
      } catch (e) {
        console.warn("Could not create Postgres connection Pool, falling back to In-Memory DB.", e);
        useInMemory = true;
        pool = new InMemoryDb();
      }
    }
  }
  return pool;
}

export async function initDb() {
  let db = getDb();

  if (!useInMemory && db instanceof Pool) {
    try {
      await db.query("SELECT 1");
    } catch (err: any) {
      console.warn("Postgres connection failed. Falling back to In-Memory DB fallback mode.", err.message);
      useInMemory = true;
      pool = new InMemoryDb();
    }
  }

  db = getDb();

  await db.query(`
    CREATE TABLE IF NOT EXISTS quota_tracking (
      id SERIAL PRIMARY KEY,
      date_key TEXT UNIQUE NOT NULL,
      daily_requests INTEGER DEFAULT 0,
      successful_requests INTEGER DEFAULT 0,
      failed_requests INTEGER DEFAULT 0,
      quota_remaining INTEGER DEFAULT 200,
      estimated_cost FLOAT DEFAULT 0.0,
      updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    )
  `);

  await db.query(`
    CREATE TABLE IF NOT EXISTS pipeline_cache (
      prompt_hash TEXT PRIMARY KEY,
      prompt TEXT NOT NULL,
      payload JSONB NOT NULL,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    )
  `);

  await db.query(`
    CREATE TABLE IF NOT EXISTS determinism_metrics (
      run_id TEXT PRIMARY KEY,
      determinism_score INTEGER NOT NULL,
      schema_consistency INTEGER NOT NULL,
      conflict_count INTEGER NOT NULL,
      duplicate_count INTEGER NOT NULL,
      validation_passed BOOLEAN NOT NULL,
      status TEXT,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    )
  `);

  try {
    await db.query(`ALTER TABLE determinism_metrics ADD COLUMN IF NOT EXISTS status TEXT DEFAULT 'PASSED'`);
  } catch (err) {
    console.warn("Could not alter determinism_metrics status column (it may already exist):", err);
  }

  await db.query(`
    CREATE TABLE IF NOT EXISTS pipeline_stages (
      id SERIAL PRIMARY KEY,
      run_id TEXT NOT NULL,
      stage_id TEXT NOT NULL,
      stage_name TEXT NOT NULL,
      started_at TIMESTAMP,
      completed_at TIMESTAMP,
      duration_ms INTEGER,
      status TEXT NOT NULL,
      error TEXT,
      provider TEXT,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    )
  `);

  try {
    await db.query(`ALTER TABLE pipeline_stages ADD COLUMN IF NOT EXISTS provider TEXT`);
  } catch (err) {
    console.warn("Could not alter pipeline_stages table for provider column:", err);
  }

  await db.query(`
    CREATE TABLE IF NOT EXISTS schema_repairs (
      id SERIAL PRIMARY KEY,
      run_id TEXT NOT NULL,
      issue_id TEXT NOT NULL,
      issue_type TEXT NOT NULL,
      severity TEXT NOT NULL,
      detected_at TIMESTAMP,
      repair_applied TEXT,
      repaired_at TIMESTAMP,
      success BOOLEAN NOT NULL,
      strategy TEXT,
      error TEXT,
      outcome TEXT,
      latency INTEGER,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    )
  `);

  try {
    await db.query(`ALTER TABLE schema_repairs ADD COLUMN IF NOT EXISTS strategy TEXT`);
    await db.query(`ALTER TABLE schema_repairs ADD COLUMN IF NOT EXISTS error TEXT`);
    await db.query(`ALTER TABLE schema_repairs ADD COLUMN IF NOT EXISTS outcome TEXT`);
    await db.query(`ALTER TABLE schema_repairs ADD COLUMN IF NOT EXISTS latency INTEGER`);
  } catch (err) {
    console.warn("Could not alter schema_repairs for new columns:", err);
  }

  await db.query(`
    CREATE TABLE IF NOT EXISTS runtime_validations (
      run_id TEXT PRIMARY KEY,
      frontend_pass BOOLEAN NOT NULL,
      backend_pass BOOLEAN NOT NULL,
      database_pass BOOLEAN NOT NULL,
      auth_pass BOOLEAN NOT NULL,
      overall_score INTEGER NOT NULL,
      details JSONB,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    )
  `);

  await db.query(`
    CREATE TABLE IF NOT EXISTS metrics_history (
      id SERIAL PRIMARY KEY,
      timestamp TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      success_rate INTEGER NOT NULL,
      average_latency INTEGER NOT NULL,
      repair_count INTEGER NOT NULL,
      runtime_pass_rate INTEGER NOT NULL,
      determinism_score INTEGER NOT NULL,
      pipeline_health INTEGER NOT NULL
    )
  `);
}
