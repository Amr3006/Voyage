import type { Trip, Member, Stop, Place, Store } from "./store.ts";
type Vault = {
  getItemAsync(key: string): Promise<string | null>;
  setItemAsync(key: string, value: string): Promise<void>;
  deleteItemAsync(key: string): Promise<void>;
};
type Credentials = { deviceId: string; refreshToken: string; id: string };
type ResponseBody = {
  accessToken: string;
  refreshToken: string;
  user: { id: string };
};
export class Unauthorized extends Error {}
export async function request<T>(
  path: string,
  body?: object,
  token?: string,
): Promise<T> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 10000);
  try {
    const origin =
      process.env.EXPO_PUBLIC_VOYAGE_API_ORIGIN ?? "http://127.0.0.1:3000";
    const res = await fetch(origin + "/v1/" + path, {
      method: body ? "POST" : "GET",
      signal: controller.signal,
      headers: {
        "Content-Type": "application/json",
        ...(token ? { Authorization: "Bearer " + token } : {}),
      },
      body: body ? JSON.stringify(body) : undefined,
    });
    if (res.status === 401) throw new Unauthorized();
    if (!res.ok) throw Error("Request failed");
    return res.status === 204 ? (undefined as T) : await res.json();
  } finally {
    clearTimeout(timer);
  }
}
export function session(vault: Vault, api = request) {
  const active = "voyage.active";
  const key = (id: string) => "voyage.session." + id;
  let access = "",
    expires = 0,
    flight: Promise<string> | undefined;
  async function cached(): Promise<Credentials | null> {
    const id = await vault.getItemAsync(active);
    if (!id) return null;
    const raw = await vault.getItemAsync(key(id));
    return raw ? JSON.parse(raw) : null;
  }
  async function clear(id: string) {
    access = "";
    expires = 0;
    try {
      await vault.deleteItemAsync(active);
    } finally {
      await vault.deleteItemAsync(key(id));
    }
  }
  async function accept(data: ResponseBody, deviceId: string) {
    const id = data.user.id;
    try {
      await vault.setItemAsync(
        key(id),
        JSON.stringify({ deviceId, refreshToken: data.refreshToken, id }),
      );
      await vault.setItemAsync(active, id);
    } catch (error) {
      await clear(id);
      throw error;
    }
    access = data.accessToken;
    expires = Date.now() + 840000;
    return access;
  }
  async function rotate() {
    const c = await cached();
    if (!c) throw new Unauthorized();
    // Consume before dispatch. A crash or lost response must never replay this token.
    try {
      await clear(c.id);
      const data = await api<ResponseBody>("auth/refresh", {
        refreshToken: c.refreshToken,
        deviceId: c.deviceId,
      });
      if (data.user.id !== c.id) throw new Unauthorized();
      return await accept(data, c.deviceId);
    } catch {
      throw new Unauthorized();
    }
  }
  function token() {
    if (access && Date.now() < expires) return Promise.resolve(access);
    return (flight ??= rotate().finally(() => (flight = undefined)));
  }
  return {
    cached,
    token,
    login: async (
      email: string,
      password: string,
      deviceId: string,
      platform: string,
      displayName?: string,
    ) => {
      const data = await api<ResponseBody>(
        displayName ? "auth/register" : "auth/login",
        { email: email.trim(), password, platform, deviceId, displayName },
      );
      await accept(data, deviceId);
      return { id: data.user.id, deviceId };
    },
    logout: async () => {
      await flight?.catch(() => {});
      const c = await cached();
      if (!c) return false;
      await clear(c.id);
      try {
        await api("auth/logout", { refreshToken: c.refreshToken });
        return true;
      } catch {
        return false;
      }
    },
    async importTrips(store: Store, onChange: () => void) {
      const get = async <T>(path: string) =>
        api<T>(path, undefined, await token());
      async function pages<T>(path: string) {
        const result: T[] = [];
        let cursor: string | null = null;
        do {
          const page: { data: T[]; page: { nextCursor: string | null } } =
            await get(
              path +
                "?limit=100" +
                (cursor ? "&cursor=" + encodeURIComponent(cursor) : ""),
            );
          result.push(...page.data);
          cursor = page.page.nextCursor;
        } while (cursor);
        return result;
      }
      try {
        const known = new Set(store.trips().map((t) => t.id));
        for (const trip of await pages<Trip>("trips")) {
          if (known.has(trip.id)) continue;
          const root = "trips/" + trip.id + "/";
          const members = await get<{ data: Member[] }>(root + "members");
          const items = await pages<Stop>(root + "itinerary-items");
          const places = await pages<Place>(root + "places");
          store.seed({ trip, members: members.data, items, places });
          onChange();
        }
        store.completeImport();
      } catch (error) {
        if (error instanceof Unauthorized) {
          const c = await cached();
          if (c) await clear(c.id);
        }
        throw error;
      }
    },
  };
}
export function statusLabel(
  online: boolean,
  busy: boolean,
  error: boolean,
  { count, errors, last }: ReturnType<Store["status"]>,
) {
  const state = !online
    ? "Offline"
    : error || errors
      ? "Sync error"
      : busy
        ? "Syncing"
        : count
          ? ""
          : last
            ? "Synced"
            : "Waiting for first sync";
  return [
    state,
    count ? count + " pending" : "",
    errors ? errors + " need attention" : "",
  ]
    .filter(Boolean)
    .join(" · ");
}

export function compatible(app: string, minimum: string) {
  const version = /^\d+\.\d+\.\d+$/;
  if (!version.test(app) || !version.test(minimum)) return false;
  const current = app.split(".").map(Number);
  const required = minimum.split(".").map(Number);
  for (let i = 0; i < 3; i++)
    if (current[i] !== required[i]) return current[i] > required[i];
  return true;
}
