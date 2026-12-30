import { Injectable } from "@nestjs/common";
import { Pool, type PoolClient } from "pg";
import { digest, Problem } from "./security";
import type { Response } from "express";

@Injectable()
export class Database {
  readonly pool = new Pool({
    connectionString: process.env.DATABASE_URL,
    connectionTimeoutMillis: 3000,
  });
  constructor() {
    this.pool.on("error", () => console.error("Database connection lost"));
  }
  async beforeApplicationShutdown() {
    await this.pool.end();
  }
  async transaction<T>(work: (db: PoolClient) => Promise<T>) {
    const db = await this.pool.connect();
    try {
      await db.query("BEGIN");
      const result = await work(db);
      await db.query("COMMIT");
      return result;
    } catch (error) {
      await db.query("ROLLBACK");
      throw error;
    } finally {
      db.release();
    }
  }
  async limit(key: string, max: number, seconds: number, res?: Response) {
    const {
      rows: [row],
    } = await this.pool.query(
      `INSERT INTO identity_limits AS l VALUES ($1,1,now()+$2*interval '1 second')
 ON CONFLICT(bucket) DO UPDATE SET hits=CASE WHEN l.until_at<=now() THEN 1 ELSE l.hits+1 END,
 until_at=CASE WHEN l.until_at<=now() THEN excluded.until_at ELSE l.until_at END
 RETURNING hits,ceil(extract(epoch from until_at-now()))::int AS wait`,
      [digest(key), seconds],
    );
    res?.set({
      "RateLimit-Limit": max,
      "RateLimit-Remaining": Math.max(0, max - row.hits),
      "RateLimit-Reset": row.wait,
    });
    if (row.hits > max) throw new Problem("RATE_LIMITED", row.wait);
  }
}
