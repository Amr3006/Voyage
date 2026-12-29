import { notify } from "../../platform/notify";
import {
  Controller,
  Get,
  Post,
  Delete,
  Patch,
  Req,
  Res,
  HttpCode,
  UseFilters,
  UseGuards,
  Param,
} from "@nestjs/common";
import type { Request, Response } from "express";
import type { PoolClient } from "pg";
import { z } from "zod";
import { v7 } from "uuid";
import { Database } from "../identity/database";
import { Errors, Limits } from "../identity/identity";
import { Sessions } from "../identity/sessions";
import {
  digest,
  email,
  mailToken,
  Problem,
  invalid,
} from "../identity/security";
import { members, read } from "./store";
import { record } from "../../platform/changes";

const role = z.enum(["viewer", "editor"]);
const create = z.strictObject({
  kind: z.literal("email"),
  email,
  role,
  expiresInDays: z.int().min(1).max(30).default(7),
  maxUses: z.int().min(1).max(50).optional(),
});
const pending = "i.status='pending' AND i.expires_at>clock_timestamp()";
const previews = `SELECT t.title AS "tripTitle",t.destination_name AS "destinationName",t.start_date::text AS "startDate", t.end_date::text AS "endDate",
u.display_name AS "inviterName", i.role, i.status, left(i.email::text,1)||'***@'||split_part(i.email::text,'@',2) AS "requiresEmail",
(SELECT count(*)::int FROM trip_members WHERE trip_id=t.id AND deleted_at IS NULL) AS "memberCount"
FROM invitations i JOIN trips t ON i.trip_id=t.id JOIN users u ON u.id=i.invited_by WHERE t.deleted_at IS NULL AND ${pending}`;
async function invitations(db: PoolClient, id: string) {
  return (
    await db.query(
      `SELECT i.id,i.trip_id AS "tripId",i.kind,i.email,i.role,i.status,i.max_uses AS "maxUses",i.use_count AS "useCount",
i.expires_at AS "expiresAt",i.created_at AS "createdAt",json_build_object('id',m.id,'userId',m.user_id,'displayName',CASE WHEN m.deleted_at IS NULL THEN u.display_name ELSE 'Former member' END,'kind',m.kind,'role',m.role,'colorToken',m.color_token,'joinedAt',m.joined_at,'version',m.version) AS "invitedBy"
FROM invitations i JOIN trip_members m ON m.id=i.inviter_member_id JOIN users u ON u.id=i.invited_by WHERE i.trip_id=$1 AND ${pending} ORDER BY i.created_at DESC`,
      [id],
    )
  ).rows;
}
// Sessions.authorized locks the user, serialising retries across all trips.
async function once(
  db: PoolClient,
  user: string,
  req: Request,
  res: Response,
  path: string,
  input: unknown,
  status: number,
  work: () => Promise<unknown>,
) {
  const key = z
    .string()
    .min(8)
    .max(128)
    .optional()
    .parse(req.get("Idempotency-Key"));
  if (!key) return work();
  const hash = digest(JSON.stringify([path, input])).toString("hex");
  await db.query(
    "DELETE FROM idempotency_keys WHERE user_id=$1 AND key=$2 AND created_at<=now()-interval '24 hours'",
    [user, key],
  );
  const prior = (
    await db.query(
      "SELECT * FROM idempotency_keys WHERE user_id=$1 AND key=$2",
      [user, key],
    )
  ).rows[0];
  if (prior) {
    if (prior.path !== path || prior.request_hash !== hash)
      throw new Problem("IDEMPOTENCY_KEY_REUSED");
    if (status === 200)
      await read(db, user, prior.response_body.trip.id, "trip.read", true);
    res.set("Idempotency-Replayed", "true");
    return prior.response_body;
  }
  const result = await work();
  await db.query(
    "INSERT INTO idempotency_keys(user_id,key,method,path,request_hash,response_status,response_body) VALUES($1,$2,'POST',$3,$4,$5,$6)",
    [user, key, path, hash, status, result],
  );
  return result;
}

