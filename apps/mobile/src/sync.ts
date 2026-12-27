import type { Store } from "./store.ts";
import type { Page, Remote, Result, Conflict } from "./replica.ts";
export class InvalidBatch extends Error {}
export async function synchronize(
  store: Store,
  call: <T>(path: string, body?: object) => Promise<T>,
  changed: (revoked?: string) => void,
  force = false,
) {
  const deviceId = store.device;
  async function pull() {
    let more: boolean;
    do {
      const cursors = store.cursors(),
        roots = store.roots();
      for (const trip of [...store.trips(), ...store.pendingByTrip()])
        if (!roots.has(trip.id)) cursors[trip.id] ??= 0;
      const response = await call<{ trips: Page[]; newTripIds: string[] }>(
        "sync/pull",
        { deviceId, cursors },
      );
      const pages = response.trips;
      for (const tripId of response.newTripIds)
        if (!roots.has(tripId))
          pages.push({
            tripId,
            newCursor: 0,
            changes: [],
            resyncRequired: true,
            revoked: false,
            hasMore: false,
          });
      more = false;
      // Process access loss before any snapshot request can fail.
      for (const p of pages.filter((p) => p.revoked)) {
        store.apply(p);
        changed(p.tripId);
      }
      for (const p of pages.filter((p) => !p.revoked)) {
        if (p.resyncRequired || !cursors[p.tripId]) {
          // Only a pull can revoke a trip. A missing snapshot may also be a
          // transient routing failure and must never destroy unsent work.
          const snapshot = await call<Remote>(
            "sync/trips/" + p.tripId + "/snapshot",
          );
          store.apply(p, snapshot);
        } else {
          store.apply(p);
          more ||= p.hasMore;
        }
      }
      changed();
    } while (more);
  }
  async function push(
    operations: ReturnType<Store["batch"]>,
  ): Promise<Result[]> {
    try {
      const { results } = await call<{ results: Result[] }>("sync/push", {
        deviceId,
        operations,
      });
      return results;
    } catch (error) {
      if (!(error instanceof InvalidBatch)) throw error;
      // A preflight failure committed nothing. Isolate a stale or malformed
      // command so that independent edits can still drain in queue order.
      if (operations.length === 1)
        return [
          {
            opId: operations[0].opId,
            status: "rejected",
            errorCode: error.message,
          },
        ];
      const mid = Math.floor(operations.length / 2);
      return [
        ...(await push(operations.slice(0, mid))),
        ...(await push(operations.slice(mid))),
      ];
    }
  }
  // A root is released only after its acknowledgement and authoritative membership snapshot.
  let first = true;
  for (;;) {
    const operations = store.batch(force && first);
    if (operations.length) {
      try {
        store.acknowledge(await push(operations));
      } catch (error) {
        store.retry();
        await pull().catch(() => {});
        throw error;
      }
    }
    if (!operations.length && !first) break;
    await pull();
    first = false;
  }
  store.inbox((await call<{ data: Conflict[] }>("sync/conflicts")).data);
  store.completeImport();
  changed();
}
