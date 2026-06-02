import { getDb } from "./pgDb";

export class QuotaManager {
  static maxRequests = 200;

  static async init() {
    const db = getDb();
    const dateKey = new Date().toISOString().split('T')[0];
    await db.query(`
      INSERT INTO quota_tracking (date_key) 
      VALUES ($1) 
      ON CONFLICT (date_key) DO NOTHING
    `, [dateKey]);
  }

  static async getStats() {
    const db = getDb();
    const dateKey = new Date().toISOString().split('T')[0];
    const res = await db.query(`
      SELECT daily_requests, successful_requests, failed_requests, quota_remaining, estimated_cost 
      FROM quota_tracking 
      WHERE date_key = $1
    `, [dateKey]);
    
    if (res.rows.length > 0) {
      return res.rows[0];
    }
    return {
      daily_requests: 0,
      successful_requests: 0,
      failed_requests: 0,
      quota_remaining: this.maxRequests,
      estimated_cost: 0.0
    };
  }

  static async isExhausted() {
    const stats = await this.getStats();
    return stats.quota_remaining <= 0;
  }

  static async exhaustQuota() {
     const db = getDb();
     const dateKey = new Date().toISOString().split('T')[0];
     await db.query(`UPDATE quota_tracking SET quota_remaining = 0 WHERE date_key = $1`, [dateKey]);
  }

  static async recordSuccess() {
    const db = getDb();
    const dateKey = new Date().toISOString().split('T')[0];
    await db.query(`
      UPDATE quota_tracking 
      SET daily_requests = daily_requests + 1,
          successful_requests = successful_requests + 1,
          quota_remaining = GREATEST(0, quota_remaining - 1),
          estimated_cost = estimated_cost + 0.005
      WHERE date_key = $1
    `, [dateKey]);
  }

  static async recordFailure() {
    const db = getDb();
    const dateKey = new Date().toISOString().split('T')[0];
    await db.query(`
      UPDATE quota_tracking 
      SET daily_requests = daily_requests + 1,
          failed_requests = failed_requests + 1,
          quota_remaining = GREATEST(0, quota_remaining - 1),
          estimated_cost = estimated_cost + 0.005
      WHERE date_key = $1
    `, [dateKey]);
  }
}
