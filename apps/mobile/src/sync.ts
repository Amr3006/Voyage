import type { Store } from "./store.ts";
import type { Page, Remote, Result, Conflict } from "./replica.ts";
export class Missing extends Error {}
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
          try {
            const snapshot = await call<Remote>(
              "sync/trips/" + p.tripId + "/snapshot",
            );
            store.apply(p, snapshot);
          } catch (err) {
            if (!(err instanceof Missing)) throw err;
            store.apply({ ...p, revoked: true });
            changed(p.tripId);
          }
        } else {
          store.apply(p);
          more ||= p.hasMore;
        }
      }
      changed();
    } while (more);
  }
  // A root is released only after its acknowledgement and authoritative membership snapshot.
  let first = true;
  for (;;) {
    const operations = store.batch(force && first);
    if (operations.length) {
      try {
        const response = await call<{ results: Result[] }>("sync/push", {
          deviceId,
          operations,
        });
        store.acknowledge(response.results);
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
