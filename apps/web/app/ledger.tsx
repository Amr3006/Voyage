import { Payments } from "./payments";
import type { Settlement } from "@voyage/money";
import { useEffect, useRef, useState } from "react";
import { v7 } from "uuid";
import {
  decimal,
  expenseForm,
  quotePath,
  type Quote,
  expensePatch,
  preview,
  categories,
  methods,
  type Balance,
  type Expense,
  type ExpenseForm,
  type Method,
} from "@voyage/money";
import type { Trip, api as request } from "./workspace";

export function Ledger({
  trip,
  people,
  me,
  token,
  online,
  api,
}: {
  trip: Trip;
  me?: string;
  people: { id: string; displayName: string }[];
  token: string;
  online: boolean;
  api: typeof request;
}) {
  const currency = trip.baseCurrency,
    root = "/" + trip.id,
    collection = root + "/expenses",
    write = trip.myRole !== "viewer" && !trip.archivedAt;
  const [data, setData] = useState<{
      items: Expense[];
      balances: Balance[];
      payments: Settlement[];
    }>(),
    [revision, refresh] = useState(0),
    [error, fail] = useState(""),
    [busy, setBusy] = useState(false);
  const [editor, setEditor] = useState<{
    form: ExpenseForm;
    old?: Expense;
    id: string;
  }>();
  const name = (id: string) =>
    people.find((p) => p.id === id)?.displayName ??
    "Former member · " + id.slice(-8).toUpperCase();
  const money = (n: number) => decimal(n, currency) + " " + currency;
  useEffect(() => {
    if (!online) return;
    const controller = new AbortController();
    const get = <T,>(path: string) =>
      api<T>(
        token,
        path,
        "GET",
        undefined,
        undefined,
        false,
        controller.signal,
      );
    async function load() {
      const items: Expense[] = [];
      let cursor: string | null = null;
      do {
        const page: { data: Expense[]; page: { nextCursor: string | null } } =
          await get(
            collection +
              "?limit=100&includeDeleted=" +
              write +
              (cursor ? "&cursor=" + encodeURIComponent(cursor) : ""),
          );
        items.push(...page.data);
        cursor = page.page.nextCursor;
      } while (cursor);
      const payments: Settlement[] = [];
      do {
        const page: {
          data: Settlement[];
          page: { nextCursor: string | null };
        } = await get(
          root +
            "/settlements?limit=100" +
            (cursor ? "&cursor=" + encodeURIComponent(cursor) : ""),
        );
        payments.push(...page.data);
        cursor = page.page.nextCursor;
      } while (cursor);
      const { balances } = await get<{ balances: Balance[] }>(
        root + "/balances",
      );
      if (!controller.signal.aborted) setData({ items, balances, payments });
    }
    load().catch((e) => {
      if (!controller.signal.aborted) {
        setData(undefined);
        fail(e.message);
      }
    });
    return () => controller.abort();
  }, [api, token, collection, root, write, online, revision, people]);
  function open(old?: Expense) {
    fail("");
    setEditor({
      old,
      id: old?.id ?? v7(),
      form: expenseForm(
        people.map((p) => p.id),
        currency,
        trip.startDate,
        old,
      ),
    });
  }
  const reveal = useRef<string | undefined>(undefined);
  const [historyLimit, setHistoryLimit] = useState(25);
  const history = data?.items.filter((e) => !e.deletedAt || write) ?? [];
  const [suggestion, setSuggestion] = useState<{
    path: string;
    message: string;
  }>();
  const quote = editor ? quotePath(editor.form) : "";
  const hint = quote && quote === suggestion?.path ? suggestion.message : "";
  async function lookup() {
    setSuggestion({ path: quote, message: "Checking local rates…" });
    try {
      const value = await api<Quote>(token, "/" + quote);
      setSuggestion({
        path: quote,
        message:
          "Suggested rate " +
          value.rate +
          " · " +
          value.source +
          " · " +
          value.date +
          ". Enter the rate to confirm.",
      });
    } catch {
      setSuggestion({
        path: quote,
        message: "No suggestion available. Enter a manual rate.",
      });
    }
  }
  const form = editor?.form,
    result =
      form &&
      preview(
        form,
        currency,
        people.map((p) => p.id),
      );
  function update(change: Partial<ExpenseForm>) {
    if (editor) setEditor({ ...editor, form: { ...editor.form, ...change } });
  }
  async function save(row?: Expense) {
    if (busy) return;
    setBusy(true);
    fail("");
    try {
      if (row) {
        if (
          !row.deletedAt &&
          !window.confirm(
            "Delete " + row.title + "? You can restore it for 30 days.",
          )
        )
          return;
        await api(
          token,
          collection + "/" + row.id + (row.deletedAt ? "/restore" : ""),
          row.deletedAt ? "POST" : "DELETE",
          undefined,
          row.version,
        );
      } else if (editor && result?.draft) {
        const { old, id } = editor;
        if (old)
          await api(
            token,
            collection + "/" + id,
            "PATCH",
            expensePatch(old, result.draft),
            old.version,
          );
        else await api(token, collection, "POST", { ...result.draft, id });
        setEditor(undefined);
      }
      refresh((n) => n + 1);
    } catch (e) {
      fail(
        e instanceof Error
          ? e.message + " Review the latest list before retrying."
          : "Save failed.",
      );
      refresh((n) => n + 1);
    } finally {
      setBusy(false);
    }
  }
  return (
    <section className="ledger">
      <header>
        <h2>Expenses</h2>
        {write && !form && (
          <button disabled={!online || busy || !data} onClick={() => open()}>
            Add expense
          </button>
        )}
      </header>
      {!online && (
        <p role="status">Offline · Reconnect to refresh or edit expenses.</p>
      )}
      {error && (
        <p role="alert">
          {error}{" "}
          <button
            onClick={() => {
              fail("");
              refresh((n) => n + 1);
            }}
          >
            Refresh
          </button>
        </p>
      )}
      {write && form && (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            void save();
          }}
        >
          <h3>{editor.old ? "Edit expense" : "New expense"}</h3>
          <div className="ledger-fields">
            <label>
              Expense title
              <input
                autoFocus
                required
                maxLength={160}
                value={form.title}
                onChange={(e) => update({ title: e.target.value })}
              />
            </label>
            <label>
              Expense currency
              <input
                maxLength={3}
                required
                value={form.unit}
                onChange={(e) =>
                  update({ unit: e.target.value.toUpperCase(), rate: "" })
                }
              />
            </label>
            {form.unit !== currency && (
              <label>
                Confirm manual rate · {currency} per {form.unit}
                <input
                  required
                  inputMode="decimal"
                  value={form.rate}
                  onChange={(e) => update({ rate: e.target.value })}
                />
              </label>
            )}
            {quote && (
              <div>
                <button type="button" disabled={!online} onClick={lookup}>
                  Check local rate
                </button>
                <p role="status">{hint}</p>
              </div>
            )}
            {form.unit !== currency && result?.parts && (
              <p role="status">
                Converted total ·{" "}
                {money(result.parts.reduce((n, p) => n + p.baseShareMinor, 0))}
              </p>
            )}
            <label>
              Amount · {form.unit}
              <input
                required
                inputMode="decimal"
                value={form.amount}
                onChange={(e) => update({ amount: e.target.value })}
              />
            </label>
            <label>
              Expense date
              <input
                type="date"
                required
                value={form.expenseDate}
                onChange={(e) => update({ expenseDate: e.target.value })}
              />
            </label>
            <label>
              Category
              <select
                value={form.category}
                onChange={(e) => update({ category: e.target.value })}
              >
                {categories.map((v) => (
                  <option key={v}>{v}</option>
                ))}
              </select>
            </label>
            <label>
              Paid by
              <select
                value={form.paidByMemberId}
                onChange={(e) => update({ paidByMemberId: e.target.value })}
              >
                {!people.some((p) => p.id === form.paidByMemberId) && (
                  <option disabled value={form.paidByMemberId}>
                    Former member · Select a payer
                  </option>
                )}
                {people.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.displayName}
                  </option>
                ))}
              </select>
            </label>
            <label>
              Split method
              <select
                value={form.splitMethod}
                onChange={(e) =>
                  update({
                    splitMethod: e.target.value as Method,
                    values: Object.fromEntries(
                      people
                        .filter((p) => form.values[p.id] !== undefined)
                        .map((p) => [
                          p.id,
                          e.target.value === "shares" ? "1" : "",
                        ]),
                    ),
                  })
                }
              >
                {methods.map((v) => (
                  <option key={v}>{v}</option>
                ))}
              </select>
            </label>
          </div>
          <fieldset>
            <legend>Split between</legend>
            {people.map(({ id, displayName }) => {
              const value = form.values[id],
                part = result?.parts?.find((p) => p.memberId === id);
              const set = (v?: string) =>
                update({ values: { ...form.values, [id]: v } });
              return (
                <div key={id}>
                  <label>
                    <input
                      type="checkbox"
                      checked={value !== undefined}
                      onChange={(e) => set(e.target.checked ? "1" : undefined)}
                    />
                    {displayName}
                  </label>
                  {form.splitMethod !== "equal" && value !== undefined && (
                    <label>
                      {form.splitMethod === "percent"
                        ? "%"
                        : form.splitMethod === "exact"
                          ? form.unit
                          : "Shares"}
                      <input
                        aria-label={displayName + " " + form.splitMethod}
                        inputMode="decimal"
                        value={value}
                        onChange={(e) => set(e.target.value)}
                      />
                    </label>
                  )}
                  {part && <strong>{money(part.baseShareMinor)}</strong>}
                </div>
              );
            })}
            {result?.activeValues && (
              <button
                type="button"
                onClick={() => update({ values: result.activeValues! })}
              >
                Remove former shares
              </button>
            )}
            <p role="status">{form.amount && result?.error}</p>
          </fieldset>
          <label>
            Expense notes
            <textarea
              maxLength={5000}
              value={form.notes}
              onChange={(e) => update({ notes: e.target.value })}
            />
          </label>
          <footer>
            <button
              disabled={!online || busy || !result?.draft || !form.title.trim()}
            >
              Save expense
            </button>
            <button
              type="button"
              disabled={busy}
              onClick={() => setEditor(undefined)}
            >
              Cancel
            </button>
          </footer>
        </form>
      )}
      {!data && !error && online && <p role="status">Loading expenses…</p>}
      {data && (
        <div className="ledger-book">
          {!form && (
            <Payments
              trip={trip}
              me={me}
              people={people}
              rows={data.balances}
              payments={data.payments}
              online={online}
              send={async (body, row, decision) => {
                await api(
                  token,
                  root +
                    "/settlements" +
                    (row ? "/" + row.id + "/" + decision : ""),
                  "POST",
                  body,
                  row?.version,
                );
              }}
              refresh={() => refresh((n) => n + 1)}
            />
          )}
          <h3>Expense history</h3>
          {history.length > 25 && (
            <p role="status">
              Showing {Math.min(historyLimit, history.length)} of{" "}
              {history.length} entries
            </p>
          )}
          <div>
            {!data.items.some((e) => !e.deletedAt) && <p>No expenses yet.</p>}
            {history.slice(0, historyLimit).map((e) => (
              <article
                key={e.id}
                ref={(node) => {
                  if (node && reveal.current === e.id) {
                    reveal.current = undefined;
                    node.focus();
                  }
                }}
                className="charge"
                tabIndex={-1}
              >
                <header>
                  <strong>{e.title}</strong>
                  <b>
                    {e.deletedAt
                      ? "Deleted"
                      : money(e.baseAmount.amountMinor) +
                        (e.amount.currency !== currency
                          ? " · " +
                            decimal(e.amount.amountMinor, e.amount.currency) +
                            " " +
                            e.amount.currency +
                            " × " +
                            e.fxRate
                          : "")}
                  </b>
                </header>
                <p>
                  {e.expenseDate} · {e.category} · Paid by{" "}
                  {name(e.paidByMemberId)}
                </p>
                {!e.deletedAt && (
                  <details>
                    <summary>Split · {e.splitMethod}</summary>
                    {e.splits.map((p) => (
                      <p key={p.memberId}>
                        {name(p.memberId)} · {money(p.baseShareMinor)}
                      </p>
                    ))}
                    <p>{e.notes}</p>
                  </details>
                )}
                {write && !form && (
                  <footer>
                    {!e.deletedAt && (
                      <button
                        disabled={!online || busy}
                        onClick={() => open(e)}
                      >
                        Edit expense
                      </button>
                    )}
                    <button disabled={!online || busy} onClick={() => save(e)}>
                      {e.deletedAt ? "Restore expense" : "Delete expense"}
                    </button>
                  </footer>
                )}
              </article>
            ))}
            {history.length > historyLimit && (
              <button
                onClick={() => {
                  reveal.current = history[historyLimit]?.id;
                  setHistoryLimit(historyLimit + 25);
                }}
              >
                Show more expenses
              </button>
            )}
          </div>
        </div>
      )}
    </section>
  );
}
