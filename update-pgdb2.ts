import fs from "fs";

let pgDbCode = fs.readFileSync("src/pgDb.ts", "utf8");

if (!pgDbCode.includes('CREATE TABLE IF NOT EXISTS quota_tracking')) {
  const quotaTable = \`
  await db.query(\\\`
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
  \\\`);
\`;
  pgDbCode = pgDbCode.replace('export async function initDb() {\\n  const db = getDb();', 'export async function initDb() {\\n  const db = getDb();\\n' + quotaTable);
  fs.writeFileSync("src/pgDb.ts", pgDbCode);
}
