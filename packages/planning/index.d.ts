export type Mode = "walking" | "cycling" | "driving";
type Point = { lat: number; lng: number };
type Leg = { distanceMeters: number; durationSeconds: number };
export function route(
  points: Point[],
  mode: Mode,
): Leg & { geometry: string; legs: Leg[]; mode: Mode; attribution: string };
export function summary(points: Point[], mode: Mode): string;
export type EntryKind = "note" | "checklist" | "checklist_item";
export type Entry = {
  id: string;
  version: number;
  pending?: boolean;
  deletedAt?: string | null;
  title?: string;
  body?: string;
  pinned?: boolean;
  kind?: string;
  checklistId?: string;
  text?: string;
  position?: string;
  isChecked?: boolean;
  assigneeMemberId?: string | null;
  items?: Entry[];
};
export type Notice = {
  tripId?: string | null;
  pending?: boolean;
  id: string;
  type: string;
  readAt: string | null;
  createdAt: string;
};
export type Inbox = {
  unreadCount: number;
  data: Notice[];
  page: { nextCursor: string | null };
};
export function markdown(
  value: string,
): { heading: boolean; parts: { bold: boolean; text: string }[] }[];
export function progress(items: Entry[]): string;
