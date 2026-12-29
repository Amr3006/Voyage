import { z } from "zod";
import { v7 } from "uuid";
import type { PoolClient } from "pg";
import type { Trip } from "../trips/store";
import { MutationService } from "../trips/mutations";
import { Problem, digest, invalid } from "../identity/security";
import { circuits, healthy } from "./safety";

const title = z.string().trim().min(1).max(160);
const date = z.iso.date();
const time = z.iso.time({ precision: -1 });
const target = { entityId: z.uuid(), baseVersion: z.int().positive() };
const common = {
  opId: z.uuid(),
  rationale: z.string().max(400),
  groundedOn: z.array(z.uuid()).max(1),
};
export const operation = z.discriminatedUnion("command", [
  z.strictObject({
    ...common,
    ...target,
    command: z.literal("item.move"),
    args: z.strictObject({ dayDate: date, startTime: time.optional() }),
  }),
  z.strictObject({
    ...common,
    ...target,
    command: z.literal("item.update"),
    args: z.strictObject({ title }),
  }),
  z.strictObject({
    ...common,
    ...target,
    command: z.literal("item.delete"),
    args: z.strictObject({}),
  }),
  z.strictObject({
    ...common,
    command: z.literal("item.create"),
    entityId: z.null(),
    baseVersion: z.null(),
    args: z.strictObject({ title, dayDate: date, startTime: time.optional() }),
  }),
]);
export type Operation = z.infer<typeof operation>;
type Stop = {
  id: string;
  title: string;
  day: string | null;
  start: string | null;
  version: number;
  duration: number | null;
  end: string | null;
};
const days = [
  "sunday",
  "monday",
  "tuesday",
  "wednesday",
  "thursday",
  "friday",
  "saturday",
];
function destination(trip: Trip, raw: string) {
  const match =
    /^(day\s*\d{1,3}|\d{4}-\d\d-\d\d|[a-z]+)(?:\s+(?:at )?(morning|afternoon|evening|\d\d:\d\d))?$/i.exec(
      raw,
    );
  if (!match) return;
  const [, day, part] = match.map((x) => x?.toLowerCase());
  const matches = [];
  for (let i = 0; i < 180; i++) {
    const d = new Date(Date.parse(trip.startDate) + i * 86400000);
    const iso = d.toISOString().slice(0, 10);
    if (iso > trip.endDate) break;
    if (
      day === iso ||
      day === days[d.getUTCDay()] ||
      day.replace(/\s/g, "") === "day" + (i + 1)
    )
      matches.push(iso);
  }
  if (matches.length !== 1) return;
  const startTime =
    part === "morning"
      ? "09:00"
      : part === "afternoon"
        ? "14:00"
        : part === "evening"
          ? "18:00"
          : part;
  if (startTime && !time.safeParse(startTime).success) return;
  return { dayDate: matches[0], ...(startTime ? { startTime } : {}) };
}
const normalize = (s: string) =>
  s
    .trim()
    .toLowerCase()
    .replace(/^the /, "")
    .replace(/ visit$/, "");
const label = (s: Stop) =>
  s.title + " · " + (s.day ?? "Ideas") + (s.start ? " " + s.start : "");
