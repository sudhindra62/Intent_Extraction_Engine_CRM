import crypto from "crypto";
import { getDb } from "./pgDb";

export class PromptCache {
  static async get(prompt: string) {
    const promptHash = crypto.createHash("sha256").update(prompt).digest("hex");
    const db = getDb();
    const res = await db.query("SELECT payload FROM pipeline_cache WHERE prompt_hash = $1", [promptHash]);
    if (res.rows.length > 0) {
      return { schemas: res.rows[0].payload };
    }
    return null;
  }

  static async set(prompt: string, schemas: any) {
    const promptHash = crypto.createHash("sha256").update(prompt).digest("hex");
    const db = getDb();
    await db.query(
      "INSERT INTO pipeline_cache (prompt_hash, prompt, payload) VALUES ($1, $2, $3) ON CONFLICT (prompt_hash) DO UPDATE SET payload = EXCLUDED.payload",
      [promptHash, prompt, schemas]
    );
  }
}
