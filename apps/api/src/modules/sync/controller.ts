import { v7 } from "uuid";
import {
  Body,
  Controller,
  Get,
  Headers,
  HttpCode,
  Param,
  Post,
  UseFilters,
  UseGuards,
} from "@nestjs/common";
import { z } from "zod";
import { Errors, Limits } from "../identity/identity";
import { Sessions } from "../identity/sessions";
import { Problem, invalid } from "../identity/security";
import { MutationService } from "../trips/mutations";
import { read } from "../trips/store";
import { pull, snapshot } from "./pull";
import { operation, replay, type Result } from "./replay";
const push = z.strictObject({
  deviceId: z.uuid(),
  operations: z.array(operation).min(1).max(100),
});
const query = z.strictObject({
  deviceId: z.uuid(),
  // PostgreSQL emits lowercase UUIDs. Normalize before sorting locks and
  // matching change rows, without silently dropping a second cursor.
  cursors: z.record(z.uuid(), z.int().nonnegative()).transform((raw, ctx) => {
    const cursors: Record<string, number> = {};
    for (const [key, value] of Object.entries(raw)) {
      const id = key.toLowerCase();
      if (Object.hasOwn(cursors, id)) {
        ctx.addIssue({
          code: "custom",
          path: [key],
          message: "Duplicate trip cursor",
        });
        return z.NEVER;
      }
      cursors[id] = value;
    }
    return cursors;
  }),
  limit: z.int().min(1).max(500).default(200),
});
@Controller("v1/sync")
@UseFilters(Errors)
@UseGuards(Limits)
export class SyncController {
  constructor(
    private sessions: Sessions,
    private service: MutationService,
  ) {}
  @Post("pull")
  @HttpCode(200)
  changes(@Headers("authorization") auth: string, @Body() raw: unknown) {
    const { cursors, limit } = query.parse(raw);
    return this.sessions.authorized(auth, (db, user) =>
      pull(db, user, cursors, limit),
    );
  }
  @Get("trips/:id/snapshot")
  snapshot(@Headers("authorization") auth: string, @Param("id") id: string) {
    return this.sessions.authorized(auth, (db, user) =>
      snapshot(db, user, z.uuid().parse(id)),
    );
  }
  @Post("push")
  @HttpCode(200)
  async push(@Headers("authorization") auth: string, @Body() raw: unknown) {
    if (
      ((raw as { operations?: unknown[] })?.operations?.length ?? 0) > 100 ||
      Buffer.byteLength(JSON.stringify(raw ?? null)) > 1048576
    )
      throw new Problem("BATCH_TOO_LARGE");
    const { operations, deviceId } = push.parse(raw);
    const results: Result[] = [],
      failed = new Map<string, string>();
    for (const op of operations) {
      const dependency = [
        op.tripId,
        op.entityId,
        op.patch?.itineraryItemId,
        op.patch?.savedPlaceId,
        op.patch?.checklistId,
        op.patch?.beforeItemId,
        op.patch?.afterItemId,
      ]
        .map((id) => failed.get(op.tripId + id))
        .find(Boolean);
      const result = dependency
        ? { opId: op.opId, status: "skipped", errorCode: dependency }
        : await this.sessions.authorized(auth, (db, user) =>
            replay(db, user, deviceId, op, this.service),
          );
      if (result.errorCode && op.action === "create")
        failed.set(op.tripId + op.entityId, result.errorCode);
      results.push(result);
    }
    const counts: Record<string, number> = {};
    for (const result of results)
      counts[result.status] = (counts[result.status] ?? 0) + 1;
    console.info(JSON.stringify({ metric: "sync_ops_total", counts }));
    return { results, serverTime: new Date() };
  }
  @Get("conflicts")
  inbox(@Headers("authorization") auth: string) {
    return this.sessions.authorized(auth, async (db, user) => ({
      data: (
        await db.query(
          `SELECT c.id,c.trip_id AS "tripId",entity_type AS "entityType",entity_id AS "entityId",base_version AS "baseVersion",server_version AS "serverVersion",conflicting_fields AS "conflictingFields",client_patch AS "clientPatch",server_state AS "serverState",c.status,c.created_at AS "createdAt"
 FROM sync_conflicts c JOIN trips t ON t.id=c.trip_id JOIN trip_members m ON m.trip_id=t.id AND m.user_id=c.user_id WHERE c.user_id=$1 AND c.status='open' AND t.deleted_at IS NULL AND m.deleted_at IS NULL ORDER BY c.created_at`,
          [user],
        )
      ).rows,
    }));
  }
  @Post("conflicts/:id/resolve")
  @HttpCode(200)
  resolve(
    @Headers("authorization") auth: string,
    @Param("id") id: string,
    @Body() raw: unknown,
  ) {
    const { resolution, mergedPatch } = z
      .strictObject({
        resolution: z.enum(["merged", "keep_mine", "keep_theirs"]),
        mergedPatch: z.record(z.string(), z.unknown()).optional(),
      })
      .parse(raw);
    if ((resolution === "merged") !== !!mergedPatch) throw invalid();
    return this.sessions.authorized(auth, async (db, user) => {
      const c = (
        await db.query(
          "SELECT * FROM sync_conflicts WHERE id=$1 AND user_id=$2 AND status='open' FOR UPDATE",
          [z.uuid().parse(id), user],
        )
      ).rows[0];
      if (!c) throw new Problem("NOT_FOUND");
      await read(db, user, c.trip_id, "trip.read", true);
      const opId = v7();
      // A financial delete-versus-edit decision is a single restore with the edits.
      if (
        c.entity_type === "expense" &&
        c.server_state.deletedAt &&
        resolution !== "keep_theirs"
      ) {
        const restored = await this.service.apply(db, user, {
          action: "expense",
          id: c.trip_id,
          entityId: c.entity_id,
          operation: "restore",
          body: mergedPatch ?? c.client_patch,
          etag: '"' + c.server_version + '"',
        });
        await db.query(
          "UPDATE sync_conflicts SET status='resolved',resolution=$2,resolved_at=now() WHERE id=$1",
          [id, resolution],
        );
        return {
          opId,
          status: "applied",
          entityVersion: restored.value?.version,
        };
      }
      const result: Result =
        resolution === "keep_theirs"
          ? { opId, status: "applied" }
          : await replay(
              db,
              user,
              null,
              operation.parse({
                opId,
                tripId: c.trip_id,
                entityId: c.entity_id,
                entityType: c.entity_type,
                baseVersion: c.server_version,
                patch: mergedPatch ?? c.client_patch,
                action: "update",
                clientCreatedAt: new Date().toISOString(),
              }),
              this.service,
            );
      if (!result.errorCode)
        await db.query(
          "UPDATE sync_conflicts SET status='resolved',resolution=$2,resolved_at=now() WHERE id=$1",
          [id, resolution],
        );
      return result;
    });
  }
}
