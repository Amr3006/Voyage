import { Injectable } from "@nestjs/common";
import { z } from "zod";
import { v7 } from "uuid";
import type { PoolClient } from "pg";
import { Problem, invalid, digest } from "../identity/security";
import { Database } from "../identity/database";
import { read, type Trip } from "../trips/store";
import { notify } from "../../platform/notify";
import { operation, fingerprint } from "./assistant";
import { gate } from "./controller";
import { healthy, circuits } from "./safety";

export const input = z.strictObject({
  prompt: z
    .string()
    .trim()
    .min(1)
    .max(2000)
    .refine((s) => !s.includes("\0")),
  dayDates: z.array(z.iso.date()).min(1).max(180).optional(),
  mode: z.enum(["fill_empty", "append", "replace_ideas"]).default("fill_empty"),
  constraints: z
    .strictObject({
      pace: z.enum(["relaxed", "balanced", "fast"]).optional(),
      budgetLevel: z.enum(["low", "moderate", "high"]).optional(),
      mustIncludeSavedPlaceIds: z
        .array(z.uuid().toLowerCase())
        .max(6)
        .optional(),
    })
    .default({}),
});
type Request = z.infer<typeof input>;
type Place = { id: string; name: string; version: number };
type Existing = {
  id: string;
  version: number;
  day: string;
  start: string | null;
  duration: number | null;
  end: string | null;
};
const minutes = (s: string) =>
  Number(s.slice(0, 2)) * 60 + Number(s.slice(3, 5));