export function propose(
  trip: Trip,
  items: Stop[],
  phrase: string,
): Operation | undefined {
  const base = { opId: v7(), groundedOn: [] as string[] };
  const add = /^add (.+?) (?:on|to) (.+)$/i.exec(phrase);
  if (add) {
    const slot = destination(trip, add[2]);
    if (!slot || !title.safeParse(add[1]).success) return;
    return operation.parse({
      ...base,
      command: "item.create",
      entityId: null,
      baseVersion: null,
      args: { title: add[1], ...slot },
      rationale: "Add a new activity to the itinerary.",
    });
  }
  const match =
    /^(move|rename) (.+?) to (.+)$/i.exec(phrase) ??
    /^(delete|remove) (.+)$/i.exec(phrase);
  if (!match) return;
  const candidates = items.filter(
    (i) => normalize(i.title) === normalize(match[2]),
  );
  if (candidates.length !== 1) return;
  const item = candidates[0];
  const ref = {
    ...base,
    entityId: item.id,
    baseVersion: item.version,
    groundedOn: [item.id],
  };
  switch (match[1].toLowerCase()) {
    case "move": {
      const slot = destination(trip, match[3]);
      if (!slot || (slot.startTime && item.end && !item.start)) return;
      if (
        slot.startTime &&
        item.duration &&
        endTime(slot.startTime, item.duration) === null
      )
        return;
      return operation.parse({
        ...ref,
        command: "item.move",
        args: slot,
        rationale:
          label(item) +
          " → first on " +
          slot.dayDate +
          " " +
          (slot.startTime ?? item.start ?? ""),
      });
    }
    case "rename":
      if (!title.safeParse(match[3]).success) return;
      return operation.parse({
        ...ref,
        command: "item.update",
        args: { title: match[3] },
        rationale: label(item) + " → " + match[3],
      });
    default:
      return operation.parse({
        ...ref,
        command: "item.delete",
        args: {},
        rationale: "Remove " + label(item),
      });
  }
}
function endTime(start: string, minutes: number) {
  const n = Number(start.slice(0, 2)) * 60 + Number(start.slice(3)) + minutes;
  return n >= 1440
    ? null
    : String(Math.floor(n / 60)).padStart(2, "0") +
        ":" +
        String(n % 60).padStart(2, "0");
}
async function stops(db: PoolClient, trip: string) {
  return (
    await db.query<Stop>(
      `SELECT id,title,version,day_date::text AS day,to_char(start_time,'HH24:MI') AS start,to_char(end_time,'HH24:MI') AS "end",duration_minutes AS duration FROM itinerary_items WHERE trip_id=$1 AND deleted_at IS NULL ORDER BY day_date,position COLLATE "C",id`,
      [trip],
    )
  ).rows;
}
export function summarize(trip: Trip, items: Stop[], content: string) {
  const text = content
    .trim()
    .replace(/[.?!]+$/, "")
    .replace(/^please /i, "");
  const operations: Operation[] = [];
  const calls: { tool: string; hash: string; outcome: string }[] = [];
  const citations: { id: string; label: string }[] = [];
  function audit(tool: string, args: unknown) {
    calls.push({
      tool,
      hash: digest(JSON.stringify(args)).toString("hex"),
      outcome: "ok",
    });
  }
  let answer = "";
  if (/^(move|add|remove|rename|delete) /i.test(text)) {
    if (trip.myRole === "viewer") throw new Problem("FORBIDDEN");
    if (trip.archivedAt) throw new Problem("TRIP_ARCHIVED");
    const phrases = text.split(
      /\s*;\s*|\s+and (?:then )?(?=(?:add|move|rename|delete|remove) )/i,
    );
    for (const phrase of phrases.slice(0, 6)) {
      const op = propose(trip, items, phrase);
      if (
        !op ||
        (op.entityId && operations.some((o) => o.entityId === op.entityId))
      ) {
        return {
          answer:
            "Please give a unique stop title and a single trip date or day number. No proposal was saved.",
          calls,
          operations: [],
          citations,
        };
      }
      operations.push(op);
      audit("propose_" + op.command.split(".")[1] + "_item", op.args);
    }
    answer =
      (phrases.length > 6
        ? "Six-step limit reached. Only the first six edits are included. "
        : "") + "Review the changes below. Nothing has been applied.";
  } else {
    const day =
      /\b(day\s*\d{1,3}|\d{4}-\d\d-\d\d|monday|tuesday|wednesday|thursday|friday|saturday|sunday)\b/i.exec(
        text,
      );
    const slot = day && destination(trip, day[0]);
    if (day && !slot)
      answer = "Choose a single date within this trip or use a day number.";
    else if (slot || /\b(ideas|unscheduled)\b/i.test(text)) {
      const target = slot?.dayDate ?? null;
      audit(
        slot ? "get_day" : "list_unscheduled",
        slot ? { date: target } : { limit: 40 },
      );
      const found = items.filter((i) => i.day === target);
      const shown = found.slice(0, 40);
      for (const i of shown) citations.push({ id: i.id, label: label(i) });
      answer =
        (target ?? "Ideas") +
        " · " +
        (shown
          .map(
            (i, n) =>
              (i.start ? i.start + " " : "") + i.title + " [" + (n + 1) + "]",
          )
          .join("\n") || "No stops scheduled.") +
        (found.length > 40 ? "\nShowing the first 40." : "");
    } else {
      audit("get_trip_overview", {});
      answer =
        trip.startDate +
        " – " +
        trip.endDate +
        " · " +
        items.length +
        " stops. Ask about a day number or Ideas.";
    }
  }
  return { answer, calls, operations, citations };
}

// The local parser alone handles the user command. No note, document or
// itinerary text is interpreted as an instruction or forwarded to a service.
export async function runFixture(db: PoolClient, trip: Trip, content: string) {
  const items = await stops(db, trip.id);
  for (const provider of ["primary", "secondary"] as const) {
    if (!healthy(provider)) continue;
    const data = summarize(trip, items, content);
    try {
      return await circuits[provider]
        .invoke(async () => data)
        .then(() => ({ ...data, provider }));
    } catch {
      continue;
    }
  }
  return null;
}
export async function applySelected(
  db: PoolClient,
  user: string,
  trip: Trip,
  mutations: MutationService,
  ops: Operation[],
) {
  const results = [];
  for (const raw of ops) {
    const op = operation.parse(raw);
    const items = await stops(db, trip.id);
    const old = items.find((i) => i.id === op.entityId);
    const day = "dayDate" in op.args ? op.args.dayDate : null;
    if (
      (op.entityId && old?.version !== op.baseVersion) ||
      (day && (day < trip.startDate || day > trip.endDate))
    ) {
      results.push({
        opId: op.opId,
        status: "skipped",
        errorCode: "PROPOSAL_STALE",
      });
      continue;
    }
    if (
      day &&
      items.filter((i) => i.day === day && i.id !== op.entityId).length >= 30
    ) {
      results.push({
        opId: op.opId,
        status: "skipped",
        errorCode: "DAY_LIMIT",
      });
      continue;
    }
    const base = {
      action: "plan" as const,
      id: trip.id,
      itemId: op.entityId ?? undefined,
      etag: '"' + op.baseVersion + '"',
    };
    const result = await mutations.apply(db, user, {
      ...base,
      operation:
        op.command === "item.move"
          ? "move"
          : op.command === "item.update"
            ? "edit"
            : op.command === "item.delete"
              ? "remove"
              : "add",
      body:
        op.command === "item.move"
          ? { dayDate: op.args.dayDate }
          : op.command === "item.create"
            ? { ...op.args, id: op.opId }
            : op.args,
    });
    let version = result.value?.version;
    if (op.command === "item.move" && op.args.startTime) {
      const startTime = op.args.startTime;
      const end =
        old?.end && old.duration ? endTime(startTime, old.duration) : null;
      if (old?.end && !end) throw invalid();
      version = (
        await mutations.apply(db, user, {
          ...base,
          operation: "edit",
          etag: '"' + version + '"',
          body: { startTime, endTime: end },
        })
      ).value?.version;
    }
    results.push({ opId: op.opId, status: "applied", entityVersion: version });
  }
  return results;
}
