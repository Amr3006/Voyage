import { useEffect, useRef, useState } from "react";
import { v7 } from "uuid";
import { type Item, type Place, type Point, label } from "./plan-data";
export type Draft =
  | { kind: "place"; point?: Point }
  | { kind: "stop"; item?: Item; place?: Place };
export function PlanEditor({
  draft,
  day,
  places,
  currency,
  save,
  close,
  disabled,
}: {
  draft: Draft;
  day: string;
  places: Place[];
  currency: string;
  save: (body: object) => Promise<void>;
  close: () => void;
  disabled: boolean;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [key] = useState(() => v7());
  const stop = draft.kind === "stop";
  const item = stop ? draft.item : undefined;
  const [linked, link] = useState(
    stop ? (draft.place?.id ?? item?.savedPlaceId ?? "") : "",
  );
  const place = places.find((p) => p.id === linked);
  const point = stop ? item : draft.point;
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  useEffect(() => {
    const el = dialog.current!;
    el.showModal();
    return () => el.close();
  }, []);
  return (
    <dialog
      ref={dialog}
      aria-labelledby="stop-title"
      className="plan-editor"
      onCancel={(e) => {
        e.preventDefault();
        if (!saving) close();
      }}
    >
      <small>{stop ? label(day) : "SHORTLIST"}</small>
      <h2 id="stop-title">
        {stop ? (item ? "Edit stop" : "Add a stop") : "Save a place"}
      </h2>
      <form
        onSubmit={async (e) => {
          e.preventDefault();
          const data = new FormData(e.currentTarget);
          const str = (name: string) => String(data.get(name) ?? "").trim();
          const num = (name: string) =>
            str(name) === "" ? null : Number(str(name));
          const lat = num("lat"),
            lng = num("lng");
          if ((lat === null) !== (lng === null))
            return setError("Enter latitude and longitude together.");
          if (
            str("startTime") &&
            str("endTime") &&
            str("startTime") > str("endTime")
          )
            return setError("End time must be at or after start time.");
          const coords = { lat, lng };
          const amountMinor = num("amount");
          const body = stop
            ? {
                ...(item ? {} : { id: key, dayDate: day || null }),
                title: str("title"),
                notes: str("notes") || null,
                itemType: str("itemType"),
                startTime: str("startTime") || null,
                endTime: str("endTime") || null,
                durationMinutes: num("durationMinutes"),
                costEstimate:
                  amountMinor === null
                    ? null
                    : { amountMinor, currency: str("currency") },
                savedPlaceId: linked || null,
                ...(place
                  ? { lat: place.lat, lng: place.lng, locationName: place.name }
                  : { ...coords, locationName: str("locationName") || null }),
              }
            : { id: key, name: str("title"), ...coords };
          setSaving(true);
          setError("");
          try {
            await save(
              item
                ? body
                : Object.fromEntries(
                    Object.entries(body).filter(([, value]) => value !== null),
                  ),
            );
            close();
          } catch (err) {
            setError((err as Error).message);
            setSaving(false);
          }
        }}
      >
        <label>
          {stop ? "Stop title" : "Place name"}
          <input
            name="title"
            required
            maxLength={160}
            defaultValue={item?.title ?? (stop ? draft.place?.name : "")}
          />
        </label>
        {stop && (
          <>
            <label>
              Type
              <select name="itemType" defaultValue={item?.itemType}>
                {[
                  "activity",
                  "meal",
                  "transport",
                  "lodging",
                  "note",
                  "other",
                ].map((t) => (
                  <option key={t}>{t}</option>
                ))}
              </select>
            </label>
            <div className="plan-pair">
              <label>
                Start time
                <input
                  type="time"
                  name="startTime"
                  defaultValue={item?.startTime ?? ""}
                />
              </label>
              <label>
                End time
                <input
                  type="time"
                  name="endTime"
                  defaultValue={item?.endTime ?? ""}
                />
              </label>
            </div>
            <label>
              Duration in minutes
              <input
                name="durationMinutes"
                type="number"
                min="1"
                max="1440"
                defaultValue={item?.durationMinutes ?? ""}
                placeholder="Calculated from both times"
              />
            </label>
            <label>
              Saved place
              <select value={linked} onChange={(e) => link(e.target.value)}>
                <option value="">Enter location manually</option>
                {places.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name}
                  </option>
                ))}
              </select>
            </label>
            {!place && (
              <label>
                Location name
                <input
                  name="locationName"
                  maxLength={300}
                  defaultValue={item?.locationName ?? ""}
                />
              </label>
            )}
          </>
        )}
        {!place && (
          <div className="plan-pair">
            <label>
              Latitude
              <input
                name="lat"
                required={!stop}
                type="number"
                step="any"
                min="-90"
                max="90"
                defaultValue={point?.lat ?? ""}
              />
            </label>
            <label>
              Longitude
              <input
                name="lng"
                required={!stop}
                type="number"
                step="any"
                min="-180"
                max="180"
                defaultValue={point?.lng ?? ""}
              />
            </label>
          </div>
        )}
        {stop && (
          <>
            <label>
              Notes
              <textarea
                name="notes"
                maxLength={5000}
                defaultValue={item?.notes ?? ""}
              />
            </label>
            <div className="plan-pair">
              <label>
                Estimate (minor units)
                <input
                  type="number"
                  name="amount"
                  min="0"
                  max={Number.MAX_SAFE_INTEGER}
                  defaultValue={item?.costEstimate?.amountMinor ?? ""}
                />
              </label>
              <label>
                Currency
                <select
                  name="currency"
                  defaultValue={item?.costEstimate?.currency ?? currency}
                >
                  {Intl.supportedValuesOf("currency").map((c) => (
                    <option key={c}>{c}</option>
                  ))}
                </select>
              </label>
            </div>
          </>
        )}
        {error && <p role="alert">{error}</p>}
        <div className="tools">
          <button type="button" disabled={saving} onClick={close}>
            Cancel
          </button>
          <button className="solid" disabled={disabled || saving}>
            {saving ? "Saving…" : stop ? "Save stop" : "Save place"}
          </button>
        </div>
      </form>
    </dialog>
  );
}
