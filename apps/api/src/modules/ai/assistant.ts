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
    dayHash: z.string().optional(),
    placeVersion: z.int().positive().optional(),
    args: z.strictObject({
      title,
      dayDate: date,
      startTime: time.optional(),
      savedPlaceId: z.uuid().optional(),
      durationMinutes: z.literal(60).optional(),
    }),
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
      if (
        !slot ||
        (slot.startTime && item.end && (!item.start || !item.duration))
      )
        return;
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
  const calls: {
    tool: string;
    hash: string;
    outcome: string;
    entityIds: string[];
  }[] = [];
  const citations: { id: string; label: string }[] = [];
  function audit(tool: string, args: unknown, entityIds: string[] = []) {
    calls.push({
      tool,
      entityIds,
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
        (op.command === "item.create" &&
          operations.some(
            (o) =>
              o.command === "item.create" &&
              o.args.dayDate === op.args.dayDate &&
              o.args.startTime === op.args.startTime &&
              normalize(o.args.title) === normalize(op.args.title),
          )) ||
        (op.entityId && operations.some((o) => o.entityId === op.entityId))
      ) {
        return {
          answer:
            "Please give a unique stop title and a single trip date or day number. No proposal was saved.",
          calls: [],
          operations: [],
          citations,
        };
      }
      if ("dayDate" in op.args) {
        const day = op.args.dayDate;
        const onDay = items.filter(
          (i) => i.day === day && i.id !== op.entityId,
        ).length;
        const incoming = operations.filter(
          (o) => "dayDate" in o.args && o.args.dayDate === day,
        ).length;
        if (onDay + incoming >= 30)
          return {
            answer: "That day would exceed 30 stops. Choose another date.",
            calls: [],
            operations: [],
            citations: [],
          };
        if (
          op.command === "item.move" &&
          operations.some(
            (o) => o.command === "item.move" && o.args.dayDate === day,
          )
        )
          return {
            answer: "Two stops cannot both be first. Move one at a time.",
            calls: [],
            operations: [],
            citations: [],
          };
      }
      operations.push(op);
      const tools = {
        "item.create": "propose_add_item",
        "item.update": "propose_update_item",
        "item.move": "propose_move_item",
        "item.delete": "propose_remove_item",
      };
      audit(tools[op.command], op.args, op.groundedOn);
    }
    answer =
      (phrases.length > 6
        ? "Six-step limit reached. Only the first six edits are included. "
        : "") + "Review the changes below. Nothing has been applied.";
  } else if (/^(when is|find|what time is) /i.test(text)) {
    const query = normalize(text.replace(/^(when is|find|what time is) /i, ""));
    const found = query
      ? items.filter((i) => normalize(i.title).includes(query)).slice(0, 20)
      : [];
    audit(
      "search_trip",
      { query },
      found.map((i) => i.id),
    );
    for (const item of found)
      citations.push({ id: item.id, label: label(item) });
    answer =
      found.map((i, n) => label(i) + " [" + (n + 1) + "]").join("\n") ||
      "No matching itinerary stops.";
  } else {
    const dates = text.match(
      /\b(day\s*\d{1,3}|\d{4}-\d\d-\d\d|monday|tuesday|wednesday|thursday|friday|saturday|sunday)\b/gi,
    );
    const day = dates?.[0];
    const slot = day ? destination(trip, day) : undefined;
    if (day && (!slot || dates!.length !== 1))
      answer = "Choose a single date within this trip or use a day number.";
    else if (slot || /\b(ideas|unscheduled)\b/i.test(text)) {
      const target = slot?.dayDate ?? null;
      audit(
        slot ? "get_day" : "list_unscheduled",
        slot ? { date: target } : { limit: 40 },
      );
      const found = items.filter((i) => i.day === target);
      const shown = found.slice(0, 40);
      calls[0].entityIds = shown.map((i) => i.id);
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

// Fixture providers see only the shape of an answer. Labels, user text, IDs
// and operation arguments stay server-side. References are local indexes.
const frame = z.strictObject({
  kind: z.enum(["answer", "review", "clarify"]),
  citations: z.array(z.int().min(0).max(39)).max(40),
  proposals: z.array(z.int().min(0).max(5)).max(6),
});
type Shape = { citations: number; proposals: number; clarify: boolean };
type Adapter = (shape: Shape, abort: AbortSignal) => Promise<unknown>;
const fixture: Adapter = async (shape) => ({
  kind: shape.proposals ? "review" : shape.clarify ? "clarify" : "answer",
  citations: Array.from({ length: shape.citations }, (_, i) => i),
  proposals: Array.from({ length: shape.proposals }, (_, i) => i),
});
export async function replay(
  data: ReturnType<typeof summarize>,
  adapters: Record<"primary" | "secondary", Adapter> = {
    primary: fixture,
    secondary: fixture,
  },
  timeout = 60000,
) {
  const shape: Shape = {
    citations: data.citations.length,
    proposals: data.operations.length,
    clarify: !data.calls.length,
  };
  const expected = JSON.stringify(
    await fixture(shape, new AbortController().signal),
  );
  for (const provider of ["primary", "secondary"] as const) {
    if (!healthy(provider)) continue;
    try {
      const raw = await circuits[provider].invoke(async () => {
        const signal = new AbortController();
        let timer: ReturnType<typeof setTimeout> | undefined;
        try {
          return await Promise.race([
            adapters[provider]({ ...shape }, signal.signal),
            new Promise<never>((_, reject) => {
              timer = setTimeout(() => {
                signal.abort();
                reject(Error());
              }, timeout);
            }),
          ]);
        } finally {
          clearTimeout(timer);
        }
      });
      const result = frame.safeParse(raw);
      // No invented, omitted, repeated or reordered targets.
      if (!result.success || JSON.stringify(result.data) !== expected)
        throw new Problem("AI_OUTPUT_INVALID");
      return {
        ...data,
        provider,
        citations: result.data.citations.map((i) => data.citations[i]),
        operations: result.data.proposals.map((i) =>
          operation.parse(data.operations[i]),
        ),
      };
    } catch (error) {
      if (error instanceof Problem) throw error;
    }
  }
  return null;
}
export async function runFixture(
  db: PoolClient,
  trip: Trip,
  content: string,
  outputBudget: number,
) {
  const items = await stops(db, trip.id);
  const data = summarize(trip, items, content);
  if (Math.ceil(Buffer.byteLength(data.answer) / 4) > outputBudget)
    throw new Problem("AI_QUOTA_EXCEEDED");
  return replay(data);
}
export function fingerprint(rows: { id: string; version: number }[]) {
  return digest(
    JSON.stringify(rows.map((r) => [r.id, r.version]).sort()),
  ).toString("hex");
}
export async function applySelected(
  db: PoolClient,
  user: string,
  trip: Trip,
  mutations: MutationService,
  ops: Operation[],
) {
  const results = [];
  const baseline = await stops(db, trip.id);
  for (const raw of ops) {
    const op = operation.parse(raw);
    const items = await stops(db, trip.id);
    const old = items.find((i) => i.id === op.entityId);
    const day = "dayDate" in op.args ? op.args.dayDate : null;
    if (
      (op.command === "item.create" &&
        (items.length >= 2000 ||
          (op.dayHash &&
            fingerprint(baseline.filter((i) => i.day === day)) !==
              op.dayHash) ||
          (op.args.savedPlaceId &&
            !(
              await db.query(
                "SELECT 1 FROM saved_places WHERE trip_id=$1 AND id=$2 AND version=$3 AND deleted_at IS NULL",
                [trip.id, op.args.savedPlaceId, op.placeVersion],
              )
            ).rowCount))) ||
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
