import { useEffect, useRef, useState, type FormEvent } from "react";
import { v7 } from "uuid";
import type { Trip } from "./workspace";

const zones = Array.from(
  new Set([
    "UTC",
    ...Intl.supportedValuesOf("timeZone"),
    Intl.DateTimeFormat().resolvedOptions().timeZone,
  ]),
);
const currencies = Intl.supportedValuesOf("currency");
export function Editor({
  trip,
  save,
  close,
}: {
  trip?: Trip;
  save: (body: object) => Promise<void>;
  close: () => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [step, setStep] = useState(trip ? 2 : 1);
  const [id] = useState(() => v7());
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [dirty, setDirty] = useState(false);
  const [discard, setDiscard] = useState(false);
  const [start, setStart] = useState(trip?.startDate ?? "");
  const [end, setEnd] = useState(trip?.endDate ?? "");
  useEffect(() => {
    const el = dialog.current!;
    el.showModal();
    return () => el.close();
  }, []);
  useEffect(() => {
    dialog.current?.querySelector<HTMLElement>("[data-first]")?.focus();
  }, [step, discard]);
  function cancel() {
    if (!busy) {
      if (dirty) setDiscard(true);
      else close();
    }
  }
  const span = (Date.parse(end) - Date.parse(start)) / 86400000;
  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError("");
    if (span < 0 || span > 180) {
      setError("Choose an end date within 180 days of the start.");
      return;
    }
    if (step === 1) {
      setStep(2);
      return;
    }
    const fields = Object.fromEntries(new FormData(e.currentTarget));
    const body = { ...fields, ...(!trip && { id }) };
    setBusy(true);
    try {
      await save(body);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }
  return (
    <dialog
      ref={dialog}
      aria-labelledby="edit-heading"
      onCancel={(e) => {
        e.preventDefault();
        cancel();
      }}
    >
      <div className="tools">
        <small>{trip ? "TRIP SETTINGS" : `STEP ${step} OF 2`}</small>
        <button
          type="button"
          onClick={cancel}
          aria-label="Close"
          disabled={busy}
        >
          ✕
        </button>
      </div>
      <h2 id="edit-heading">
        {discard
          ? "Discard changes?"
          : trip
            ? "Edit trip"
            : step === 1
              ? "Where and when?"
              : "Trip details"}
      </h2>
      {discard && (
        <div className="tools">
          <button data-first onClick={() => setDiscard(false)}>
            Keep editing
          </button>
          <button className="danger" onClick={close}>
            Discard
          </button>
        </div>
      )}
      <form hidden={discard} onSubmit={submit} onChange={() => setDirty(true)}>
        {error && <p role="alert">{error}</p>}
        <div hidden={!trip && step !== 1} className="fields">
          <label>
            Destination
            <input
              {...((step === 1 || trip) && !discard
                ? { "data-first": true }
                : {})}
              name="destinationName"
              defaultValue={trip?.destinationName}
              required
              pattern=".*\S.*"
              maxLength={200}
              placeholder="Kyoto, Japan"
            />
          </label>
          <div className="dates">
            <label>
              Start date
              <input
                type="date"
                required
                name="startDate"
                value={start}
                onChange={(e) => setStart(e.target.value)}
              />
            </label>
            <label>
              End date
              <input
                type="date"
                required
                name="endDate"
                min={start}
                value={end}
                onChange={(e) => setEnd(e.target.value)}
              />
            </label>
          </div>
          {trip && (start > trip.startDate || end < trip.endDate) && (
            <p className="hint">
              Plans outside these dates will move to Ideas. You can undo this
              after saving.
            </p>
          )}
        </div>
        <fieldset className="fields" hidden={step === 1} disabled={step === 1}>
          <label>
            Trip title
            <input
              name="title"
              data-first={!trip && step === 2 && !discard ? true : undefined}
              required
              pattern=".*\S.*"
              maxLength={120}
              defaultValue={trip?.title}
              placeholder="Spring in Kyoto"
            />
          </label>
          <label>
            Time zone
            <select
              name="timezone"
              defaultValue={
                trip?.timezone ||
                Intl.DateTimeFormat().resolvedOptions().timeZone
              }
            >
              {Array.from(
                new Set([...zones, ...(trip ? [trip.timezone] : [])]),
              ).map((z) => (
                <option key={z}>{z}</option>
              ))}
            </select>
          </label>
          <label>
            Base currency
            <select
              name="baseCurrency"
              defaultValue={trip?.baseCurrency || "USD"}
            >
              {currencies.map((c) => (
                <option key={c}>{c}</option>
              ))}
            </select>
          </label>
          <label>
            Description (optional)
            <textarea
              rows={2}
              name="description"
              maxLength={2000}
              defaultValue={trip?.description || ""}
            />
          </label>
        </fieldset>
        <div className="tools">
          <button
            type="button"
            disabled={busy}
            onClick={() => {
              if (step === 2 && !trip) {
                setError("");
                setStep(1);
              } else cancel();
            }}
          >
            {step === 2 && !trip ? "Back" : "Cancel"}
          </button>
          <button disabled={busy} className="solid">
            {busy
              ? "Saving…"
              : trip
                ? "Save changes"
                : step === 1
                  ? "Continue"
                  : "Create trip"}
          </button>
        </div>
      </form>
    </dialog>
  );
}