export function plan(
  trip: Trip,
  r: Request,
  existing: Existing[],
  places: Place[],
) {
  const must = r.constraints.mustIncludeSavedPlaceIds ?? [];
  const dates =
    r.dayDates?.slice().sort() ??
    Array.from({ length: 180 }, (_, i) =>
      new Date(Date.parse(trip.startDate) + i * 86400000)
        .toISOString()
        .slice(0, 10),
    ).filter((d) => d <= trip.endDate);
  if (
    new Set(dates).size !== dates.length ||
    dates.some((d) => d < trip.startDate || d > trip.endDate) ||
    new Set(must).size !== must.length ||
    must.some((id) => !places.some((p) => p.id === id))
  )
    throw invalid();
  const prompt = r.prompt.toLowerCase();
  const pace =
    r.constraints.pace ??
    (/relax|slow/.test(prompt)
      ? "relaxed"
      : /fast|busy/.test(prompt)
        ? "fast"
        : "balanced");
  const limit = { relaxed: 1, balanced: 2, fast: 3 }[pace];
  const theme = /food|meal|market/.test(prompt)
    ? "Market walk"
    : /art|museum/.test(prompt)
      ? "Explore local art"
      : /park|nature|hike/.test(prompt)
        ? "Nature walk"
        : "Neighbourhood walk";
  const titles =
    r.constraints.budgetLevel === "low"
      ? ["Self-guided walk", "Picnic break", "Photo walk"]
      : [
          theme,
          r.constraints.budgetLevel === "high" ? "Guided tour" : "Local lunch",
          "Scenic stroll",
        ];
  const rank = (p: Place) =>
    must.includes(p.id)
      ? must.indexOf(p.id)
      : prompt.includes(p.name.toLowerCase())
        ? 6
        : 7;
  const pool = places.slice().sort((a, b) => rank(a) - rank(b));
  const slots = [];
  for (const dayDate of dates) {
    const day = existing.filter((x) => x.day === dayDate);
    if (day.length && r.mode === "fill_empty") continue;
    let count = day.length;
    for (const hour of [9, 12, 15, 18]) {
      if (count >= limit || slots.length >= Math.min(6, 2000 - existing.length))
        break;
      const t = hour * 60;
      if (
        day.some((x) => {
          if (!x.start) return !!x.end && minutes(x.end) > t;
          const a = minutes(x.start);
          return (
            a < t + 60 && (x.end ? minutes(x.end) : a + (x.duration ?? 60)) > t
          );
        })
      )
        continue;
      const place = pool.shift();
      slots.push({
        dayDate,
        startTime: String(hour).padStart(2, "0") + ":00",
        title: place?.name ?? titles[count],
        savedPlaceId: place?.id,
        placeVersion: place?.version,
        dayHash: fingerprint(day),
      });
      count++;
    }
    if (slots.length === 6) break;
  }
  if (!slots.length || slots.length < must.length) throw invalid();
  return slots;
}
type Slots = ReturnType<typeof plan>;
const draft = z.strictObject({
  visits: z
    .array(
      z.strictObject({
        slot: z.int().min(0).max(5),
        durationMinutes: z.literal(60),
      }),
    )
    .min(1)
    .max(6),
});
type Provider = (count: number) => unknown;
// Recorded synthetic response template, generation-v1.
const visits = [
  { slot: 0, durationMinutes: 60 },
  { slot: 1, durationMinutes: 60 },
  { slot: 2, durationMinutes: 60 },
  { slot: 3, durationMinutes: 60 },
  { slot: 4, durationMinutes: 60 },
  { slot: 5, durationMinutes: 60 },
];
const fixture: Provider = (count) => ({ visits: visits.slice(0, count) });
// Provider references are indexes into a private, pre-validated schedule.
export function generate(slots: Slots, provider: Provider = fixture) {
  for (let attempt = 0; attempt < 2; attempt++) {
    const parsed = draft.safeParse(provider(slots.length));
    if (
      !parsed.success ||
      parsed.data.visits.length !== slots.length ||
      parsed.data.visits.some((v, i) => v.slot !== i)
    )
      continue;
    return parsed.data.visits.map(({ slot, durationMinutes }) => {
      const { dayHash, placeVersion, ...args } = slots[slot];
      return operation.parse({
        command: "item.create",
        entityId: null,
        baseVersion: null,
        opId: v7(),
        groundedOn: args.savedPlaceId ? [args.savedPlaceId] : [],
        dayHash,
        placeVersion,
        args: { ...args, durationMinutes },
        rationale: args.savedPlaceId
          ? "Saved place · 1 hour · Verify opening times."
          : "Flexible activity · 1 hour.",
      });
    });
  }
  throw new Problem("AI_OUTPUT_INVALID");
}
export async function enqueue(
  db: PoolClient,
  user: string,
  trip: Trip,
  r: Request,
  key: string | undefined,
  q: Awaited<ReturnType<typeof gate>>,
) {
  const hash = digest(JSON.stringify(r)).toString("hex");
  const token = key
    ? digest(JSON.stringify([user, trip.id, key])).toString("hex")
    : null;
  const prior = (
    await db.query(
      "SELECT id,request_hash FROM ai_proposals WHERE generation_key=$1",
      [token],
    )
  ).rows[0];
  if (prior) {
    if (prior.request_hash !== hash)
      throw new Problem("IDEMPOTENCY_KEY_REUSED");
    return prior.id;
  }
  if (!healthy("primary") && !healthy("secondary"))
    throw new Problem("AI_UNAVAILABLE", 30);
  if (
    (
      await db.query(
        "SELECT 1 FROM ai_proposals p JOIN ai_conversations c ON c.id=p.conversation_id WHERE c.trip_id=$1 AND p.status='generating'",
        [trip.id],
      )
    ).rows.length >= 2
  )
    throw new Problem("RATE_LIMITED", 1);
  const existing = await db.query(
    'SELECT id,version,day_date::text AS day,start_time::text AS start,end_time::text AS "end",duration_minutes AS duration FROM itinerary_items WHERE trip_id=$1 AND deleted_at IS NULL',
    [trip.id],
  );
  const places = await db.query(
    "SELECT id,name,version FROM saved_places WHERE trip_id=$1 AND deleted_at IS NULL ORDER BY id",
    [trip.id],
  );
  const slots = plan(trip, r, existing.rows, places.rows);
  const units = 48 + Math.ceil(Buffer.byteLength(r.prompt) / 4);
  if (q.remaining < units + 96)
    throw new Problem(
      "AI_QUOTA_EXCEEDED",
      Math.max(1, Math.ceil((q.reset.getTime() - Date.now()) / 1000)),
    );
  await db.query(
    "INSERT INTO ai_usage_daily AS u VALUES($1,$2,1,$3,96) ON CONFLICT(user_id,usage_date) DO UPDATE SET requests=u.requests+1,input_tokens=u.input_tokens+excluded.input_tokens,output_tokens=u.output_tokens+96",
    [user, q.today, units],
  );
  const cid = v7(),
    id = v7();
  await db.query(
    "INSERT INTO ai_conversations(id,user_id,trip_id) VALUES($1,$2,$3)",
    [cid, user, trip.id],
  );
  await db.query(
    "INSERT INTO ai_proposals(id,conversation_id,source,status,operations,job,generation_key,request_hash) VALUES($1,$2,'generator','generating','[]',$3,$4,$5)",
    [id, cid, JSON.stringify(slots), token, hash],
  );
  await db.query(
    "INSERT INTO ai_messages(id,conversation_id,role,content,proposal_id) VALUES($1,$2,'assistant',$3,$4)",
    [
      v7(),
      cid,
      JSON.stringify([
        { type: "text", text: "Itinerary draft · Review before adding stops." },
      ]),
      id,
    ],
  );
  return id;
}

