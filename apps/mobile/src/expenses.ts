import {
  categories,
  expensePatch,
  convert,
  type Draft,
  type Expense,
} from "@voyage/money";
import { currencies } from "./currencies.ts";
import { sql } from "drizzle-orm";
import type { Database, Trip, Member } from "./store.ts";

export function projectExpense(
  tripId: string,
  id: string,
  version: number,
  draft: Draft,
): Expense {
  return {
    ...draft,
    tripId,
    id,
    version,
    ...convert(
      draft,
      draft.expectedCurrency ??
        (draft as Expense).baseAmount?.currency ??
        draft.amount.currency,
    ),
  };
}
// This marker exists only in never-dispatched SQLite records. It also survives recovery.
export const localOwner = "local-owner";
export function bindOwner(draft: Draft, from: string, to: string): Draft {
  return {
    ...draft,
    paidByMemberId: draft.paidByMemberId === from ? to : draft.paidByMemberId,
    splits: draft.splits.map((s) =>
      s.memberId === from ? { ...s, memberId: to } : s,
    ),
  };
}
export function expenseActions(
  db: Database,
  atomic: <T>(fn: () => T) => T,
  uuid: () => string,
  writable: (id: string) => Trip,
  members: (id: string) => Member[],
  put: (trip: string, e: Expense) => void,
) {
  const read = (id: string) =>
    db
      .all<{ body: string; pending: number }>(
        sql`SELECT body,version=0 OR coalesce(json_extract(body,'$.awaitingPull'),0) OR EXISTS(SELECT 1 FROM outbox o WHERE o.trip_id=e.trip_id AND o.entity_id=e.id AND o.entity_type='expense') pending FROM expense e WHERE trip_id=${id} ORDER BY json_extract(body,'$.expenseDate') DESC,id DESC`,
      )
      .map((r) => ({ ...JSON.parse(r.body), pending: !!r.pending }) as Expense);
  function save(tripId: string, draft: Draft, old?: Expense) {
    return atomic(() => {
      const trip = writable(tripId),
        people = members(tripId);
      const source = read(tripId);
      if (!old && source.filter((e) => !e.deletedAt).length >= 5000)
        throw Error("This trip has reached 5,000 expenses.");
      const active = new Set(people.map((m) => m.id));
      if (
        !active.has(draft.paidByMemberId) ||
        draft.splits.some((s) => !active.has(s.memberId))
      )
        throw Error("Select active participants.");
      if (
        !categories.includes(draft.category) ||
        (draft.notes?.length ?? 0) > 5000 ||
        draft.expenseDate.startsWith("0000") ||
        !currencies.has(draft.amount.currency) ||
        (draft.expectedCurrency ?? draft.amount.currency) !==
          trip.baseCurrency ||
        !draft.title.trim() ||
        draft.title.length > 160 ||
        !/^\d{4}-\d\d-\d\d$/.test(draft.expenseDate) ||
        !Number.isFinite(Date.parse(draft.expenseDate)) ||
        new Date(draft.expenseDate).toISOString().slice(0, 10) !==
          draft.expenseDate
      )
        throw Error("Check title, date and trip currency.");
      if (
        old &&
        !source.some(
          (e) =>
            e.id === old.id &&
            !e.deletedAt &&
            !e.pending &&
            e.version === old.version,
        )
      )
        throw Error("Expense changed. Reopen it before editing.");
      if (
        !Number.isSafeInteger(
          source.reduce(
            (n, e) =>
              e.deletedAt || e.id === old?.id
                ? n
                : n + e.baseAmount.amountMinor,
            convert(draft, trip.baseCurrency).baseAmount.amountMinor,
          ),
        )
      )
        throw Error("Trip total is too large.");
      const id = old?.id ?? uuid();
      const next = projectExpense(tripId, id, old?.version ?? 0, draft);
      put(tripId, next);
      const provisional = people.find((m) => m.version === 0);
      const bound = provisional
        ? bindOwner(draft, provisional.id, localOwner)
        : draft;
      const patch = old ? expensePatch(old, bound) : { ...bound, id };
      db.run(
        sql`INSERT INTO outbox(op_id,trip_id,entity_type,entity_id,action,base_version,patch,client_created_at) VALUES(${uuid()},${tripId},'expense',${id},${old ? "update" : "create"},${old?.version ?? null},${JSON.stringify(patch)},${new Date().toISOString()})`,
      );
      return id;
    });
  }
  function change(tripId: string, id: string, restore = false) {
    atomic(() => {
      const trip = writable(tripId);
      const e = read(tripId).find((row) => row.id === id);
      if (!e || e.pending || !e.version || !!e.deletedAt !== restore)
        throw Error("Wait for this expense to sync.");
      if (
        restore &&
        e.baseAmount &&
        e.baseAmount.currency !== trip.baseCurrency
      )
        throw Error("The trip currency has changed. Create a new expense.");
      if (!restore) put(tripId, { ...e, deletedAt: new Date().toISOString() });
      else if (e.amount) put(tripId, { ...e, deletedAt: null });
      db.run(
        sql`INSERT INTO outbox(op_id,trip_id,entity_type,entity_id,action,base_version,client_created_at) VALUES(${uuid()},${tripId},'expense',${id},${restore ? "restore" : "delete"},${e.version},${new Date().toISOString()})`,
      );
    });
  }
  return { expenses: read, saveExpense: save, changeExpense: change };
}
