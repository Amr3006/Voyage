import {
  Controller,
  Get,
  Post,
  Delete,
  Req,
  Res,
  HttpCode,
  UseGuards,
  UseFilters,
} from "@nestjs/common";
import { z } from "zod";
import { v7 } from "uuid";
import type { PoolClient } from "pg";
import type { Request, Response } from "express";
import { Limits, Errors } from "../identity/identity";
import { Sessions } from "../identity/sessions";
import { Problem, invalid, digest } from "../identity/security";
import { read } from "../trips/store";
import { filters, decodeCursor, encodeCursor } from "../trips/validation";
import { MutationService } from "../trips/mutations";
import { enqueue, input } from "./generation";
import { gate } from "./controller";
import { applySelected, runFixture, type Operation } from "./assistant";
const id = z.uuid().toLowerCase();
const conversation =
  'id,trip_id AS "tripId",created_at AS "createdAt",updated_at AS "updatedAt"';
const status =
  "CASE WHEN p.status='pending' AND p.expires_at<=clock_timestamp() THEN 'expired' ELSE p.status END";
const proposal = `SELECT p.id,c.trip_id AS "tripId",p.source,p.conversation_id AS "conversationId",${status} AS status,coalesce(p.failure,'Itinerary changes') AS summary,p.operations,p.created_at AS "createdAt",p.expires_at AS "expiresAt" FROM ai_proposals p JOIN ai_conversations c ON p.conversation_id=c.id WHERE c.user_id=$1`;
const messages = "ai/conversations/:cid/messages",
  proposals = "ai/proposals/:pid",
  chats = "trips/:trip/ai/conversations";