@Injectable()
export class GenerationWorker {
  constructor(private db: Database) {}
  private timer?: ReturnType<typeof setInterval>;
  private running = false;
  // Only injected by the isolated evaluation runner. No environment switch in the app.
  evaluationProvider?: (count: number) => Promise<unknown>;
  onModuleInit() {
    this.timer = setInterval(() => {
      if (this.running || process.env.AI_ENABLED !== "true") return;
      this.running = true;
      void this.db
        .transaction(async (db) => {
          const job = (
            await db.query(
              "SELECT p.id,c.user_id,c.trip_id FROM ai_proposals p JOIN ai_conversations c ON c.id=p.conversation_id WHERE p.status='generating' ORDER BY p.id LIMIT 1",
            )
          ).rows[0];
          if (!job) return;
          const { id, user_id: user, trip_id: trip } = job;
          const start = Date.now();
          let provider: keyof typeof circuits | null = null;
          try {
            if (
              !(
                await db.query(
                  "SELECT 1 FROM users WHERE id=$1 AND status='active' FOR NO KEY UPDATE",
                  [user],
                )
              ).rowCount
            )
              throw new Problem("FORBIDDEN");
            await gate(db, user);
            const t = await read(db, user, trip, "planner.write", true);
            if (t.archivedAt) throw new Problem("TRIP_ARCHIVED");
            const row = (
              await db.query(
                "SELECT job,expires_at<=clock_timestamp() AS expired FROM ai_proposals WHERE id=$1 AND status='generating' FOR UPDATE",
                [id],
              )
            ).rows[0];
            if (!row) return;
            if (row.expired) throw new Problem("PROPOSAL_EXPIRED");
            // A queued job may survive a restart or a concurrent trip edit.
            const days = (
              await db.query(
                "SELECT id,version,day_date::text AS day FROM itinerary_items WHERE trip_id=$1 AND deleted_at IS NULL",
                [trip],
              )
            ).rows;
            const slots: Slots = row.job;
            if (days.length + slots.length > 2000)
              throw new Problem("PROPOSAL_STALE");
            for (const slot of slots) {
              if (
                slot.dayDate < t.startDate ||
                slot.dayDate > t.endDate ||
                fingerprint(days.filter((d) => d.day === slot.dayDate)) !==
                  slot.dayHash ||
                (slot.savedPlaceId &&
                  !(
                    await db.query(
                      "SELECT 1 FROM saved_places WHERE trip_id=$1 AND id=$2 AND version=$3 AND deleted_at IS NULL",
                      [trip, slot.savedPlaceId, slot.placeVersion],
                    )
                  ).rowCount)
              )
                throw new Problem("PROPOSAL_STALE");
            }
            provider = healthy("primary")
              ? "primary"
              : healthy("secondary")
                ? "secondary"
                : null;
            if (!provider) throw new Problem("AI_UNAVAILABLE");
            const ops = await circuits[provider].invoke(async () => {
              if (!this.evaluationProvider) return generate(slots);
              const reply = await this.evaluationProvider(slots.length);
              return generate(slots, () => reply);
            });
            await db.query(
              "UPDATE ai_proposals SET status='pending',operations=$2,job=NULL WHERE id=$1",
              [id, JSON.stringify(ops)],
            );
            await notify(
              db,
              trip,
              user,
              "ai_proposal_ready",
              undefined,
              undefined,
              id,
            );
          } catch (e) {
            const code = e instanceof Problem ? e.code : "AI_OUTPUT_INVALID";
            if (
              !(
                await db.query(
                  "UPDATE ai_proposals SET status='failed',failure=$2,job=NULL WHERE id=$1 AND status='generating'",
                  [id, code],
                )
              ).rowCount
            )
              return;
            await db.query(
              "INSERT INTO ai_checks(user_id,trip_id,provider,outcome,duration_ms,calls) VALUES($1,$2,$3,$4,$5,'[]')",
              [
                user,
                trip,
                provider,
                code === "AI_OUTPUT_INVALID" ? code : "AI_UNAVAILABLE",
                Date.now() - start,
              ],
            );
            return;
          }
          await db.query(
            "INSERT INTO ai_checks(user_id,trip_id,provider,outcome,duration_ms,calls) VALUES($1,$2,$3,'ok',$4,'[]')",
            [user, trip, provider, Date.now() - start],
          );
        })
        .catch(() => console.error("Generation queue unavailable"))
        .finally(() => {
          this.running = false;
        });
    }, 250);
  }
  onModuleDestroy() {
    clearInterval(this.timer);
  }
}