@Controller("v1")
@UseFilters(Errors)
@UseGuards(Limits)
export class Collaboration {
  constructor(
    private sessions: Sessions,
    private database: Database,
  ) {}
  @Get("trips/:id/invitations")
  list(@Req() req: Request) {
    return this.sessions.authorized(
      req.headers.authorization,
      async (db, user) => {
        const { id } = await read(
          db,
          user,
          z.uuid().parse(req.params.id),
          "invitations.manage",
          true,
        );
        return { data: await invitations(db, id) };
      },
    );
  }
  @Post("trips/:id/invitations")
  invite(@Req() req: Request, @Res({ passthrough: true }) res: Response) {
    return this.sessions.authorized(
      req.headers.authorization,
      async (db, user) => {
        const { id, archivedAt } = await read(
          db,
          user,
          z.uuid().parse(req.params.id),
          "invitations.manage",
          true,
        );
        const input = create.parse(req.body);
        return once(
          db,
          user,
          req,
          res,
          "/trips/" + id + "/invitations",
          input,
          201,
          async () => {
            if (archivedAt) throw new Problem("TRIP_ARCHIVED");
            if ((await invitations(db, id)).length >= 50) throw invalid();
            const invitation = v7();
            await db.query(
              `INSERT INTO invitations(id,trip_id,kind,email,role,token_hash,expires_at,invited_by,inviter_member_id)
SELECT $1,$2,'email',$3,$4,$5,now()+$6*interval '1 day',$7,id FROM trip_members WHERE trip_id=$2 AND user_id=$7 AND deleted_at IS NULL`,
              [
                invitation,
                id,
                input.email,
                input.role,
                digest(mailToken("invite:" + invitation)),
                input.expiresInDays,
                user,
              ],
            );
            await db.query(
              "INSERT INTO audit_events(trip_id,actor_user_id,action,entity_type,entity_id) VALUES($1,$2,'invitation.create','invitation',$3)",
              [id, user, invitation],
            );
            await notify(
              db,
              id,
              user,
              "invitation_received",
              undefined,
              input.email,
            );
            return (await invitations(db, id)).find((i) => i.id === invitation);
          },
        );
      },
    );
  }
  @Delete("trips/:id/invitations/:invite")
  @HttpCode(204)
  revoke(@Req() req: Request) {
    return this.sessions.authorized(
      req.headers.authorization,
      async (db, user) => {
        const { id, archivedAt } = await read(
          db,
          user,
          z.uuid().parse(req.params.id),
          "invitations.manage",
          true,
        );
        if (archivedAt) throw new Problem("TRIP_ARCHIVED");
        if (
          !(
            await db.query(
              `UPDATE invitations i SET status='revoked' WHERE trip_id=$1 AND id=$2 AND ${pending}`,
              [id, z.uuid().parse(req.params.invite)],
            )
          ).rowCount
        )
          throw new Problem("NOT_FOUND");
      },
    );
  }
  @Get("users/me/invitations")
  mine(@Req() req: Request) {
    return this.sessions.authorized(
      req.headers.authorization,
      async (db, user) => ({
        data: (
          await db.query(
            previews +
              " AND i.email=(SELECT email FROM users WHERE id=$1 AND email_verified_at IS NOT NULL)",
            [user],
          )
        ).rows,
      }),
    );
  }
  @Get("invitations/:token")
  async preview(@Param("token") token: string) {
    const hash = digest(token);
    const result = await this.database.pool.query(
      previews + " AND i.token_hash=$1",
      [hash],
    );
    if (result.rowCount) return result.rows[0];
    throw new Problem(
      (
        await this.database.pool.query(
          "SELECT 1 FROM invitations WHERE token_hash=$1",
          [hash],
        )
      ).rowCount
        ? "INVITATION_EXPIRED"
        : "INVITATION_INVALID",
    );
  }
  @Post("invitations/:token/accept")
  @HttpCode(200)
  accept(@Req() req: Request, @Res({ passthrough: true }) res: Response) {
    return this.respond(req, res);
  }
  @Post("invitations/:token/decline")
  @HttpCode(204)
  decline(@Req() req: Request) {
    return this.respond(req);
  }
  private respond(req: Request, res?: Response) {
    return this.sessions.authorized(
      req.headers.authorization,
      async (db, user) => {
        const hash = digest(String(req.params.token));
        const work = async () => {
          // Lock trip before checking current invitation state, just like revoke.
          const trip = (
            await db.query(
              "SELECT t.* FROM trips t JOIN invitations i ON i.trip_id=t.id WHERE i.token_hash=$1 FOR UPDATE OF t",
              [hash],
            )
          ).rows[0];
          if (!trip) throw new Problem("INVITATION_INVALID");
          const invite = (
            await db.query(
              `SELECT i.id,i.role,u.display_name,u.email_verified_at,u.email=i.email AS matches FROM invitations i CROSS JOIN users u WHERE i.token_hash=$1 AND u.id=$2 AND ${pending} FOR UPDATE OF i`,
              [hash, user],
            )
          ).rows[0];
          if (!invite || trip.deleted_at)
            throw new Problem("INVITATION_EXPIRED");
          if (!invite.email_verified_at)
            throw new Problem("EMAIL_NOT_VERIFIED");
          if (!invite.matches) throw new Problem("INVITATION_EMAIL_MISMATCH");
          if (trip.archived_at) throw new Problem("TRIP_ARCHIVED");
          if (!res) {
            await db.query(
              "UPDATE invitations SET status='declined' WHERE id=$1",
              [invite.id],
            );
            return;
          }
          const active = await db.query(
            "SELECT user_id FROM trip_members WHERE trip_id=$1 AND deleted_at IS NULL",
            [trip.id],
          );
          if (active.rows.some((m) => m.user_id === user))
            throw new Problem("ALREADY_MEMBER");
          if (active.rows.length >= 30) throw invalid();
          const id = v7();
          await db.query(
            "INSERT INTO trip_members(id,trip_id,user_id,display_name,role,color_token) VALUES($1,$2,$3,$4,$5,$6)",
            [
              id,
              trip.id,
              user,
              invite.display_name,
              invite.role,
              "member-" + (1 + (active.rows.length % 8)),
            ],
          );
          await db.query(
            "UPDATE invitations SET status='accepted',accepted_by=$2,accepted_at=now(),use_count=use_count+1 WHERE id=$1",
            [invite.id, user],
          );
          await record(db, trip.id, user, "member", id);
          await notify(db, trip.id, user, "member_joined");
          return {
            trip: await read(db, user, trip.id),
            member: (await members(db, user, trip.id)).data.find(
              (m) => m.id === id,
            ),
          };
        };
        return res
          ? once(db, user, req, res, "/invitations/accept", hash, 200, work)
          : work();
      },
    );
  }
  @Patch("trips/:id/members/:member")
  patch(@Req() req: Request, @Res({ passthrough: true }) res: Response) {
    return this.change(req, "role", res);
  }
  @Delete("trips/:id/members/:member")
  @HttpCode(204)
  remove(@Req() req: Request) {
    return this.change(req, "remove");
  }
  @Post("trips/:id/leave")
  @HttpCode(204)
  leave(@Req() req: Request) {
    return this.change(req, "leave");
  }
  @Post("trips/:id/transfer-ownership")
  @HttpCode(200)
  transfer(@Req() req: Request, @Res({ passthrough: true }) res: Response) {
    return this.change(req, "transfer", res);
  }
  private change(
    req: Request,
    action: "role" | "remove" | "leave" | "transfer",
    res?: Response,
  ) {
    return this.sessions.authorized(
      req.headers.authorization,
      async (db, user) => {
        const { id, archivedAt } = await read(
          db,
          user,
          z.uuid().parse(req.params.id),
          action === "leave" ? "trip.read" : "members.manage",
          true,
        );
        if (archivedAt) throw new Problem("TRIP_ARCHIVED");
        const { data } = await members(db, user, id);
        const me = data.find((m) => m.userId === user);
        const target =
          action === "leave"
            ? me.id
            : action === "transfer"
              ? z.strictObject({ newOwnerMemberId: z.uuid() }).parse(req.body)
                  .newOwnerMemberId
              : z.uuid().parse(req.params.member);
        const member = data.find((m) => m.id === target);
        if (!member || member.kind !== "user")
          throw new Problem(
            action === "transfer" ? "MEMBER_NOT_IN_TRIP" : "NOT_FOUND",
          );
        if (member.role === "owner") throw new Problem("OWNER_REQUIRED");
        async function update(mid: string, next: string | null) {
          await db.query(
            `UPDATE trip_members SET role=coalesce($2,role),deleted_at=CASE WHEN $2::text IS NULL THEN now() END,updated_at=now(),version=version+1,
field_clocks=field_clocks||jsonb_build_object(CASE WHEN $2 IS NULL THEN 'deletedAt' ELSE 'role' END,version+1) WHERE id=$1`,
            [mid, next],
          );
          await db.query(
            "INSERT INTO audit_events(trip_id,actor_user_id,action,entity_type,entity_id,metadata) VALUES($1,$2,$3,'member',$4,$5)",
            [id, user, "member." + action, mid, next ? { role: next } : {}],
          );
          await record(db, id, user, "member", mid, !next);
          if (!next)
            await db.query(
              "DELETE FROM notifications WHERE trip_id=$1 AND user_id=(SELECT user_id FROM trip_members WHERE id=$2)",
              [id, mid],
            );
          await notify(
            db,
            id,
            user,
            next ? "role_changed" : "member_removed",
            next ? mid : undefined,
          );
        }
        if (action === "role") {
          const tag = req.get("If-Match");
          if (!tag) throw new Problem("PRECONDITION_REQUIRED");
          if (tag !== '"' + member.version + '"')
            throw new Problem("VERSION_CONFLICT", undefined, member);
          await update(target, z.strictObject({ role }).parse(req.body).role);
        } else if (action === "transfer") {
          await update(me.id, "editor");
          await update(target, "owner");
        } else return update(target, null);
        res?.set("ETag", '"' + (member.version + 1) + '"');
        return (await members(db, user, id)).data.find((m) => m.id === target);
      },
    );
  }
}
