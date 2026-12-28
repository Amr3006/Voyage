import { useState, useRef, useMemo } from "react";
import { v7 } from "uuid";
import { paymentActions } from "@voyage/permissions";
import {
  decimal,
  parseAmount,
  suggestions,
  type Balance,
  type Settlement,
  type Transfer,
  type Decision,
} from "@voyage/money";
import type { Trip } from "./workspace";

export function Payments({
  trip,
  me,
  people,
  rows,
  payments,
  online,
  send,
  refresh,
}: {
  trip: Trip;
  me?: string;
  people: { id: string; displayName: string }[];
  rows: Balance[];
  payments: Settlement[];
  online: boolean;
  send: (body?: object, row?: Settlement, decision?: Decision) => Promise<void>;
  refresh: () => void;
}) {
  const currency = trip.baseCurrency,
    others = people.filter((p) => p.id !== me);
  const name = (id: string) =>
    people.find((p) => p.id === id)?.displayName ??
    "Former member · " + id.slice(-8).toUpperCase();
  const amount = (n: number) => decimal(n, currency) + " " + currency;
  const summary = (p: Transfer) =>
    name(p.fromMemberId) +
    " → " +
    name(p.toMemberId) +
    " · " +
    amount(p.amount.amountMinor);
  const write = !!me && !trip.archivedAt && trip.myRole !== "viewer";
  const plan = useMemo(() => suggestions(rows), [rows]);
  const max = Math.max(1, ...rows.map((b) => Math.abs(b.net.amountMinor)));
  const dialog = useRef<HTMLDialogElement>(null);
  const [form, set] = useState({
    id: "",
    received: false,
    other: "",
    value: "",
    method: "",
    note: "",
    date: "",
    currency: "",
  });
  const [busy, lock] = useState(false),
    [error, fail] = useState("");
  function open(t?: Transfer) {
    const received = t?.toMemberId === me;
    set({
      id: v7(),
      received,
      other: t ? (received ? t.fromMemberId : t.toMemberId) : others[0].id,
      value: t ? decimal(t.amount.amountMinor, currency) : "",
      date: new Intl.DateTimeFormat("sv-SE", {
        timeZone: trip.timezone,
      }).format(new Date()),
      method: "",
      note: "",
      currency,
    });
    fail("");
    dialog.current?.showModal();
  }
  async function save(row?: Settlement, decision?: Decision) {
    if (
      busy ||
      !me ||
      !online ||
      trip.archivedAt ||
      (row
        ? !decision || !paymentActions(trip.myRole, me, row).includes(decision)
        : !write)
    )
      return;
    if (
      row &&
      !window.confirm(
        (decision === "confirm"
          ? "Confirm receipt"
          : decision === "reject"
            ? "Reject payment"
            : "Cancel payment") +
          "?\n" +
          summary(row),
      )
    )
      return;
    lock(true);
    fail("");
    try {
      if (row) await send(undefined, row, decision);
      else {
        const amountMinor = parseAmount(form.value, form.currency);
        if (!amountMinor) throw Error("Enter a positive payment amount.");
        if (
          form.currency !== currency ||
          !others.some((p) => p.id === form.other)
        )
          throw Error("Trip details changed. Reopen the payment.");
        if (
          form.received &&
          !window.confirm(
            "Confirm receipt from " +
              name(form.other) +
              " to " +
              name(me) +
              " · " +
              amount(amountMinor) +
              "?",
          )
        )
          return;
        await send({
          id: form.id,
          expectedCurrency: currency,
          amountMinor,
          fromMemberId: form.received ? form.other : me,
          toMemberId: form.received ? me : form.other,
          settledOn: form.date,
          method: form.method,
          note: form.note,
        });
        dialog.current?.close();
      }
      refresh();
    } catch (e) {
      fail(e instanceof Error ? e.message : "Could not record payment.");
      refresh();
    } finally {
      lock(false);
    }
  }
  const pending = payments.filter((p) => p.status === "pending");
  return (
    <div className="ledger-grid">
      <aside>
        <h3>Balances · {currency}</h3>
        <p>
          A positive net means you’re owed money. A negative net means you owe
          money.
        </p>
        {rows.map((b) => {
          const n = b.net.amountMinor;
          return (
            <article key={b.memberId}>
              <header>
                <strong>{name(b.memberId)}</strong>
                <b>
                  Net {n > 0 ? "+" : ""}
                  {decimal(n, currency)}
                </b>
              </header>
              <div className="balance-line" aria-hidden="true">
                <i
                  style={{
                    width: (Math.abs(n) / max) * 50 + "%",
                    [n < 0 ? "right" : "left"]: "50%",
                    background: n < 0 ? "var(--clayText)" : "var(--primary)",
                  }}
                />
              </div>
              <p>
                Paid {decimal(b.paid.amountMinor, currency)} · Owed{" "}
                {decimal(b.owed.amountMinor, currency)} · Settled{" "}
                {decimal(b.settled.amountMinor, currency)}
              </p>
            </article>
          );
        })}
        <details>
          <summary>Compare balances</summary>
          <div
            className="balance-table"
            role="region"
            tabIndex={0}
            aria-label="Balance comparison"
          >
            <table>
              <caption>Amounts in {currency}</caption>
              <thead>
                <tr>
                  {["Member", "Paid", "Owed", "Settled", "Net"].map((label) => (
                    <th scope="col" key={label}>
                      {label}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {rows.map((b) => (
                  <tr key={b.memberId}>
                    <th scope="row">{name(b.memberId)}</th>
                    {(["paid", "owed", "settled", "net"] as const).map((k) => (
                      <td key={k}>{decimal(b[k].amountMinor, currency)}</td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </details>
      </aside>
      <section className="paybook" aria-label="Payments">
        <header>
          <h3>Settle up</h3>
          {write && others.length > 0 && (
            <button disabled={!online || busy} onClick={() => open()}>
              Record payment
            </button>
          )}
        </header>
        {error && !dialog.current?.open && <p role="alert">{error}</p>}
        {pending.length > 0 && (
          <>
            <h4>Awaiting confirmation</h4>
            <p>
              Pending payments are excluded from balances. Check them before
              recording another.
            </p>
          </>
        )}
        {pending.map((p) => (
          <article key={p.id}>
            <strong>{summary(p)}</strong>
            <p>
              {p.settledOn} · Pending {p.method} {p.note}
            </p>
            {!trip.archivedAt && (
              <footer>
                {paymentActions(trip.myRole, me, p).map((d) => (
                  <button
                    key={d}
                    disabled={!online || busy}
                    onClick={() => save(p, d)}
                  >
                    {d === "confirm"
                      ? "Confirm receipt"
                      : d === "reject"
                        ? "Reject payment"
                        : "Cancel payment"}
                  </button>
                ))}
              </footer>
            )}
          </article>
        ))}
        <h4 aria-live="polite">
          {plan.transfers.length
            ? "Suggested payments"
            : pending.length
              ? "No outstanding balance"
              : "All settled"}
        </h4>
        {plan.algorithm === "greedy" && (
          <p>Large group · This plan may use extra payments.</p>
        )}
        {plan.transfers.map((p, i) => (
          <article key={i}>
            <strong>{summary(p)}</strong>
            {write &&
              me &&
              [p.fromMemberId, p.toMemberId].includes(me) &&
              people.some((m) => m.id === p.fromMemberId) &&
              people.some((m) => m.id === p.toMemberId) &&
              !pending.some(
                (r) =>
                  r.fromMemberId === p.fromMemberId &&
                  r.toMemberId === p.toMemberId,
              ) && (
                <footer>
                  <button disabled={!online || busy} onClick={() => open(p)}>
                    Use suggestion
                  </button>
                </footer>
              )}
          </article>
        ))}
        <details>
          <summary>
            Payment history ({payments.length - pending.length})
          </summary>
          {payments
            .filter((p) => p.status !== "pending")
            .map((p) => (
              <article key={p.id}>
                <strong>{summary(p)}</strong>
                <p>
                  {p.status} · {p.settledOn} {p.method} {p.note}
                </p>
              </article>
            ))}
        </details>
      </section>
      {write && (
        <dialog
          ref={dialog}
          aria-label="Record payment"
          onCancel={(e) => {
            if (busy) e.preventDefault();
          }}
        >
          <form
            onSubmit={(e) => {
              e.preventDefault();
              void save();
            }}
          >
            <h3>Record payment</h3>
            <p>
              Only record money already exchanged. Voyage does not move funds.
            </p>
            <label>
              Direction
              <select
                value={form.received ? "received" : "paid"}
                onChange={(e) =>
                  set({ ...form, received: e.target.value === "received" })
                }
              >
                <option value="paid">I paid</option>
                <option value="received">I received</option>
              </select>
            </label>
            <label>
              Other member
              <select
                value={form.other}
                onChange={(e) => set({ ...form, other: e.target.value })}
              >
                {others.map((o) => (
                  <option key={o.id} value={o.id}>
                    {o.displayName}
                  </option>
                ))}
              </select>
            </label>
            <label>
              Payment amount · {form.currency}
              <input
                required
                inputMode="decimal"
                value={form.value}
                onChange={(e) => set({ ...form, value: e.target.value })}
              />
            </label>
            <label>
              Payment date
              <input
                required
                type="date"
                value={form.date}
                onChange={(e) => set({ ...form, date: e.target.value })}
              />
            </label>
            <details>
              <summary>Method and note (optional)</summary>
              <label>
                Method (optional)
                <input
                  maxLength={100}
                  value={form.method}
                  onChange={(e) => set({ ...form, method: e.target.value })}
                />
              </label>
              <label>
                Payment note (optional)
                <input
                  maxLength={5000}
                  value={form.note}
                  onChange={(e) => set({ ...form, note: e.target.value })}
                />
              </label>
            </details>
            <p>
              {form.received
                ? "Receipt will immediately update balances."
                : "Balances update once the recipient confirms."}
            </p>
            {error && <p role="alert">{error}</p>}
            <footer>
              <button disabled={busy || !online}>Save payment</button>
              <button
                type="button"
                disabled={busy}
                onClick={() => dialog.current?.close()}
              >
                Close
              </button>
            </footer>
          </form>
        </dialog>
      )}
    </div>
  );
}
