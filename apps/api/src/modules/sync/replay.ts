import { notify } from "../../platform/notify";
import { entry, isEntry } from "../planner/entries";
import { payment, transition } from "../ledger/settlements";
import type { PoolClient } from "pg";
import { v7 } from "uuid";
import { z } from "zod";
import { mergeFields } from "@voyage/sync-protocol";
import { digest, Problem, invalid } from "../identity/security";
import { MutationService } from "../trips/mutations";
import { read } from "../trips/store";
import { create, update } from "../trips/validation";
import { createExpense, editExpense, getExpense } from "../ledger/ledger";
import { getItem, plannerInputs } from "../itinerary/planner";

export const operation = z
  .strictObject({
    opId: z.uuidv7().toLowerCase(),
    tripId: z.uuid(),
    entityId: z.uuid(),
    entityType: z.enum([
      "trip",
      "itinerary_item",
      "saved_place",
      "member",
      "expense",
      "settlement",
      "budget_line",
      "booking",
      "document",
      "note",
      "checklist",
      "checklist_item",
    ]),
    action: z.enum(["create", "update", "move", "restore", "delete"]),
    baseVersion: z.int().positive().optional(),
    patch: z.record(z.string(), z.unknown()).optional(),
    clientCreatedAt: z.iso.datetime({ offset: true }),
  })
  .refine(
    (o) =>
      (o.action === "create") === (o.baseVersion === undefined) &&
      (["delete", "restore"].includes(o.action)
        ? o.patch === undefined
        : !!o.patch && Object.keys(o.patch).length > 0) &&
      (o.action !== "move" || o.entityType === "itinerary_item") &&
      (o.action !== "restore" ||
        ["expense", "itinerary_item", "note", "checklist_item"].includes(
          o.entityType,
        )),
  )
  .superRefine((o, ctx) => {
    // Reject malformed commands before any operation in the batch commits.
    // Keep range checks, parent lookups and permissions inside each transaction.
    if (
      o.entityType === "settlement" &&
      !["create", "update"].includes(o.action)
    )
      ctx.addIssue({ code: "custom", message: "Invalid settlement operation" });
    if (!o.patch) return;
    const schema =
      o.entityType === "settlement"
        ? o.action === "create"
          ? payment
          : transition
        : o.entityType === "expense"
          ? o.action === "create"
            ? createExpense
            : editExpense
          : o.entityType === "trip"
            ? o.action === "create"
              ? create
              : update
            : o.entityType === "itinerary_item"
              ? o.action === "create"
                ? plannerInputs.create
                : o.action === "move"
                  ? plannerInputs.move
                  : plannerInputs.update
              : o.entityType === "saved_place" && o.action === "create"
                ? plannerInputs.save
                : undefined;
    if (schema && !schema.safeParse(o.patch).success)
      ctx.addIssue({
        code: "custom",
        path: ["patch"],
        message: "Invalid command",
      });
  });