async function scope(db: PoolClient, user: string, r: Request, edit = false) {
  const { trip, cid, pid } = r.params;
  const key = id.parse(trip ?? cid ?? pid);
  const lookup = cid
    ? "SELECT trip_id FROM ai_conversations WHERE user_id=$1 AND id=$2"
    : "SELECT trip_id FROM ai_conversations c JOIN ai_proposals p ON c.id=p.conversation_id WHERE c.user_id=$1 AND p.id=$2";
  const tripId = trip
    ? key
    : (await db.query(lookup, [user, key])).rows[0]?.trip_id;
  if (!tripId) throw new Problem("NOT_FOUND");
  const t = await read(
    db,
    user,
    tripId,
    edit ? "planner.write" : "trip.read",
    true,
  );
  if (edit && t.archivedAt) throw new Problem("TRIP_ARCHIVED");
  return t;
}
async function one(db: PoolClient, user: string, key: string) {
  const row = (await db.query(proposal + " AND p.id=$2", [user, key])).rows[0];
  if (!row) throw new Problem("NOT_FOUND");
  return row;
}
function page(user: string, r: Request) {
  const { cursor, limit } = filters
    .pick({ cursor: true, limit: true })
    .parse({ cursor: r.query.cursor, limit: r.query.limit });
  const key = user + r.path + String(r.query.status ?? "");
  return {
    limit,
    after: decodeCursor(cursor, key),
    list(rows: { id: string }[]) {
      return {
        data: rows.slice(0, limit),
        page: {
          limit,
          nextCursor:
            rows.length > limit ? encodeCursor(rows[limit - 1].id, key) : null,
        },
      };
    },
  };
}
type Event = { event: string; data: object };
@Controller("v1")
@UseFilters(Errors)
@UseGuards(Limits)
export class Chat {
  constructor(
    private sessions: Sessions,
    private mutations: MutationService,
  ) {}
  private access<T>(
    r: Request,
    work: (
      db: PoolClient,
      user: string,
      quota: Awaited<ReturnType<typeof gate>>,
    ) => Promise<T>,
  ) {
    return this.sessions.authorized(r.headers.authorization, async (db, user) =>
      work(db, user, await gate(db, user)),
    );
  }
  @Post("trips/:trip/ai/generate-itinerary") @HttpCode(202) generate(
    @Req() r: Request,
  ) {
    return this.access(r, async (db, user, q) => {
      const trip = await scope(db, user, r, true);
      const key = z
        .string()
        .min(8)
        .max(128)
        .optional()
        .parse(r.get("Idempotency-Key"));
      return one(
        db,
        user,
        await enqueue(db, user, trip, input.parse(r.body), key, q),
      );
    });
  }
  @Post(chats) create(@Req() r: Request) {
    return this.access(r, async (db, user) => {
      const trip = await scope(db, user, r);
      return (
        await db.query(
          "INSERT INTO ai_conversations(id,user_id,trip_id) VALUES($1,$2,$3) RETURNING " +
            conversation,
          [v7(), user, trip.id],
        )
      ).rows[0];
    });
  }
  @Get(chats) list(@Req() r: Request) {
    return this.access(r, async (db, user) => {
      const trip = await scope(db, user, r);
      return {
        data: (
          await db.query(
            "SELECT " +
              conversation +
              " FROM ai_conversations WHERE user_id=$1 AND trip_id=$2 ORDER BY updated_at DESC,id DESC",
            [user, trip.id],
          )
        ).rows,
      };
    });
  }
  @Delete("ai/conversations/:cid") @HttpCode(204) clear(@Req() r: Request) {
    return this.access(r, async (db, user) => {
      await scope(db, user, r);
      await db.query(
        "DELETE FROM ai_conversations WHERE id=$1 AND user_id=$2",
        [r.params.cid, user],
      );
    });
  }
  @Get(messages) history(@Req() r: Request) {
    return this.access(r, async (db, user) => {
      await scope(db, user, r);
      const p = page(user, r);
      return p.list(
        (
          await db.query(
            'SELECT id,role,content,proposal_id AS "proposalId",created_at AS "createdAt" FROM ai_messages WHERE conversation_id=$1 AND ($2::uuid IS NULL OR id<$2) ORDER BY id DESC LIMIT $3',
            [r.params.cid, p.after, p.limit + 1],
          )
        ).rows,
      );
    });
  }
  @Post(messages) async send(@Req() r: Request, @Res() res: Response) {
    const events = await this.access(
      r,
      async (db, user, q): Promise<Event[] | null> => {
        const trip = await scope(db, user, r);
        const { content, clientMessageId } = z
          .strictObject({
            content: z
              .string()
              .trim()
              .min(1)
              .max(4000)
              .refine((s) => !s.includes("\0")),
            clientMessageId: id.optional(),
          })
          .parse(r.body);
        const cid = r.params.cid;
        const requestKey = z
          .string()
          .min(8)
          .max(128)
          .optional()
          .parse(r.get("Idempotency-Key"));
        if (clientMessageId || requestKey) {
          const prior = (
            await db.query(
              "SELECT u.content,u.client_id,u.request_key,a.events,a.proposal_id FROM ai_messages u JOIN ai_messages a USING(conversation_id,client_id) WHERE u.conversation_id=$1 AND (u.client_id=$2 OR u.request_key=$3) AND u.role='user' AND a.role='assistant'",
              [cid, clientMessageId, requestKey],
            )
          ).rows[0];
          if (prior) {
            if (
              prior.content[0].text !== content ||
              (clientMessageId && prior.client_id !== clientMessageId) ||
              (requestKey && prior.request_key !== requestKey)
            )
              throw new Problem("IDEMPOTENCY_KEY_REUSED");
            if (prior.proposal_id) {
              if (trip.myRole === "viewer") throw new Problem("FORBIDDEN");
              if (trip.archivedAt) throw new Problem("TRIP_ARCHIVED");
            } else if (prior.events.some((e: Event) => e.event === "proposal"))
              throw new Problem("PROPOSAL_EXPIRED");
            return prior.events;
          }
        }
        const inputTokens = 48 + Math.ceil(Buffer.byteLength(content) / 4);
        if (q.remaining < inputTokens + 16)
          throw new Problem(
            "AI_QUOTA_EXCEEDED",
            Math.max(1, Math.ceil((q.reset.getTime() - Date.now()) / 1000)),
          );
        const start = Date.now();
        const result = await runFixture(
          db,
          trip,
          content,
          q.remaining - inputTokens,
        );
        const outputTokens = Math.max(
          16,
          Math.ceil(Buffer.byteLength(result?.answer ?? "") / 4),
        );
        if (q.remaining < inputTokens + outputTokens)
          throw new Problem("AI_QUOTA_EXCEEDED");
        await db.query(
          "INSERT INTO ai_usage_daily AS u VALUES($1,$2,1,$3,$4) ON CONFLICT(user_id,usage_date) DO UPDATE SET requests=u.requests+1,input_tokens=u.input_tokens+excluded.input_tokens,output_tokens=u.output_tokens+excluded.output_tokens",
          [user, q.today, inputTokens, outputTokens],
        );
        await db.query(
          "INSERT INTO ai_checks(user_id,trip_id,provider,outcome,duration_ms,calls) VALUES($1,$2,$3,$4,$5,$6)",
          [
            user,
            trip.id,
            result?.provider,
            result ? "ok" : "AI_UNAVAILABLE",
            Date.now() - start,
            JSON.stringify(result?.calls ?? []),
          ],
        );
        if (!result) return null;
        const { operations, answer, citations, calls } = result;
        const proposalId = operations.length ? v7() : null;
        if (proposalId)
          await db.query(
            "INSERT INTO ai_proposals(id,conversation_id,operations) VALUES($1,$2,$3)",
            [proposalId, cid, JSON.stringify(operations)],
          );
        const question = v7(),
          messageId = v7();
        const stream: Event[] = calls.map((c) => ({
          event: "tool_status",
          data: { tool: c.tool, status: "done" },
        }));
        for (const text of answer.match(/[\s\S]{1,48}/gu) ?? [])
          stream.push({ event: "token", data: { text } });
        if (proposalId)
          stream.push({ event: "proposal", data: { proposalId } });
        stream.push({
          event: "done",
          data: { messageId, citations, usage: { inputTokens, outputTokens } },
        });
        await db.query(
          `INSERT INTO ai_messages(id,conversation_id,client_id,role,content,proposal_id,events,request_key) VALUES($1,$3,$4,'user',$5,NULL,NULL,$9),($2,$3,$4,'assistant',$6,$7,$8,$9)`,
          [
            question,
            messageId,
            cid,
            clientMessageId ?? v7(),
            JSON.stringify([{ type: "text", text: content }]),
            JSON.stringify([
              { type: "text", text: answer },
              ...citations.map((c) => ({ type: "citation", ...c })),
            ]),
            proposalId,
            JSON.stringify(stream),
            requestKey,
          ],
        );
        await db.query(
          "UPDATE ai_conversations SET updated_at=now() WHERE id=$1",
          [cid],
        );
        return stream;
      },
    );
    if (!events) throw new Problem("AI_UNAVAILABLE", 30);
    res
      .status(200)
      .set({
        "Content-Type": "text/event-stream; charset=utf-8",
        "X-Accel-Buffering": "no",
      })
      .flushHeaders();
    for (const e of events) {
      if (res.destroyed) return;
      res.write(
        "event: " + e.event + "\ndata: " + JSON.stringify(e.data) + "\n\n",
      );
      await new Promise<void>((resolve) => setImmediate(resolve));
    }
    res.end();
  }
  @Get("trips/:trip/ai/proposals") proposalsFor(@Req() r: Request) {
    return this.access(r, async (db, user) => {
      const t = await scope(db, user, r);
      const p = page(user, r);
      const filter = z
        .enum([
          "generating",
          "failed",
          "pending",
          "expired",
          "applied",
          "partially_applied",
          "stale",
          "rejected",
        ])
        .optional()
        .parse(r.query.status);
      return p.list(
        (
          await db.query(
            proposal +
              ` AND c.trip_id=$2 AND ($3::uuid IS NULL OR p.id<$3) AND ($4::text IS NULL OR ${status}=$4) ORDER BY p.id DESC LIMIT $5`,
            [user, t.id, p.after, filter, p.limit + 1],
          )
        ).rows,
      );
    });
  }
  @Get(proposals) detail(@Req() r: Request) {
    return this.access(r, async (db, user) => {
      await scope(db, user, r);
      return one(db, user, id.parse(r.params.pid));
    });
  }
  @Post(proposals + "/approve") @HttpCode(200) approve(@Req() r: Request) {
    return this.decide(r, false);
  }
  @Post(proposals + "/reject") @HttpCode(200) reject(@Req() r: Request) {
    return this.decide(r, true);
  }
  private decide(r: Request, reject: boolean) {
    return this.access(r, async (db, user) => {
      const trip = await scope(db, user, r, !reject);
      const key = id.parse(r.params.pid);
      const lock = (
        await db.query(
          "SELECT decision_key,decision_hash,result FROM ai_proposals WHERE id=$1 FOR UPDATE",
          [key],
        )
      ).rows[0];
      const p = await one(db, user, key);
      const chosen = reject
        ? []
        : z.strictObject({ approvedOpIds: z.array(id).max(6) }).parse(r.body)
            .approvedOpIds;
      const token = z
        .string()
        .min(8)
        .max(128)
        .optional()
        .parse(r.get("Idempotency-Key"));
      const hash = digest(JSON.stringify({ chosen, reject })).toString("hex");
      if (token && lock.decision_key === token) {
        if (hash !== lock.decision_hash)
          throw new Problem("IDEMPOTENCY_KEY_REUSED");
        return lock.result;
      }
      if (p.status === "expired") throw new Problem("PROPOSAL_EXPIRED");
      if (p.status !== "pending") throw new Problem("PROPOSAL_STALE");
      const ops: Operation[] = p.operations;
      const selected = ops.filter((op) => chosen.includes(op.opId));
      if (selected.length !== chosen.length) throw invalid();
      const results = await applySelected(
        db,
        user,
        trip,
        this.mutations,
        selected,
      );
      const applied = results.filter((row) => row.status === "applied").length;
      const outcome = !chosen.length
        ? "rejected"
        : !applied
          ? "stale"
          : applied === ops.length
            ? "applied"
            : "partially_applied";
      p.status = outcome;
      const response = reject ? p : { proposal: p, results };
      await db.query(
        "UPDATE ai_proposals SET status=$2,decided_at=now(),decision_key=$3,decision_hash=$4,result=$5 WHERE id=$1",
        [key, outcome, token, hash, response],
      );
      await db.query(
        "INSERT INTO audit_events(trip_id,actor_user_id,action,entity_type,entity_id) VALUES($1,$2,$3,'ai_proposal',$4)",
        [trip.id, user, "proposal." + outcome, key],
      );
      return response;
    });
  }
}
