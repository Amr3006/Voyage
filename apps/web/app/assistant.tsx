import { useEffect, useRef, useState } from "react";
import { v7 } from "uuid";
import {
  client,
  initial,
  hint,
  edits,
  defaults,
  options,
  planHint,
} from "../../../packages/ai/chat";
import "./assistant.css";

export function Assistant({
  trip,
  online,
  token,
  write,
}: {
  trip: string;
  online: boolean;
  token: string;
  write: boolean;
}) {
  const [state, set] = useState(initial),
    [text, type] = useState("");
  const [draft, patch] = useState(defaults);
  function togglePlace(id: string) {
    patch({
      ...draft,
      places: draft.places.includes(id)
        ? draft.places.filter((x) => x !== id)
        : [...draft.places, id],
    });
  }
  async function generate() {
    if (await chat.current?.generate(draft)) patch(defaults);
  }
  const chat = useRef<ReturnType<typeof client> | null>(null);
  useEffect(() => {
    if (!online) return;
    const session = client(
      trip,
      (path, options) =>
        fetch("/api/" + path, {
          ...options,
          headers: { ...options.headers, Authorization: "Bearer " + token },
        }),
      v7,
      set,
      () => {},
    );
    chat.current = session;
    void session.open();
    return () => session.close();
  }, [online, trip, token]);
  if (!online)
    return (
      <p>
        Reconnect to use the assistant. Messages and approvals are never queued.
      </p>
    );
  const { busy, proposal, ready } = state;
  return (
    <section className="assistant" aria-label="Trip assistant">
      <header>
        <h2>Trip assistant</h2>
        <button disabled={busy} onClick={() => chat.current?.open(state.id)}>
          Refresh chat
        </button>
      </header>
      <p>
        {hint} {write ? edits : "Read-only access."}
      </p>
      <p role="status">{state.notice || (busy ? "Working…" : "")}</p>
      {ready && (
        <>
          <div className="chat-actions">
            {!!state.threads.length && (
              <label>
                Private conversation{" "}
                <select
                  value={state.id}
                  disabled={busy}
                  onChange={(e) => chat.current?.open(e.target.value)}
                >
                  {state.threads.map((t, i) => (
                    <option key={t.id} value={t.id}>
                      {state.threads.length - i} ·{" "}
                      {new Date(t.updatedAt).toLocaleString()}
                    </option>
                  ))}
                </select>
              </label>
            )}
            <button disabled={busy} onClick={() => chat.current?.newChat()}>
              New chat
            </button>
            {state.id && (
              <button
                disabled={busy}
                onClick={() => {
                  if (
                    confirm(
                      "Delete this private chat and its proposals? Approved itinerary changes will remain.",
                    )
                  )
                    chat.current?.clear();
                }}
              >
                Delete chat
              </button>
            )}
          </div>
          {state.cursor && (
            <button disabled={busy} onClick={() => chat.current?.older()}>
              Earlier messages
            </button>
          )}
          <div className="transcript" role="log" aria-label="Messages">
            {state.messages.map((m) => (
              <article key={m.id}>
                <strong>{m.role === "user" ? "You" : "Voyage"}</strong>
                {m.content.map((part, i) =>
                  part.type === "text" ? (
                    <p key={i}>{part.text}</p>
                  ) : (
                    <details key={i}>
                      <summary>
                        Source [{i}] · {part.label}
                      </summary>
                      Itinerary item · {part.id}
                    </details>
                  ),
                )}
                {m.proposalId && (
                  <button
                    disabled={busy}
                    onClick={() => chat.current?.review(m.proposalId!)}
                  >
                    Review proposal
                  </button>
                )}
              </article>
            ))}
          </div>
          {state.partial && <p aria-hidden="true">{state.partial}</p>}
          {proposal && (
            <section className="proposal" aria-label="Itinerary changes">
              <h3>
                Itinerary changes · {proposal.status.replaceAll("_", " ")}
              </h3>
              <p>Expires {new Date(proposal.expiresAt).toLocaleString()}</p>
              <ul>
                {proposal.operations.map((o) => (
                  <li key={o.opId}>
                    <label>
                      {proposal.status === "pending" && write && (
                        <input
                          type="checkbox"
                          checked={state.selected.includes(o.opId)}
                          disabled={busy}
                          onChange={() => chat.current?.toggle(o.opId)}
                        />
                      )}
                      <span>
                        {o.command === "item.delete" && (
                          <strong>Deletion · </strong>
                        )}
                        {o.rationale}{" "}
                        {o.command === "item.create" &&
                          [o.args.title, o.args.dayDate, o.args.startTime].join(
                            " ",
                          )}
                      </span>
                    </label>
                  </li>
                ))}
              </ul>
              {proposal.status === "pending" && (
                <>
                  <p>
                    Only selected changes will apply. This decision closes the
                    proposal.
                  </p>
                  <div className="chat-actions">
                    {write && (
                      <button
                        className="primary"
                        disabled={!state.selected.length || busy}
                        onClick={() => chat.current?.decide(false)}
                      >
                        Approve selected
                      </button>
                    )}
                    <button
                      disabled={busy}
                      onClick={() => chat.current?.decide(true)}
                    >
                      Reject proposal
                    </button>
                  </div>
                </>
              )}
            </section>
          )}
          {write &&
            !state.paused &&
            (state.places ? (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  void generate();
                }}
              >
                <h3>Plan with AI</h3>
                <p>{planHint}</p>
                <label>
                  Itinerary prompt
                  <textarea
                    maxLength={2000}
                    required
                    disabled={busy}
                    value={draft.prompt}
                    onChange={(e) =>
                      patch({ ...draft, prompt: e.target.value })
                    }
                  />
                </label>
                <label>
                  Dates · YYYY-MM-DD, comma separated or blank for all
                  <textarea
                    rows={1}
                    disabled={busy}
                    value={draft.dates}
                    onChange={(e) => patch({ ...draft, dates: e.target.value })}
                  />
                </label>
                <div className="chat-actions">
                  {(["pace", "budgetLevel", "mode"] as const).map((key) => (
                    <label key={key}>
                      {
                        {
                          pace: "Pace",
                          budgetLevel: "Budget level",
                          mode: "Mode",
                        }[key]
                      }
                      <select
                        disabled={busy}
                        value={draft[key]}
                        onChange={(e) =>
                          patch({ ...draft, [key]: e.target.value })
                        }
                      >
                        {options[key].map((x) => (
                          <option value={x} key={x}>
                            {x === "fill_empty"
                              ? "Fill empty days"
                              : x[0].toUpperCase() + x.slice(1)}
                          </option>
                        ))}
                      </select>
                    </label>
                  ))}
                </div>
                {state.places.length > 0 && (
                  <>
                    <strong>Must include · up to six saved places</strong>
                    <ul>
                      {state.places.map((p) => (
                        <li key={p.id}>
                          <label>
                            <input
                              type="checkbox"
                              disabled={
                                busy ||
                                (!draft.places.includes(p.id) &&
                                  draft.places.length >= 6)
                              }
                              checked={draft.places.includes(p.id)}
                              onChange={() => togglePlace(p.id)}
                            />
                            {p.name}
                          </label>
                        </li>
                      ))}
                    </ul>
                  </>
                )}
                <p>
                  Leave out personal and payment details. Review before adding
                  any stops.
                </p>
                <div className="chat-actions">
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => {
                      patch(defaults);
                      void chat.current?.open(state.id);
                    }}
                  >
                    Cancel draft
                  </button>
                  <button
                    className="primary"
                    disabled={busy || !draft.prompt.trim()}
                  >
                    Generate draft
                  </button>
                </div>
              </form>
            ) : (
              <button disabled={busy} onClick={() => void chat.current?.plan()}>
                Plan with AI
              </button>
            ))}
          {state.paused ? (
            <p role="status">{state.paused}</p>
          ) : (
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                if (text.trim() && (await chat.current?.send(text.trim())))
                  type("");
              }}
            >
              <label>
                Message assistant
                <textarea
                  rows={3}
                  maxLength={4000}
                  disabled={busy}
                  value={text}
                  onChange={(e) => type(e.target.value)}
                />
              </label>
              <p>
                Private for up to 90 days. Leave out personal and payment
                details.
              </p>
              <button className="primary" disabled={busy || !text.trim()}>
                Send message
              </button>
            </form>
          )}
        </>
      )}
    </section>
  );
}
