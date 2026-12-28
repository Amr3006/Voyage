import { generateKeyBetween } from "fractional-indexing";
import type { Stop } from "./store.ts";

export type Slot = {
  dayDate: string | null;
  beforeItemId?: string;
  afterItemId?: string;
};
export function byPosition(a: Stop, b: Stop) {
  const x = [a.dayDate ?? "~", a.position, a.id].join("!");
  const y = [b.dayDate ?? "~", b.position, b.id].join("!");
  return x < y ? -1 : x > y ? 1 : 0;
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
  if (left !== null && left === right) return;
  return {
    ...item,
    dayDate: slot.dayDate,
    outsideDates: false,
    position: generateKeyBetween(left, right),
  };
}
