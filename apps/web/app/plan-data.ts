export type Point = { lat: number; lng: number };
export type Place = Point & {
  id: string;
  name: string;
  provider: string;
  address?: string;
  providerPlaceId?: string;
  attribution?: string;
};
export type Item = {
  id: string;
  title: string;
  dayDate: string | null;
  itemType: string;
  startTime: string | null;
  endTime: string | null;
  durationMinutes: number | null;
  notes: string | null;
  savedPlaceId: string | null;
  locationName: string | null;
  lat: number | null;
  lng: number | null;
  version: number;
  outsideDates: boolean;
  deletedAt: string | null;
  costEstimate: { amountMinor: number; currency: string } | null;
};
export function estimate(cost: NonNullable<Item["costEstimate"]>) {
  const digits =
    new Intl.NumberFormat("en", {
      style: "currency",
      currency: cost.currency,
    }).resolvedOptions().maximumFractionDigits ?? 2;
  const raw = String(cost.amountMinor).padStart(digits + 1, "0");
  return (
    cost.currency +
    " " +
    (digits ? raw.slice(0, -digits) + "." + raw.slice(-digits) : raw)
  );
}
export function days(start: string, end: string) {
  const values: string[] = [];
  for (let n = Date.parse(start); n <= Date.parse(end); n += 86400000)
    values.push(new Date(n).toISOString().slice(0, 10));
  return values;
}
export function label(day: string) {
  return day
    ? new Date(day).toLocaleDateString("en-GB", {
        timeZone: "UTC",
        weekday: "short",
        day: "numeric",
        month: "short",
      })
    : "Ideas";
}
function minutes(time: string) {
  return Number(time.slice(0, 2)) * 60 + Number(time.slice(3));
}
export function overlaps(items: Item[]) {
  const conflicts = new Set<string>();
  const timed = items
    .flatMap((i) => {
      if (!i.dayDate || !i.startTime) return [];
      const start = Date.parse(i.dayDate) / 60000 + minutes(i.startTime);
      const end =
        start +
        (i.endTime
          ? minutes(i.endTime) - minutes(i.startTime)
          : (i.durationMinutes ?? 0));
      return end > start ? [{ id: i.id, start, end }] : [];
    })
    .sort((a, b) => a.start - b.start);
  let latest: (typeof timed)[number] | undefined;
  for (const item of timed) {
    if (latest && item.start < latest.end) {
      conflicts.add(latest.id);
      conflicts.add(item.id);
    }
    if (!latest || latest.end < item.end) latest = item;
  }
  return conflicts;
}
export async function request<T>(
  token: string,
  path: string,
  method = "GET",
  body?: object,
  version?: number,
  signal?: AbortSignal,
): Promise<T> {
  const response = await fetch("/api/" + path, {
    signal,
    method,
    headers: {
      "Content-Type": "application/json",
      "X-Voyage-CSRF": "1",
      Authorization: "Bearer " + token,
      ...(version && { "If-Match": '"' + version + '"' }),
    },
    body: body ? JSON.stringify(body) : undefined,
  });
  if (response.status === 204) return undefined as T;
  const result = await response.json().catch(() => null);
  if (!response.ok)
    throw Error(
      result?.code === "VERSION_CONFLICT"
        ? "Someone changed this stop. Close and reopen it to use the latest details."
        : result?.code === "VALIDATION_FAILED"
          ? "Check dates, times, coordinates and cost."
          : result?.title || "Could not load the planner. Try again.",
    );
  return result;
}
export async function collection<T>(
  token: string,
  path: string,
  signal: AbortSignal,
) {
  const data: T[] = [];
  let cursor: string | null = null;
  do {
    const page: { data: T[]; page: { nextCursor: string | null } } =
      await request(
        token,
        path +
          (path.includes("?") ? "&" : "?") +
          "limit=100" +
          (cursor ? "&cursor=" + encodeURIComponent(cursor) : ""),
        "GET",
        undefined,
        undefined,
        signal,
      );
    data.push(...page.data);
    cursor = page.page.nextCursor;
  } while (cursor);
  return data;
}
