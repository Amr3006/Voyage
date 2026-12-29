import { useEffect, useState } from "react";
import { v7 } from "uuid";
import {
  markdown,
  progress,
  type Entry,
  type Inbox,
} from "../../../packages/planning";
import type { api as request, Trip } from "./workspace";
type Common = { token: string; online: boolean; api: typeof request };
export function Notifications({
  token,
  online,
  api,
  revision,
}: Common & { revision: number }) {
  const [open, toggle] = useState(false),
    [data, set] = useState<Inbox>(),
    [error, report] = useState(false),
    [attempt, retry] = useState(0);
  useEffect(() => {
    if (!online) return;
    const controller = new AbortController();
    const load = async () => {
      try {
        const result = await api<Inbox>(
          token,
          "/notifications?limit=100",
          "GET",
          undefined,
          undefined,
          false,
          controller.signal,
        );
        if (!controller.signal.aborted) {
          set(result);
          report(false);
        }
      } catch {
        if (!controller.signal.aborted) report(true);
      }
    };
    void load();
    const timer = setInterval(load, 60000);
    return () => {
      clearInterval(timer);
      controller.abort();
    };
  }, [api, token, online, revision, attempt]);
  async function read(id?: string) {
    try {
      await api(
        token,
        "/notifications/" + (id ?? "read-all"),
        id ? "PATCH" : "POST",
      );
      retry((n) => n + 1);
    } catch {
      report(true);
    }
  }
  return (
    <section className="ledger">
      <button aria-expanded={open} onClick={() => toggle(!open)}>
        Notifications ·{" "}
        <span aria-live="polite">{data?.unreadCount ?? "–"} unread</span>
      </button>
      {open && (
        <aside>
          <h2>Notifications</h2>
          {error && (
            <p role="alert">
              Could not refresh.{" "}
              <button onClick={() => retry((n) => n + 1)}>Retry</button>
            </p>
          )}
          {!data && !error && (
            <p>{online ? "Loading…" : "Reconnect to check notifications."}</p>
          )}
          {data && !data.data.length && <p>No notifications yet.</p>}
          {!!data?.unreadCount && (
            <button disabled={!online} onClick={() => read()}>
              Mark all as read
            </button>
          )}
          {data?.data.map((n) => (
            <article key={n.id}>
              {n.type.replaceAll("_", " ")} ·{" "}
              {new Date(n.createdAt).toLocaleString()}{" "}
              {n.readAt ? (
                "Read"
              ) : (
                <button disabled={!online} onClick={() => read(n.id)}>
                  Mark as read
                </button>
              )}
            </article>
          ))}
          {data?.page.nextCursor && (
            <button
              disabled={!online}
              onClick={async () => {
                try {
                  const page = await api<Inbox>(
                    token,
                    "/notifications?limit=100&cursor=" + data.page.nextCursor,
                  );
                  set({ ...page, data: [...data.data, ...page.data] });
                } catch {
                  report(true);
                }
              }}
            >
              Older notifications
            </button>
          )}
        </aside>
      )}
    </section>
  );
}
export function Notebook({
  token,
  online,
  api,
  trip,
  people,
}: Common & { trip: Trip; people: { id: string; displayName: string }[] }) {
  const root = "/" + trip.id;
  const [revision, reload] = useState(0),
    [notes, setNotes] = useState<Entry[]>(),
    [lists, setLists] = useState<Entry[]>(),
    [error, fail] = useState(""),
    [busy, setBusy] = useState(false);
  const [draft, edit] = useState<Entry>({ id: "", version: 0 });
  const writable = !trip.archivedAt && trip.myRole !== "viewer",
    disabled = !online || busy;
  useEffect(() => {
    if (!online) return;
    const controller = new AbortController();
    async function all(path: string) {
      const rows: Entry[] = [];
      let cursor: string | null = null;
      do {
        const page: { data: Entry[]; page: { nextCursor: string | null } } =
          await api(
            token,
            root + path + "?limit=100" + (cursor ? "&cursor=" + cursor : ""),
            "GET",
            undefined,
            undefined,
            false,
            controller.signal,
          );
        rows.push(...page.data);
        cursor = page.page.nextCursor;
      } while (cursor);
      return rows;
    }
    void Promise.all([all("/notes"), all("/checklists")])
      .then(([n, l]) => {
        if (!controller.signal.aborted) {
          setNotes(n);
          setLists(l);
        }
      })
      .catch(() => {
        if (!controller.signal.aborted) fail("Could not load notes and lists.");
      });
    return () => controller.abort();
  }, [token, root, online, revision, api, trip]);
  async function write(path: string, body?: object, old?: Entry) {
    if (!body && !confirm("Delete this entry and its contents?")) return false;
    const project=(entry:Entry)=>setLists(rows=>rows?.map(l=>({...l,items:l.items?.map(i=>i.id===entry.id?entry:i)})));
    const checking=old&&body&&"isChecked" in body;
    if(checking)project({...old,isChecked:!!body.isChecked});
    setBusy(true);
    fail("");
    try {
      const saved=await api<Entry>(
        token,
        root + path + (old ? "/" + old.id : ""),
        old ? (body ? "PATCH" : "DELETE") : "POST",
        old ? body : { ...body, id: v7() },
        old?.version,
      );
      if(checking)project(saved);reload((n) => n + 1);
      return true;
    } catch (e) {
      if(checking)project(old);fail((e as Error).message);
      return false;
    } finally {
      setBusy(false);
    }
  }
  return (
    <section className="ledger">
      {error && (
        <p role="alert">
          {error}{" "}
          <button
            onClick={() => {
              fail("");
              reload((n) => n + 1);
            }}
          >
            Reload
          </button>
        </p>
      )}
      {!notes && online && !error && (
        <p role="status">Loading notes and lists…</p>
      )}
      <div className="ledger-grid">
        <div>
          <h2>Trip notes</h2>
          {writable && (
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                if (
                  await write(
                    "/notes",
                    { title: draft.title, body: draft.body ?? "" },
                    draft.id ? draft : undefined,
                  )
                )
                  edit({ id: "", version: 0 });
              }}
            >
              <label>
                Note title
                <input
                  required
                  maxLength={160}
                  value={draft.title ?? ""}
                  onChange={(e) => edit({ ...draft, title: e.target.value })}
                />
              </label>
              <label>
                Markdown · headings, bold and bullets
                <textarea
                  rows={5}
                  maxLength={50000}
                  value={draft.body ?? ""}
                  onChange={(e) => edit({ ...draft, body: e.target.value })}
                />
              </label>
              <button className="solid" disabled={disabled}>
                {draft.id ? "Save note" : "Add note"}
              </button>
              {draft.id && (
                <button
                  type="button"
                  onClick={() => edit({ id: "", version: 0 })}
                >
                  Cancel edit
                </button>
              )}
            </form>
          )}
          {notes && !notes.length && <p>No notes yet.</p>}
          {notes?.map((n) => (
            <article key={n.id}>
              <h3>
                {n.pinned ? "Pinned · " : ""}
                {n.title}
              </h3>
              {markdown(n.body ?? "").map((line, i) => (
                <div key={i} style={{ whiteSpace: "pre-wrap" }}>
                  {line.parts.map((p, j) =>
                    p.bold || line.heading ? (
                      <strong key={j}>{p.text}</strong>
                    ) : (
                      p.text
                    ),
                  )}
                  {"\n"}
                </div>
              ))}
              {writable && (
                <footer>
                  <button
                    disabled={disabled}
                    onClick={() => write("/notes", { pinned: !n.pinned }, n)}
                  >
                    {n.pinned ? "Unpin" : "Pin"}
                  </button>
                  <button onClick={() => edit(n)}>Edit note</button>
                  <button
                    disabled={disabled}
                    onClick={() => write("/notes", undefined, n)}
                  >
                    Delete note
                  </button>
                </footer>
              )}
            </article>
          ))}
        </div>
        <div>
          <h2>Checklists</h2>
          {writable && (
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                const f = e.currentTarget;
                if (
                  await write(
                    "/checklists",
                    Object.fromEntries(new FormData(f)),
                  )
                )
                  f.reset();
              }}
            >
              <label>
                List title
                <input name="title" required maxLength={160} />
              </label>
              <label>
                List type
                <select name="kind">
                  <option value="packing">Packing</option>
                  <option value="todo">To-do</option>
                  <option value="custom">Custom</option>
                </select>
              </label>
              <button className="solid" disabled={disabled}>
                Create checklist
              </button>
            </form>
          )}
          {lists && !lists.length && <p>No checklists yet.</p>}
          {lists?.map((l) => {
            const path = "/checklists/" + l.id + "/items";
            return (
              <article key={l.id}>
                <h3>
                  {l.title} · {l.kind}
                </h3>
                <p role="status">{progress(l.items ?? [])}</p>
                {l.items?.map((i) => (
                  <div key={i.id}>
                    <label>
                      <input
                        type="checkbox"
                        disabled={!writable || disabled}
                        checked={!!i.isChecked}
                        onChange={() =>
                          write(path, { isChecked: !i.isChecked }, i)
                        }
                      />
                      {i.text}
                    </label>
                    {writable ? (
                      <footer>
                        <label>
                          Assigned to
                          <select
                            disabled={disabled}
                            value={i.assigneeMemberId ?? ""}
                            onChange={(e) =>
                              write(
                                path,
                                { assigneeMemberId: e.target.value || null },
                                i,
                              )
                            }
                          >
                            <option value="">Unassigned</option>
                            {people.map((p) => (
                              <option key={p.id} value={p.id}>
                                {p.displayName}
                              </option>
                            ))}
                          </select>
                        </label>
                        <button
                          disabled={disabled}
                          onClick={() => {
                            const text = prompt("Item text", i.text);
                            if (text) void write(path, { text }, i);
                          }}
                        >
                          Rename item
                        </button>
                        <button
                          disabled={disabled}
                          onClick={() => write(path, undefined, i)}
                        >
                          Delete item
                        </button>
                      </footer>
                    ) : (
                      people.find((p) => p.id === i.assigneeMemberId)
                        ?.displayName
                    )}
                  </div>
                ))}
                {writable && (
                  <>
                    <form
                      onSubmit={async (e) => {
                        e.preventDefault();
                        const f = e.currentTarget;
                        if (
                          await write(path, Object.fromEntries(new FormData(f)))
                        )
                          f.reset();
                      }}
                    >
                      <label>
                        New item
                        <input name="text" maxLength={300} required />
                      </label>
                      <button disabled={disabled}>Add item</button>
                    </form>
                    <button
                      disabled={disabled}
                      onClick={() => write("/checklists", undefined, l)}
                    >
                      Delete checklist
                    </button>
                  </>
                )}
              </article>
            );
          })}
        </div>
      </div>
    </section>
  );
}
