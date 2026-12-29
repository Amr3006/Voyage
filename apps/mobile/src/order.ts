import { generateKeyBetween, generateNKeysBetween } from "fractional-indexing";
import type { Stop } from "./store.ts";

export type Slot = {
  dayDate: string | null;
  beforeItemId?: string;
  afterItemId?: string;
};
export function byPosition(a: Stop, b: Stop) {
  for (const [x, y] of [
    [a.dayDate ?? "~", b.dayDate ?? "~"],
    [a.position, b.position],
    [a.id, b.id],
  ]) {
    if (x !== y) return x < y ? -1 : 1;
  }
  return 0;
}
// Match the API's anchor semantics, including moves to an empty day.
// A vanished anchor must never cause a local move to an unrelated position.
export function projectedMove(items: Stop[], id: string, slot: Slot) {
  const item = items.find((i) => i.id === id);
  if (!item) return;
  const group = items
    .filter((i) => i.id !== id && i.dayDate === slot.dayDate)
    .sort(byPosition);
  const anchor = slot.beforeItemId ?? slot.afterItemId;
  let index = 0;
  if (anchor) {
    index = group.findIndex((i) => i.id === anchor);
    if (index < 0) return;
    if (slot.afterItemId) index++;
  }
  const left = group[index - 1]?.position ?? null,
    right = group[index]?.position ?? null;
  const moved = { ...item, dayDate: slot.dayDate, outsideDates: false };
  if (left === null || left !== right) {
    try {
      const position = generateKeyBetween(left, right);
      if (position.length <= 32)
        return { moved: { ...moved, position }, rekeyed: [] };
    } catch {
      // The API also rekeys the destination day around legacy positions.
    }
  }
  const positions = generateNKeysBetween(null, null, group.length + 1);
  return {
    moved: { ...moved, position: positions[index] },
    rekeyed: group.flatMap((stop, i) => {
      const position = positions[i < index ? i : i + 1];
      return position === stop.position ? [] : [{ ...stop, position }];
    }),
  };
}
