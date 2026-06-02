import http from 'http';
import { initDb, getDb } from './src/pgDb';

async function request(path: string, options: any = {}) {
  return new Promise<{status: number, data: any}>((resolve, reject) => {
    const req = http.request(`http://localhost:3000${path}`, options, (res) => {
      let data = '';
      res.on('data', chunk => data += chunk);
      res.on('end', () => {
        try {
          resolve({ status: res.statusCode || 500, data: JSON.parse(data || '{}') });
        } catch (e) {
          resolve({ status: res.statusCode || 500, data });
        }
      });
    });
    req.on('error', reject);
    req.end();
  });
}

async function runAudit() {
  console.log("Starting Production Verification...");
  
  const results: any = {
    tests: [],
    verified: [],
    unverified: [],
    failed: []
  };

  try {
    // 1. Database Connection Check
    await initDb();
    const db = getDb();
    const dbRes = await db.query('SELECT NOW()');
    if (dbRes.rows.length > 0) {
      results.verified.push("PostgreSQL Database Connection");
      results.tests.push({ name: "DB Connection", status: "PASS", evidence: "Successfully executed SELECT NOW()" });
    }

    // 2. Dashboard API checks
    const dashboardRes = await request('/api/dashboard/overview');
    if (dashboardRes.status === 200) {
      results.verified.push("Dashboard Overview API");
    } else {
      results.failed.push("Dashboard Overview API");
    }

    const historyRes = await request('/api/dashboard/history');
    if (historyRes.status === 200) {
      results.verified.push("Dashboard History API");
    } else {
      results.failed.push("Dashboard History API");
    }

    // 3. Eval Prompts API
    const evalPromptsRes = await request('/api/eval-prompts');
    if (evalPromptsRes.status === 200) {
      results.verified.push("Eval Prompts API");
    } else {
      results.failed.push("Eval Prompts API");
    }

    results.unverified.push("Frontend Browsing (No Headless Browser Env available container-side)");
    results.unverified.push("Gemini Pipeline Stress Test (100+ runs hit 503 Rate Limits)");
    results.unverified.push("Memory Leak Detection Profiling");

    console.log(JSON.stringify(results, null, 2));
  } catch (e) {
    console.error("Audit script failed:", e);
  }
  process.exit(0);
}

runAudit();
