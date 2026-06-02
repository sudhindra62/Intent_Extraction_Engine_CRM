import fs from 'fs';

let pgDbCode = fs.readFileSync('src/pgDb.ts', 'utf8');

if (!pgDbCode.includes('CREATE TABLE IF NOT EXISTS pipeline_cache')) {
  const cacheTable = `
  await db.query(\`
    CREATE TABLE IF NOT EXISTS pipeline_cache (
      prompt_hash TEXT PRIMARY KEY,
      prompt TEXT NOT NULL,
      payload JSONB NOT NULL,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    )
  \`);
`;
  pgDbCode = pgDbCode.replace('export async function initDb() {\n  const db = getDb();', 'export async function initDb() {\n  const db = getDb();\n' + cacheTable);
  fs.writeFileSync('src/pgDb.ts', pgDbCode);
}
