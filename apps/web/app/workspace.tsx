import { Assistant } from "./assistant";
import { Notebook, Notifications } from "./notebook";
import { Ledger } from "./ledger";
import { Planner } from "./planner";
import { io } from "socket.io-client";
import { Invitation } from "./invitation";
import { useEffectEvent, useEffect, useState, useRef } from "react";
import { Avatar } from "./avatar";
import { Brand } from "./brand";
import { Postcard } from "./postcard";
import { Editor } from "./trip-editor";
import "./workspace.css";

export type Trip = {
  id: string;
  title: string;
  destinationName: string;
  destinationLat: number | null;
  destinationLng: number | null;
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
  userId?: string;
  version: number;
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
  invitations: { id: string; email: string; role: string; expiresAt: string }[];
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
    2
  );
}
export async function api<T>(
  token: string,
  path: string,
  method = "GET",
  body?: object,
  version?: number,
  undo = false,
  signal?: AbortSignal,
): Promise<T> {
  const response = await fetch(
    (path.startsWith("/notifications") || path.startsWith("/fx/")
      ? "/api"
      : "/api/trips") + path,
    {
      method,
      signal,
      headers: {
        Authorization: "Bearer " + token,
        "Content-Type": "application/json",
        "X-Voyage-CSRF": "1",
        ...(method === "POST" &&
          (path.endsWith("/expenses") ||
            path.endsWith("/settlements") ||
            /\/(items|notes|checklists)$/.test(path)) &&
          body &&
          "id" in body && { "Idempotency-Key": String(body.id) }),
        ...(version && { "If-Match": '"' + version + '"' }),
        ...(undo && { "X-Voyage-Undo-Dates": "1" }),
      },
      body: body ? JSON.stringify(body) : undefined,
    },
  );
  if (response.status === 204) return undefined as T;
  const result = await response.json().catch(() => null);
  if (!response.ok)
    throw Object.assign(
      Error(
        result?.title ||
          "Could not reach Voyage. Check your connection and retry.",
      ),
      { status: response.status },
    );
  return result;
}
export function Workspace({
  onExpired,
  realtime,
  invite,
  dismiss,
  userId,
  name,
  avatarUrl,
  token,
  profile,
}: {
  onExpired: () => void;
  realtime: string;
  invite: string;
  dismiss: () => void;
  userId: string;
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
  const [edit, setEdit] = useState<Trip | boolean>(false);
  const [hint, signal] = useState(0);
  const [planning, setPlanning] = useState<
    boolean | "expenses" | "notes" | "assistant"
  >(false);
  const [grid, setGrid] = useState(false);
  const [revision, reload] = useState(0);
  const [undo, setUndo] = useState<Trip | null>(null);
  const [online, setOnline] = useState(true);
  const title = useRef<HTMLHeadingElement>(null);
  const search = useRef<HTMLInputElement>(null);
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
  const generation = useRef(0);
  const deletedTrip = useRef<string | null>(null);
  async function open(id: string, live = false) {
    const request = ++generation.current;
    const [summary, members] = await Promise.all([
      api<Omit<View, "members" | "invitations">>(token, "/" + id + "/summary"),
      api<{ data: Member[] }>(token, "/" + id + "/members"),
    ]);
    const invitations =
      summary.trip.myRole === "owner"
        ? (
            await api<{ data: View["invitations"] }>(
              token,
              "/" + id + "/invitations",
            )
          ).data
        : [];
    if (request !== generation.current) return;
    setView({ ...summary, members: members.data, invitations });
    if (live) {
      if (summary.trip.myRole === "viewer" || summary.trip.archivedAt)
        setEdit(false);
      return;
    }
    setUndo(null);
  }
  function back() {
    generation.current++;
    setPlanning(false);
    setItems([]);
    setEdit(false);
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
      typeof edit === "object" ? edit.version : trip?.version,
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
        deletedTrip.current = trip.id;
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
  const refresh = useEffectEvent(async (id: string) => {
    if (trip?.id !== id || pending) return;
    try {
      await open(id, true);
    } catch (e) {
      if ((e as { status?: number }).status === 404) revoked(id);
      else setError((e as Error).message);
    }
  });
  const revoked = useEffectEvent((id: string) => {
    // A room eviction can arrive after DELETE succeeds but before React commits back().
    if (trip?.id === id && deletedTrip.current !== id) {
      back();
      setNotice("You no longer have access to this trip.");
    }
  });
  const expire = useEffectEvent(onExpired);
  const id = trip?.id;
  const membershipId = view?.members.find((m) => m.userId === userId)?.id;
  useEffect(() => {
    if (!online) return;
    const socket = io(realtime + "/realtime", {
      auth: { token, deviceId: crypto.randomUUID() },
      transports: ["websocket", "polling"],
      tryAllTransports: true,
      reconnectionDelayMax: 30000,
    });
    let seq = -1;
    socket.on("notification.new", () => signal((n) => n + 1));
    function join() {
      if (!id) return;
      socket.emit(
        "trip:join",
        { tripId: id },
        (reply: { ok: boolean; seq: number }) => {
          if (!socket.connected) return;
          if (reply.ok) seq = reply.seq;
          void refresh(id!);
        },
      );
    }
    socket.on("connect", join);
    socket.on("connect_error", (error) => {
      if (
        "data" in error &&
        (error.data as { code?: string })?.code === "TOKEN_EXPIRED"
      )
        expire();
    });
    socket.on("settlement.changed", (event) => {
      if (id && event.tripId === id)
        setNotice(
          event.status === "pending"
            ? "Payment awaiting your review."
            : "Payment " + event.status + ".",
        );
    });
    socket.on("trip.changed", (event) => {
      if (id && event.tripId === id && event.seq > seq) {
        seq = event.seq;
        void refresh(id);
      }
    });
    socket.on("member.changed", (event) => {
      if (id && event.tripId === id) {
        // A newly created trip also emits a join for its owner.
        if (event.change === "joined" && event.memberId !== membershipId)
          setNotice("A member joined the trip.");
        join();
      }
    });
    socket.on("access.revoked", (event) => {
      if (id && event.tripId === id) revoked(id);
    });
    const poll = setInterval(() => {
      if (id && !document.hidden) void refresh(id);
    }, 60000);
    return () => {
      clearInterval(poll);
      socket.disconnect();
    };
  }, [id, token, online, realtime, membershipId]);
  function manage(
    path: string,
    method: string,
    body?: object,
    version?: number,
  ) {
    if (!trip) return;
    void run(async () => {
      await api(token, "/" + trip.id + "/" + path, method, body, version);
      if (path === "leave") back();
      else {
        await open(trip.id);
        if (path === "invitations")
          setNotice("Invitation queued for delivery.");
      }
    });
  }
  const hero = items.find(
    (t) => bucket(t) === "ongoing" || bucket(t) === "upcoming",
  );
  const empty = !items.length && !q && filter === "all";
  return (
    <div className="workspace">
      <a className="skip" href="#journal">
        Skip to trip content
      </a>
      <header>
        <div className="bar">
          <Brand />
          <button className="user" onClick={profile} aria-label="Your profile">
            <Avatar name={name} url={avatarUrl} />
            <span className="profile-name" title={name}>
              {name}
            </span>
          </button>
        </div>
      </header>
      <main id="journal" tabIndex={-1} className="desk" aria-busy={pending}>
        <div className="tools heading">
          <div>
            {trip && (
              <button onClick={back} disabled={pending}>
                ← My trips
              </button>
            )}
            {!trip && <small className="kicker">Travel journal</small>}
            <h1 ref={title} tabIndex={-1}>
              {trip?.title || "My trips"}
            </h1>
          </div>
          {!trip ? (
            <button
              className="solid"
              onClick={() => setEdit(trip ?? true)}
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
                onClick={() => setEdit(trip ?? true)}
              >
                Edit trip
              </button>
            )
          )}
        </div>
        <Notifications
          key={userId}
          api={api}
          token={token}
          online={online}
          revision={hint}
        />
        {invite && (
          <Invitation
            key={invite}
            code={invite}
            token={token}
            close={(id) => {
              dismiss();
              if (id) void run(() => open(id));
            }}
          />
        )}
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
            {(trip.archivedAt || trip.myRole === "viewer") && (
              <p className="readonly">
                {trip.archivedAt
                  ? "Archived trips are read-only."
                  : "Viewer access · You can review payments sent to you."}
              </p>
            )}
            <nav className="trip-tabs" aria-label="Trip views">
              <button
                aria-pressed={!planning}
                onClick={() => setPlanning(false)}
              >
                Overview
              </button>
              <button
                aria-pressed={planning === true}
                onClick={() => setPlanning(true)}
              >
                Day planner
              </button>
              <button
                aria-pressed={planning === "expenses"}
                onClick={() => setPlanning("expenses")}
              >
                Expenses
              </button>
              <button
                aria-pressed={planning === "notes"}
                onClick={() => setPlanning("notes")}
              >
                Notes &amp; lists
              </button>
              <button
                aria-pressed={planning === "assistant"}
                onClick={() => setPlanning("assistant")}
              >
                Assistant
              </button>
            </nav>
            {planning === "assistant" ? (
              <Assistant
                key={trip.id}
                trip={trip.id}
                write={!trip.archivedAt && trip.myRole !== "viewer"}
                token={token}
                online={online}
              />
            ) : planning === "notes" ? (
              <Notebook
                key={trip.id}
                trip={trip}
                api={api}
                people={view.members}
                online={online}
                token={token}
              />
            ) : planning === "expenses" ? (
              <Ledger
                key={trip.id}
                trip={trip}
                me={membershipId}
                people={view.members}
                token={token}
                online={online}
                api={api}
              />
            ) : planning ? (
              <Planner
                key={trip.id}
                trip={trip}
                online={online}
                token={token}
              />
            ) : (
              <>
                <div className="feature">
                  <Postcard hero variant={variant(trip)} />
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
                          {trip.myRole === "owner" &&
                            !trip.archivedAt &&
                            m.role !== "owner" &&
                            m.kind === "user" && (
                              <fieldset
                                disabled={pending || !online}
                                className="sharing"
                                aria-label={"Manage " + m.displayName}
                              >
                                <button
                                  onClick={() =>
                                    manage(
                                      "members/" + m.id,
                                      "PATCH",
                                      {
                                        role:
                                          m.role === "viewer"
                                            ? "editor"
                                            : "viewer",
                                      },
                                      m.version,
                                    )
                                  }
                                >
                                  Make{" "}
                                  {m.role === "viewer" ? "editor" : "viewer"}
                                </button>
                                <button
                                  onClick={() => {
                                    if (
                                      confirm(
                                        "Transfer ownership to " +
                                          m.displayName +
                                          "? You will become an editor.",
                                      )
                                    )
                                      manage("transfer-ownership", "POST", {
                                        newOwnerMemberId: m.id,
                                      });
                                  }}
                                >
                                  Transfer ownership
                                </button>
                                <button
                                  className="danger"
                                  onClick={() => {
                                    if (
                                      confirm(
                                        "Remove " +
                                          m.displayName +
                                          " from this trip?",
                                      )
                                    )
                                      manage("members/" + m.id, "DELETE");
                                  }}
                                >
                                  Remove
                                </button>
                              </fieldset>
                            )}
                        </li>
                      ))}
                    </ul>
                    {!trip.archivedAt &&
                      (trip.myRole === "owner" ? (
                        <>
                          <form
                            onSubmit={(e) => {
                              e.preventDefault();
                              const data = new FormData(e.currentTarget);
                              manage("invitations", "POST", {
                                kind: "email",
                                email: data.get("email"),
                                role: data.get("role"),
                                expiresInDays: Number(data.get("expiry")),
                              });
                            }}
                          >
                            <fieldset
                              disabled={pending || !online}
                              className="sharing"
                            >
                              <legend>Invite by email</legend>
                              <label>
                                Email address
                                <input
                                  name="email"
                                  type="email"
                                  required
                                  maxLength={254}
                                />
                              </label>
                              <label>
                                Role
                                <select name="role">
                                  <option value="viewer">Viewer</option>
                                  <option value="editor">Editor</option>
                                </select>
                              </label>
                              <label>
                                Expires in days
                                <input
                                  name="expiry"
                                  type="number"
                                  required
                                  min={1}
                                  max={30}
                                  defaultValue={7}
                                />
                              </label>
                              <button className="solid">Send invitation</button>
                            </fieldset>
                            <p>
                              Viewers can read the trip. Editors can also change
                              trip details.
                            </p>
                          </form>
                          {view.invitations.length > 0 && (
                            <>
                              <h3>Pending invitations</h3>
                              {view.invitations.map((i) => (
                                <div className="person" key={i.id}>
                                  <span>
                                    {i.email} · {i.role}
                                    <br />
                                    Expires {date(i.expiresAt)}
                                  </span>
                                  <button
                                    disabled={pending || !online}
                                    onClick={() =>
                                      confirm(
                                        "Revoke the invitation to " +
                                          i.email +
                                          "?",
                                      ) &&
                                      manage("invitations/" + i.id, "DELETE")
                                    }
                                  >
                                    Revoke
                                  </button>
                                </div>
                              ))}
                            </>
                          )}
                        </>
                      ) : (
                        <button
                          disabled={pending || !online}
                          onClick={() => {
                            if (
                              confirm(
                                "Leave this trip? You will need a new invitation to return.",
                              )
                            )
                              manage("leave", "POST");
                          }}
                        >
                          Leave trip
                        </button>
                      ))}
                  </article>
                </div>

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
              </>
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
                  <Postcard hero variant={hero ? variant(hero) : 0} />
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
                  ref={search}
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
                <div className="no-results">
                  <p role="status">
                    {empty
                      ? "No trips yet. Select New trip to begin."
                      : "No trips match this search or filter."}
                  </p>
                  {!empty && (
                    <button
                      onClick={() => {
                        setFilter("all");
                        setQ("");
                        search.current?.focus();
                      }}
                    >
                      Clear search and filters
                    </button>
                  )}
                </div>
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
          <Editor
            trip={typeof edit === "object" ? edit : undefined}
            save={save}
            close={() => setEdit(false)}
          />
        )}
      </main>
    </div>
  );
}
