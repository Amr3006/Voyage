import { useEffect, useState, useRef } from "react";
import { Avatar } from "./avatar";
import { Brand } from "./brand";
import { Postcard } from "./postcard";
import { Editor } from "./trip-editor";
import "./workspace.css";

export type Trip = {
  id: string;
  title: string;
  destinationName: string;
  startDate: string;
  endDate: string;
  description: string | null;
  timezone: string;
  baseCurrency: string;
  memberCount: number;
  myRole: "viewer" | "editor" | "owner";
  archivedAt: string | null;
  version: number;
};
type Member = {
  id: string;
  displayName: string;
  avatarUrl: string | null;
  role: string;
  kind: string;
  joinedAt: string;
  colorToken: string;
};
type Page = { data: Trip[]; page: { nextCursor: string | null } };
type View = {
  trip: Trip;
  itemCount: number;
  unscheduledCount: number;
  members: Member[];
};
const buckets = ["all", "ongoing", "upcoming", "past", "archived"];
function date(value: string) {
  return new Intl.DateTimeFormat("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  }).format(new Date(value));
}
function dates(t: Trip) {
  return (
    date(t.startDate) +
    (t.endDate === t.startDate ? "" : " – " + date(t.endDate))
  );
}
function bucket(t: Trip) {
  if (t.archivedAt) return "archived";
  const today = new Intl.DateTimeFormat("sv-SE", {
    timeZone: t.timezone,
  }).format(new Date());
  return today < t.startDate
    ? "upcoming"
    : today > t.endDate
      ? "past"
      : "ongoing";
}
function variant(trip: Trip) {
  return (
    Array.from(trip.destinationName).reduce((a, c) => a + c.charCodeAt(0), 0) %
    3
  );
}
async function api<T>(
  token: string,
  path: string,
  method = "GET",
  body?: object,
  version?: number,
  undo = false,
  signal?: AbortSignal,
): Promise<T> {
  const response = await fetch("/api/trips" + path, {
    method,
    signal,
    headers: {
      Authorization: "Bearer " + token,
      "Content-Type": "application/json",
      "X-Voyage-CSRF": "1",
      ...(version && { "If-Match": '"' + version + '"' }),
      ...(undo && { "X-Voyage-Undo-Dates": "1" }),
    },
    body: body ? JSON.stringify(body) : undefined,
  });
  if (response.status === 204) return undefined as T;
  const result = await response.json().catch(() => null);
  if (!response.ok)
    throw Error(
      result?.title ||
        "Could not reach Voyage. Check your connection and retry.",
    );
  return result;
}
export function Workspace({
  name,
  avatarUrl,
  token,
  profile,
}: {
  name: string;
  avatarUrl: string | null;
  token: string;
  profile: () => void;
}) {
  const [items, setItems] = useState<Trip[]>([]);
  const [q, setQ] = useState("");
  const [filter, setFilter] = useState("all");
  const [loading, setLoading] = useState(true);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [view, setView] = useState<View | null>(null);
  const [edit, setEdit] = useState(false);
  const [grid, setGrid] = useState(false);
  const [revision, reload] = useState(0);
  const [undo, setUndo] = useState<Trip | null>(null);
  const [online, setOnline] = useState(true);
  const title = useRef<HTMLHeadingElement>(null);
  const trip = view?.trip;
  useEffect(() => {
    const update = () => setOnline(navigator.onLine);
    update();
    window.addEventListener("online", update);
    window.addEventListener("offline", update);
    return () => {
      window.removeEventListener("online", update);
      window.removeEventListener("offline", update);
    };
  }, []);
  useEffect(() => {
    if (trip) return;
    const abort = new AbortController();
    const timer = setTimeout(
      async () => {
        try {
          setLoading(true);
          setError("");
          let cursor: string | null = null;
          const all: Trip[] = [];
          do {
            const params = new URLSearchParams({
              bucket: filter,
              q,
              limit: "100",
            });
            if (cursor) params.set("cursor", cursor);
            const page: Page = await api(
              token,
              "?" + params,
              "GET",
              undefined,
              undefined,
              false,
              abort.signal,
            );
            cursor = page.page.nextCursor;
            all.push(...page.data);
          } while (cursor);
          if (!abort.signal.aborted)
            setItems(
              all.sort((a, b) => a.startDate.localeCompare(b.startDate)),
            );
        } catch (e) {
          if (!abort.signal.aborted) setError((e as Error).message);
        } finally {
          if (!abort.signal.aborted) setLoading(false);
        }
      },
      q ? 200 : 0,
    );
    return () => {
      clearTimeout(timer);
      abort.abort();
    };
  }, [q, filter, token, revision, trip, online]);
  useEffect(() => {
    if (!edit) title.current?.focus();
  }, [trip?.id, edit]);
  async function run(task: () => Promise<void>) {
    setError("");
    setNotice("");
    setPending(true);
    try {
      await task();
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setPending(false);
    }
  }
  async function open(id: string) {
    const [summary, members] = await Promise.all([
      api<Omit<View, "members">>(token, "/" + id + "/summary"),
      api<{ data: Member[] }>(token, "/" + id + "/members"),
    ]);
    setView({ ...summary, members: members.data });
    setUndo(null);
  }
  function back() {
    setError("");
    setNotice("");
    setUndo(null);
    setLoading(true);
    setView(null);
    reload((n) => n + 1);
  }
  async function save(body: object) {
    const updated = await api<Trip>(
      token,
      trip ? "/" + trip.id : "",
      trip ? "PATCH" : "POST",
      body,
      trip?.version,
    );
    setEdit(false);
    setNotice("");
    setError("");
    await run(async () => {
      await open(updated.id);
      if (
        trip &&
        (updated.startDate !== trip.startDate ||
          updated.endDate !== trip.endDate)
      )
        setUndo(trip);
      setNotice(trip ? "Trip updated." : "Trip created.");
    });
  }
  function action(kind: "archive" | "unarchive" | "delete" | "undo") {
    if (!trip) return;
    const path = "/" + trip.id;
    if (
      kind === "delete" &&
      !window.confirm(
        "Delete “" +
          trip.title +
          "”? It will disappear for everyone and be permanently removed after 30 days.",
      )
    )
      return;
    void run(async () => {
      if (kind === "delete") {
        await api(token, path, "DELETE", undefined, trip.version);
        back();
        setNotice("Trip deleted.");
        return;
      }
      if (kind === "undo" && undo)
        await api(
          token,
          path,
          "PATCH",
          { startDate: undo.startDate, endDate: undo.endDate },
          trip.version,
          true,
        );
      else await api(token, path + "/" + kind, "POST");
      await open(trip.id);
      setNotice(
        kind === "undo"
          ? "Dates restored."
          : kind === "archive"
            ? "Trip archived."
            : "Trip restored.",
      );
    });
  }
  const hero = items.find(
    (t) => bucket(t) === "ongoing" || bucket(t) === "upcoming",
  );
  const empty = !items.length && !q && filter === "all";
  return (
    <div className="workspace">
      <header>
        <div className="bar">
          <Brand />
          <button className="user" onClick={profile} aria-label="Your profile">
            <Avatar name={name} url={avatarUrl} />
            {name}
          </button>
        </div>
      </header>
      <main className="desk" aria-busy={pending}>
        <div className="tools heading">
          <div>
            {trip && (
              <button onClick={back} disabled={pending}>
                ← My trips
              </button>
            )}
            <h1 ref={title} tabIndex={-1}>
              {trip?.title || "My trips"}
            </h1>
          </div>
          {!trip ? (
            <button
              className="solid"
              onClick={() => setEdit(true)}
              disabled={pending || !online}
            >
              ＋ New trip
            </button>
          ) : (
            !trip.archivedAt &&
            trip.myRole !== "viewer" && (
              <button
                className="solid"
                disabled={pending || !online}
                onClick={() => setEdit(true)}
              >
                Edit trip
              </button>
            )
          )}
        </div>
        {!online && <p role="alert">Offline. Reconnect to make changes.</p>}
        {error && (
          <p role="alert">
            {error}{" "}
            <button onClick={() => (trip ? run(() => open(trip.id)) : back())}>
              Reload
            </button>
          </p>
        )}
        {notice && (
          <p role="status">
            {notice}{" "}
            {undo && (
              <button onClick={() => action("undo")} disabled={pending}>
                Undo date change
              </button>
            )}
          </p>
        )}
        {trip && view ? (
          <div>
            <div className="feature">
              <Postcard variant={variant(trip)} />
              <div className="caption">
                <small>
                  {bucket(trip)} · {trip.myRole}
                </small>
                <h2>{trip.destinationName}</h2>
                <p>{dates(trip)}</p>
              </div>
            </div>
            <div className="overview">
              <article>
                <h2>Trip details</h2>
                <dl>
                  <dt>Time zone</dt>
                  <dd>{trip.timezone}</dd>
                  <dt>Base currency</dt>
                  <dd>{trip.baseCurrency}</dd>
                  <dt>Itinerary items</dt>
                  <dd>{view.itemCount}</dd>
                  <dt>Ideas</dt>
                  <dd>{view.unscheduledCount}</dd>
                </dl>
                {trip.description && (
                  <p className="description">{trip.description}</p>
                )}
              </article>
              <article>
                <h2>Members ({view.members.length})</h2>
                <ul>
                  {view.members.map((m) => (
                    <li className="person" key={m.id}>
                      <Avatar
                        name={m.displayName}
                        url={m.avatarUrl}
                        color={m.colorToken}
                      />
                      <div>
                        {m.displayName}
                        {m.kind === "placeholder" ? " (placeholder)" : ""}
                        <p>Joined {date(m.joinedAt)}</p>
                      </div>
                      <b>{m.role}</b>
                    </li>
                  ))}
                </ul>
              </article>
            </div>
            {trip.archivedAt && <p>Archived trips are read-only.</p>}
            {trip.myRole === "owner" && (
              <div className="manage">
                <button
                  disabled={pending || !online}
                  onClick={() =>
                    action(trip.archivedAt ? "unarchive" : "archive")
                  }
                >
                  {trip.archivedAt ? "Restore trip" : "Archive trip"}
                </button>
                <button
                  className="danger"
                  disabled={pending || !online}
                  onClick={() => action("delete")}
                >
                  Delete trip
                </button>
              </div>
            )}
          </div>
        ) : (
          <>
            {!loading &&
              !error &&
              !q &&
              filter === "all" &&
              (hero || empty) && (
                <div className="feature">
                  <Postcard variant={hero ? variant(hero) : 0} />
                  <div className="caption">
                    <small>
                      {hero
                        ? bucket(hero) === "ongoing"
                          ? "In progress"
                          : "Next up"
                        : "Your travel journal"}
                    </small>
                    <h2>{hero ? hero.title : "Where to first?"}</h2>
                    <p>
                      {hero
                        ? hero.destinationName
                        : "Choose a destination and dates to start planning."}
                    </p>
                    {hero && (
                      <button
                        disabled={pending}
                        onClick={() => run(() => open(hero.id))}
                      >
                        View trip →
                      </button>
                    )}
                  </div>
                </div>
              )}
            <div className="tools options">
              <div className="filters" role="group" aria-label="Filter trips">
                {buckets.map((b) => (
                  <button
                    key={b}
                    aria-pressed={filter === b}
                    onClick={() => {
                      setFilter(b);
                      setNotice("");
                    }}
                  >
                    {b[0].toUpperCase() + b.slice(1)}
                  </button>
                ))}
              </div>
              <div className="search">
                <input
                  type="search"
                  maxLength={200}
                  aria-label="Search trips"
                  placeholder="Search trips"
                  value={q}
                  onChange={(e) => setQ(e.target.value)}
                />
                <button
                  aria-label={grid ? "List view" : "Grid view"}
                  onClick={() => setGrid(!grid)}
                >
                  <svg
                    aria-hidden="true"
                    viewBox="0 0 20 20"
                    width="20"
                    fill="currentColor"
                  >
                    <path
                      d={
                        grid
                          ? "M1 2h18v3H1zM1 9h18v3H1zM1 16h18v3H1z"
                          : "M1 1h8v8H1zM11 1h8v8h-8zM1 11h8v8H1zM11 11h8v8h-8z"
                      }
                    />
                  </svg>
                </button>
              </div>
            </div>
            {loading ? (
              <p role="status">Loading trips…</p>
            ) : (
              !error &&
              (!items.length ? (
                <p role="status">
                  {empty
                    ? "No trips yet. Select New trip to begin."
                    : "No trips match this search or filter."}
                </p>
              ) : (
                <ul className={grid ? "tiles" : "rows"}>
                  {items.map((t) => (
                    <li key={t.id}>
                      <button
                        disabled={pending}
                        onClick={() => run(() => open(t.id))}
                      >
                        <Postcard variant={variant(t)} />
                        <div>
                          <strong>{t.title}</strong>
                          <span>{t.destinationName}</span>
                        </div>
                        <span>{dates(t)}</span>
                        <span>
                          {t.memberCount}{" "}
                          {t.memberCount === 1 ? "member" : "members"}
                        </span>
                        <b>{bucket(t)}</b>
                      </button>
                    </li>
                  ))}
                </ul>
              ))
            )}
          </>
        )}
        {edit && (
          <Editor trip={trip} save={save} close={() => setEdit(false)} />
        )}
      </main>
    </div>
  );
}
