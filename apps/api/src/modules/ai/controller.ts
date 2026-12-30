import {
  All,
  Controller,
  Get,
  Post,
  Patch,
  HttpCode,
  Req,
  UseGuards,
  UseFilters,
} from "@nestjs/common";
import type { Request } from "express";
import type { PoolClient } from "pg";
import { z } from "zod";
import { Sessions } from "../identity/sessions";
import { Limits, Errors } from "../identity/identity";
import { Problem } from "../identity/security";
import { read } from "../trips/store";
import { context, evaluate, healthy } from "./safety";

const day = "(statement_timestamp() AT TIME ZONE 'UTC')::date";
function limit(name: string, fallback: number) {
  const n = Number(process.env[name] ?? fallback);
  return Number.isSafeInteger(n) && n >= 0 ? n : 0;
}
export async function gate(db: PoolClient, user: string) {
  const row = await db.query(
    "SELECT ai_enabled FROM user_preferences WHERE user_id=$1 AND EXISTS (SELECT FROM ai_control WHERE NOT stopped) FOR UPDATE",
    [user],
  );
  if (!row.rows[0]?.ai_enabled || process.env.AI_ENABLED !== "true")
    throw new Problem("AI_DISABLED");
  const usage = (
    await db.query(
      `SELECT requests,input_tokens+output_tokens AS tokens,(${day}+1)::timestamp AT TIME ZONE 'UTC' AS reset,${day}::text AS today FROM (SELECT 1) s LEFT JOIN ai_usage_daily ON user_id=$1 AND usage_date=${day}`,
      [user],
    )
  ).rows[0];
  const remaining = limit("AI_DAILY_TOKENS", 10000) - Number(usage.tokens);
  return {
    today: usage.today,
    remaining:
      usage.requests >= limit("AI_DAILY_REQUESTS", 100)
        ? 0
        : Math.max(0, remaining),
    reset: usage.reset,
  };
}
@Controller("v1")
@UseFilters(Errors)
@UseGuards(Limits)
export class AiController {
  constructor(private sessions: Sessions) {}
  @Get("users/me/preferences") preferences(@Req() r: Request) {
    return this.settings(r, false);
  }
  @Patch("users/me/preferences") consent(@Req() r: Request) {
    return this.settings(r, true);
  }
  private settings(r: Request, write: boolean) {
    return this.sessions.authorized(
      r.headers.authorization,
      async (db, user) => {
        if (write) {
          const { aiEnabled } = z
            .strictObject({ aiEnabled: z.boolean() })
            .parse(r.body);
          await db.query(
            "INSERT INTO user_preferences(user_id,ai_enabled) VALUES($1,$2) ON CONFLICT(user_id) DO UPDATE SET ai_enabled=$2,ai_personalization=user_preferences.ai_personalization AND $2,updated_at=now()",
            [user, aiEnabled],
          );
        } else
          await db.query(
            "INSERT INTO user_preferences(user_id) VALUES($1) ON CONFLICT DO NOTHING",
            [user],
          );
        return (
          await db.query(
            `SELECT home_currency AS "homeCurrency",unit_system AS "unitSystem",theme,travel_styles AS "travelStyles",pace,budget_level AS "budgetLevel",food_preferences AS "foodPreferences",ai_enabled AS "aiEnabled",ai_personalization AS "aiPersonalization",updated_at AS "updatedAt",'{"push":false,"email":false,"emailDigest":false,"mutedTripIds":[]}'::jsonb||notification_prefs AS "notificationPrefs" FROM user_preferences WHERE user_id=$1`,
            [user],
          )
        ).rows[0];
      },
    );
  }
  @Get("ai/status") status(@Req() r: Request) {
    return this.sessions.authorized(
      r.headers.authorization,
      async (db, user) => {
        const quota = await gate(db, user);
        return {
          enabled: true,
          providerHealthy: healthy("primary") || healthy("secondary"),
          quotaRemainingTokens: quota.remaining,
          quotaResetsAt: quota.reset,
          capabilities: ["assistant", "edit", "generate"],
        };
      },
    );
  }
  @Post("ai/check") @HttpCode(200) async check(@Req() r: Request) {
    const result = await this.sessions.authorized(
      r.headers.authorization,
      async (db, user) => {
        const quota = await gate(db, user);
        const { tripId } = z
          .strictObject({ tripId: z.uuid().optional() })
          .parse(r.body);
        if (tripId) await read(db, user, tripId);
        // One fixture exchange costs 48 input and 16 output units. The consent
        // row serializes reservations and opt-out across all API instances.
        if (quota.remaining < 64)
          throw new Problem(
            "AI_QUOTA_EXCEEDED",
            Math.max(1, Math.ceil((quota.reset.getTime() - Date.now()) / 1000)),
          );
        const notes = tripId
          ? (
              await db.query(
                "SELECT 1 FROM planning_entries WHERE trip_id=$1 AND entity_type='note' AND deleted_at IS NULL LIMIT 100",
                [tripId],
              )
            ).rows
          : [];
        await db.query(
          "INSERT INTO ai_usage_daily AS u VALUES($1,$2,1,48,16) ON CONFLICT(user_id,usage_date) DO UPDATE SET requests=u.requests+1,input_tokens=u.input_tokens+48,output_tokens=u.output_tokens+16",
          [user, quota.today],
        );
        const start = Date.now();
        const output = await evaluate(context({ notes }));
        await db.query(
          "INSERT INTO ai_checks(user_id,trip_id,provider,outcome,duration_ms,calls) VALUES($1,$2,$3,$4,$5,$6)",
          [
            user,
            tripId,
            output.provider,
            output.outcome,
            Date.now() - start,
            JSON.stringify(output.calls),
          ],
        );
        return output;
      },
    );
    // Commit usage and audit even when the provider fails.
    if (result.outcome !== "ok") throw new Problem(result.outcome);
    return { provider: result.provider };
  }
  @All(["ai/*path", "trips/:id/ai/*path", "trips/:id/documents/:doc/extract"])
  reserved(@Req() r: Request) {
    return this.sessions.authorized(
      r.headers.authorization,
      async (db, user) => {
        await gate(db, user);
        throw new Problem("NOT_FOUND");
      },
    );
  }
}