type Op = z.infer<typeof operation>;
export type Result = {
  opId: string;
  status: string;
  errorCode?: string;
  conflictId?: string;
  serverState?: unknown;
  entityVersion?: number;
  seq?: number;
  mergedFields?: string[];
};
const denied = (opId: string, errorCode = "NOT_FOUND"): Result => ({
  opId,
  status: "rejected",
  errorCode,
});
export async function replay(
  db: PoolClient,
  user: string,
  device: string | null,
  o: Op,
  service: MutationService,
): Promise<Result> {
  const { opId, tripId, entityType, entityId, action, baseVersion, patch } = o;
  const root = entityType === "trip" && action === "create";
  const fingerprint = digest(
    (await db.query("SELECT $1::jsonb::text AS body", [o])).rows[0].body,
  ).toString("hex");
  await db.query("SELECT pg_advisory_xact_lock(hashtextextended($1,0))", [
    opId,
  ]);
  const prior = (
    await db.query("SELECT * FROM processed_operations WHERE op_id=$1", [opId])
  ).rows[0];
  if (
    prior &&
    (prior.user_id !== user || prior.result.fingerprint !== fingerprint)
  )
    return denied(opId);
  await db.query("SAVEPOINT mutation");
  let result: Result;
  try {
    const trip =
      root && !prior
        ? undefined
        : await read(
            db,
            user,
            tripId,
            entityType === "trip"
              ? action === "delete"
                ? "trip.delete"
                : root
                  ? "trip.read"
                  : "trip.update"
              : entityType === "settlement"
                ? action === "update" && patch?.decision !== "cancel"
                  ? "trip.read"
                  : "settlement.write"
                : entityType === "expense"
                  ? "expense.write"
                  : "planner.write",
            true,
          );
    if (prior) return { ...prior.result.dto, status: "duplicate" };
    if (trip?.archivedAt && !(entityType === "trip" && action === "delete"))
      throw new Problem("TRIP_ARCHIVED");
    if (
      (entityType === "trip" && tripId !== entityId) ||
      (patch?.id !== undefined && patch.id !== entityId)
    )
      throw invalid();
    if (
      !isEntry(entityType) &&
      entityType !== "settlement" &&
      entityType !== "expense" &&
      entityType !== "trip" &&
      entityType !== "itinerary_item" &&
      !(entityType === "saved_place" && action === "create")
    )
      throw new Problem("FORBIDDEN");
    let version = 0,
      mergedFields: string[] = [];
    if (baseVersion && trip && entityType !== "settlement") {
      const isTrip = entityType === "trip";
      const current = isEntry(entityType)
        ? await entry(db, tripId, entityType, entityId)
        : isTrip
          ? trip
          : entityType === "expense"
            ? await getExpense(db, tripId, entityId, true)
            : await getItem(db, tripId, entityId, true);
      version = current.version;
      if (baseVersion > version) throw new Problem("VERSION_CONFLICT");
      if (
        !isTrip &&
        entityType !== "expense" &&
        current.deletedAt &&
        action !== "restore"
      )
        return await remember({
          opId,
          status: "rejected",
          errorCode: "ENTITY_DELETED",
          entityVersion: version,
        });
      if (action === "restore" && baseVersion !== version)
        throw new Problem("VERSION_CONFLICT");
      const clocks = (
        await db.query(
          isEntry(entityType)
            ? "SELECT field_clocks FROM planning_entries WHERE id=$1 AND trip_id=$2"
            : isTrip
              ? "SELECT field_clocks FROM trips WHERE id=$1"
              : entityType === "expense"
                ? "SELECT field_clocks FROM expenses WHERE id=$1 AND trip_id=$2"
                : "SELECT field_clocks FROM itinerary_items WHERE id=$1 AND trip_id=$2",
          isTrip ? [tripId] : [entityId, tripId],
        )
      ).rows[0].field_clocks;
      const decision = mergeFields(
        baseVersion,
        clocks,
        action === "move" ? ["position"] : Object.keys(patch ?? {}),
      );
      if (entityType === "expense" && current.deletedAt && action === "update")
        decision.conflicts.push("deletedAt");
      if (decision.conflicts.length) {
        const conflictId = v7();
        await notify(db, tripId, user, "conflict_detected");
        await db.query(
          "INSERT INTO sync_conflicts(id,trip_id,entity_type,entity_id,op_id,user_id,base_version,server_state,server_version,client_patch,conflicting_fields) VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11)",
          [
            conflictId,
            tripId,
            entityType,
            entityId,
            opId,
            user,
            baseVersion,
            current,
            version,
            patch,
            decision.conflicts,
          ],
        );
        return await remember({
          opId,
          status: "conflict",
          conflictId,
          serverState: current,
        });
      }
      mergedFields = decision.merged;
    }
    const body = action === "create" ? { ...patch, id: entityId } : patch;
    const etag = '"' + version + '"';
    if (isEntry(entityType)) {
      await service.apply(db, user, {
        action: "entry",
        kind: entityType,
        trip: tripId,
        operation: action,
        entity: entityId,
        etag,
        body,
      });
    } else if (root) {
      const created = await service.apply(db, user, { action: "create", body });
      if (created.replay) throw invalid();
    } else if (entityType === "settlement") {
      const saved = await service.apply(db, user, {
        action: "settlement",
        id: tripId,
        entityId,
        body,
        decision:
          action === "update" ? transition.parse(patch).decision : undefined,
        etag: '"' + baseVersion + '"',
      });
      version = saved.value.version - 1;
    } else if (entityType === "expense") {
      if (action === "move") throw invalid();
      await service.apply(db, user, {
        action: "expense",
        id: tripId,
        entityId,
        operation: action,
        body,
        etag,
      });
    } else if (entityType === "trip") {
      if (action !== "update" && action !== "delete") throw invalid();
      await service.apply(db, user, { id: tripId, action, body, etag });
    } else {
      const applied = await service.apply(db, user, {
        action: "plan",
        id: tripId,
        itemId: entityId,
        body,
        etag,
        operation:
          entityType === "saved_place"
            ? "place"
            : (
                {
                  create: "add",
                  update: "edit",
                  move: "move",
                  delete: "remove",
                  restore: "restore",
                } as const
              )[action],
      });
      if (action === "create" && applied.status !== 201) throw invalid();
    }
    const seq = Number(
      (await db.query("SELECT change_seq FROM trips WHERE id=$1", [tripId]))
        .rows[0].change_seq,
    );
    result = {
      opId,
      status: mergedFields.length ? "merged" : "applied",
      mergedFields,
      entityVersion: version + 1,
      seq,
    };
  } catch (e) {
    if (!(e instanceof Problem || e instanceof z.ZodError)) throw e;
    await db.query("ROLLBACK TO mutation");
    result = denied(opId, e instanceof Problem ? e.code : "VALIDATION_FAILED");
    if (prior) return result;
  }
  return remember(result);
  async function remember(dto: Result) {
    await db.query(
      "INSERT INTO processed_operations(op_id,user_id,device_id,trip_id,status,result) VALUES($1,$2,$3,$4,$5,$6)",
      [
        opId,
        user,
        device,
        dto.status === "rejected" ? null : tripId,
        dto.status,
        { dto, fingerprint },
      ],
    );
    return dto;
  }
}
