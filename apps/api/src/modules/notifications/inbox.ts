import {
  Controller,
  Get,
  Post,
  Patch,
  HttpCode,
  Req,
  UseFilters,
  UseGuards,
} from "@nestjs/common";
import type { Request } from "express";
import { z } from "zod";
import { Errors, Limits } from "../identity/identity";
import { Problem, invalid } from "../identity/security";
import { Sessions } from "../identity/sessions";
import { filters, decodeCursor, encodeCursor } from "../trips/validation";
const columns =
  'id,type,trip_id AS "tripId",payload,created_at AS "createdAt",read_at AS "readAt"';
@Controller("v1/notifications")
@UseFilters(Errors)
@UseGuards(Limits)
export class Inbox {
  constructor(private sessions: Sessions) {}
  @Get() list(@Req() r: Request) {
    return this.sessions.authorized(
      r.headers.authorization,
      async (db, user) => {
        const { limit, cursor, unread } = filters
          .pick({ limit: true, cursor: true })
          .extend({ unread: z.enum(["true", "false"]).optional() })
          .parse(r.query);
        const scope = user + "inbox" + unread;
        const id = decodeCursor(cursor, scope);
        const after = id
          ? (
              await db.query(
                "SELECT event_id FROM notifications WHERE user_id=$1 AND id=$2",
                [user, id],
              )
            ).rows[0]?.event_id
          : null;
        if (id && !after) throw invalid();
        const { rows } = await db.query(
          "SELECT " +
            columns +
            " FROM notifications WHERE user_id=$1 AND ($2::bigint IS NULL OR event_id<$2) AND (NOT $3 OR read_at IS NULL) ORDER BY event_id DESC LIMIT $4",
          [user, after, unread === "true", limit + 1],
        );
        const count = await db.query(
          "SELECT count(*)::int n FROM notifications WHERE user_id=$1 AND read_at IS NULL",
          [user],
        );
        return {
          data: rows.slice(0, limit),
          unreadCount: count.rows[0].n,
          page: {
            limit,
            nextCursor:
              rows.length > limit
                ? encodeCursor(rows[limit - 1].id, scope)
                : null,
          },
        };
      },
    );
  }
  @Patch(":id") read(@Req() r: Request) {
    return this.sessions.authorized(
      r.headers.authorization,
      async (db, user) => {
        const result = await db.query(
          "UPDATE notifications SET read_at=coalesce(read_at,now()) WHERE user_id=$1 AND id=$2 RETURNING " +
            columns,
          [user, z.uuid().parse(r.params.id)],
        );
        if (!result.rowCount) throw new Problem("NOT_FOUND");
        return result.rows[0];
      },
    );
  }
  @Post("read-all") @HttpCode(204) all(@Req() r: Request) {
    return this.sessions.authorized(
      r.headers.authorization,
      async (db, user) => {
        await db.query(
          "UPDATE notifications SET read_at=now() WHERE user_id=$1 AND read_at IS NULL",
          [user],
        );
      },
    );
  }
}
