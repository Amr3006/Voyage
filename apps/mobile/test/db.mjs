import { DatabaseSync } from "node:sqlite";
import { SQLiteSyncDialect } from "drizzle-orm/sqlite-core";
import { v7 } from "uuid";
import { openStore } from "../src/store.ts";
export const draft = {
  title: "Nile",
  destinationName: "Aswan",
  startDate: "2027-01-01",
  endDate: "2027-01-02",
  timezone: "Africa/Cairo",
  baseCurrency: "EGP",
};
export function connect(file = ":memory:", user = "me", device = "device") {
  const db = new DatabaseSync(file),
    dialect = new SQLiteSyncDialect();
  let step = 0;
  function execute(q, method) {
    const { sql, params } = dialect.sqlToQuery(q);
    const result = db.prepare(sql)[method](...params);
    if (step && step++ === Number(process.env.CRASH))
      process.kill(process.pid, "SIGKILL");
    return result;
  }
  const adapter = {
    run: (q) => execute(q, "run"),
    all: (q) => execute(q, "all"),
  };
  const store = openStore(adapter, user, device, v7);
  return { db, store, adapter, arm: () => (step = 1) };
}
if (process.env.CRASH) {
  const { store, arm } = connect(process.argv[2]);
  if (process.env.EXPENSE_ACK) {
    store.apply(
      { tripId: "t", changes: [], newCursor: 1 },
      {
        trip: { ...draft, id: "t", myRole: "owner", version: 1 },
        members: [{ id: "m", role: "owner", version: 1, userId: "me" }],
        entities: { itinerary_item: [], saved_place: [], expense: [] },
        seq: 1,
      },
    );
    store.saveExpense("t", {
      title: "Ride",
      category: "transport",
      paidByMemberId: "m",
      amount: { currency: "EGP", amountMinor: 123 },
      splitMethod: "equal",
      splits: [{ memberId: "m" }],
      expenseDate: draft.startDate,
    });
    const [op] = store.batch();
    arm();
    store.acknowledge([{ opId: op.opId, status: "applied", entityVersion: 1 }]);
  } else if (process.env.ACK) {
    store.createTrip(draft);
    const [op] = store.batch();
    arm();
    store.acknowledge([{ opId: op.opId, status: "applied", entityVersion: 1 }]);
  } else if (process.env.EDIT) {
    store.seed({
      trip: { ...draft, id: "trip", version: 1, myRole: "editor" },
      members: [],
      places: [],
      items: [
        {
          id: "item",
          title: "Original",
          position: "a0",
          dayDate: null,
          version: 8,
        },
      ],
    });
    arm();
    store.rename("trip", "item", "Changed");
  } else {
    arm();
    store.createTrip(draft);
  }
}
