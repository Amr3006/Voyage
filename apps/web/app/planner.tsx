import { summary as routeSummary, type Mode } from "../../../packages/planning";
import { useEffect, useState, useMemo, type ReactNode } from "react";
import dynamic from "next/dynamic";
import {
  DndContext,
  useDraggable,
  useDroppable,
  closestCenter,
} from "@dnd-kit/core";
import type { Trip } from "./workspace";
import { PlanEditor, type Draft } from "./plan-editor";
import {
  type Item,
  type Place,
  type Point,
  collection,
  estimate,
  days,
  label,
  overlaps,
  request,
} from "./plan-data";
import type { Pin } from "./plan-map";
import "./planner.css";

const PlanMap = dynamic(() => import("./plan-map"), {
  ssr: false,
  loading: () => <p>Loading map…</p>,
});
function Target({ id, children }: { id: string; children: ReactNode }) {
  const { setNodeRef, isOver } = useDroppable({ id });
  return (
    <li ref={setNodeRef} className={isOver ? "drop-here" : ""}>
      {children}
    </li>
  );
}
function Stop({
  item,
  writable,
  children,
}: {
  item: Item;
  writable: boolean;
  children: ReactNode;
}) {
  const { setNodeRef, attributes, listeners, transform } = useDraggable({
    id: item.id,
    disabled: !writable,
  });
  return (
    <div
      ref={setNodeRef}
      className="stop"
      style={
        transform
          ? {
              zIndex: 4,
              transform:
                "translate(" + transform.x + "px," + transform.y + "px)",
            }
          : undefined
      }
    >
      {writable && (
        <button
          className="grip"
          {...attributes}
          {...listeners}
          aria-label={"Drag " + item.title}
        >
          ⠿
        </button>
      )}
      {children}
    </div>
  );
}
function coordinates(p: Point) {
  return p.lat.toFixed(4) + ", " + p.lng.toFixed(4);
}
function moveFocus(id: string) {
  const button = document.getElementById("plan-" + id);
  button?.focus({ preventScroll: true });
  button?.scrollIntoView({ block: "nearest" });
}
export function Planner({
  trip,
  online,
  token,
}: {
  trip: Trip;
  online: boolean;
  token: string;
}) {
  const path = "trips/" + trip.id + "/";
  const editable = trip.myRole !== "viewer" && !trip.archivedAt;
  const [items, setItems] = useState<Item[]>([]);
  const [places, setPlaces] = useState<Place[]>([]);
  const [choice, setChoice] = useState(trip.startDate);
  const [selection, select] = useState("");
  const [revision, reload] = useState(0);
  const [pending, setPending] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const [error, setError] = useState("");
  const [draft, setDraft] = useState<Draft>();
  const [undo, setUndo] = useState<Item>();
  const [showSaved, show] = useState(true);
  const [query, search] = useState("");
  const [results, setResults] = useState<Place[]>([]);
  const [searchState, setSearchState] = useState("");
  const [center, setCenter] = useState<Point>();
  const [notice, setNotice] = useState("");
  const writable = editable && online && !pending;
  const dates = [...days(trip.startDate, trip.endDate), ""];
  const day = dates.includes(choice) ? choice : trip.startDate;
  const active = items.filter((i) => !i.deletedAt);
  const trash = items.filter(
    (i) => i.deletedAt && Date.now() - Date.parse(i.deletedAt) < 30 * 86400000,
  );
  const stops = active.filter((i) => (i.dayDate ?? "") === day);
  const warnings = overlaps(active);
  useEffect(() => {
    if (!online) return;
    const controller = new AbortController();
    const signal = controller.signal;
    Promise.all([
      collection<Item>(
        token,
        path + "itinerary-items" + (editable ? "?includeDeleted=true" : ""),
        signal,
      ),
      collection<Place>(token, path + "places", signal),
    ])
      .then(([a, b]) => {
        if (signal.aborted) return;
        setItems(a);
        setPlaces(b);
        setLoaded(true);
      })
      .catch((e) => {
        if (!signal.aborted) setError(e.message);
      });
    return () => controller.abort();
  }, [trip, revision, online, editable, path, token]);
  useEffect(() => {
    if (!editable) {
      setDraft(undefined);
      setUndo(undefined);
    }
  }, [editable]);
  useEffect(() => {
    if (!online) return;
    const abort = new AbortController();
    if (trip.destinationLat != null && trip.destinationLng != null)
      setCenter({ lat: trip.destinationLat, lng: trip.destinationLng });
    else {
      const city = trip.destinationName.split(",")[0].trim().slice(0, 100);
      if (city.length >= 2)
        request<{ data: Place[] }>(
          token,
          "geo/places/search?limit=1&q=" + encodeURIComponent(city),
          "GET",
          undefined,
          undefined,
          abort.signal,
        )
          .then((r) => {
            if (!abort.signal.aborted) setCenter(r.data[0]);
          })
          .catch(() => {});
    }
    return () => abort.abort();
  }, [
    trip.destinationName,
    trip.destinationLat,
    trip.destinationLng,
    token,
    online,
  ]);
  useEffect(() => {
    const q = query.trim();
    setResults([]);
    if (q.length < 2 || !online) {
      setSearchState("");
      return;
    }
    setSearchState("Searching…");
    const controller = new AbortController();
    const timer = setTimeout(async () => {
      try {
        const params = new URLSearchParams({ q });
        if (center) {
          params.set("lat", String(center.lat));
          params.set("lng", String(center.lng));
        }
        const r = await request<{ data: Place[] }>(
          token,
          "geo/places/search?" + params,
          "GET",
          undefined,
          undefined,
          controller.signal,
        );
        if (controller.signal.aborted) return;
        setResults(r.data);
        setSearchState(
          r.data.length ? "" : "No matching town. Enter a place manually.",
        );
      } catch (e) {
        if (!controller.signal.aborted) setSearchState((e as Error).message);
      }
    }, 300);
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [query, token, online, center]);
  const [mode, setMode] = useState<Mode>("walking");
  const pins = useMemo(() => {
    const list: Pin[] = [];
    items
      .filter((i) => !i.deletedAt && (i.dayDate ?? "") === day)
      .forEach((item, i) => {
        if (item.lat != null && item.lng != null)
          list.push({
            id: item.id,
            name: item.title,
            number: i + 1,
            lat: item.lat,
            lng: item.lng,
          });
      });
    if (showSaved) for (const place of places) list.push(place);
    return list;
  }, [items, places, showSaved, day]);
  function go(value: string) {
    setChoice(value);
    select("");
    setNotice("");
  }
  async function write(
    route: string,
    method: string,
    body?: object,
    version?: number,
  ) {
    setError("");
    setPending(true);
    setNotice("");
    try {
      const result = await request<Item | Place | undefined>(
        token,
        path + route,
        method,
        body,
        version,
      );
      reload((n) => n + 1);
      return result;
    } finally {
      setPending(false);
    }
  }
  function run(task: () => Promise<void>) {
    void task().catch((e) => {
      setError(e.message);
      reload((n) => n + 1);
    });
  }
  function move(item: Item, target: string, index: number) {
    const others = active.filter(
      (i) => (i.dayDate ?? "") === target && i.id !== item.id,
    );
    const before = others[index]?.id;
    const after = others.at(-1)?.id;
    run(async () => {
      await write(
        "itinerary-items/" + item.id + "/move",
        "POST",
        {
          dayDate: target || null,
          ...(before
            ? { beforeItemId: before }
            : after
              ? { afterItemId: after }
              : {}),
        },
        item.version,
      );
      go(target);
      select(item.id);
      setNotice(item.title + " moved to " + label(target) + ".");
    });
  }
  function restore(item: Item) {
    run(async () => {
      const saved = (await write(
        "itinerary-items/" + item.id + "/restore",
        "POST",
      )) as Item;
      go(saved.dayDate ?? "");
      setUndo(undefined);
      setNotice("Stop restored.");
    });
  }
  async function save(body: object) {
    if (draft?.kind === "place") {
      const p = (await write("places", "POST", body)) as Place;
      show(true);
      select(p.id);
      setNotice("Place saved.");
    } else {
      const i = draft?.item;
      const saved = (await write(
        "itinerary-items" + (i ? "/" + i.id : ""),
        i ? "PATCH" : "POST",
        body,
        i?.version,
      )) as Item;
      select(saved.id);
      setNotice(i ? "Stop updated." : "Stop added.");
    }
  }
  function saveResult(p: Place) {
    run(async () => {
      const saved = (await write("places", "POST", {
        provider: p.provider,
        providerPlaceId: p.providerPlaceId,
        name: p.name,
        address: p.address,
        lat: p.lat,
        lng: p.lng,
      })) as Place;
      search("");
      show(true);
      select(saved.id);
      setNotice(saved.name + " saved.");
    });
  }
  if (!loaded && !error)
    return (
      <p role="status">
        {online
          ? "Loading your itinerary…"
          : "Reconnect to load the itinerary."}
      </p>
    );
  return (
    <div className="planner" aria-busy={pending}>
      {error && (
        <p role="alert">
          {error}{" "}
          <button
            onClick={() => {
              setError("");
              reload((n) => n + 1);
            }}
          >
            Reload planner
          </button>
        </p>
      )}
      {notice && <p role="status">{notice}</p>}
      {editable && undo && trash.some((i) => i.id === undo.id) && (
        <div className="undo-bar" role="status">
          {undo.title} deleted.{" "}
          <button disabled={!writable} onClick={() => restore(undo)}>
            Undo
          </button>
        </div>
      )}
      <DndContext
        collisionDetection={closestCenter}
        onDragEnd={({ active, over }) => {
          if (!writable || !over || active.id === over.id) return;
          const item = stops.find((s) => s.id === active.id);
          if (!item) return;
          if (String(over.id).startsWith("day:"))
            move(item, String(over.id).slice(4), Infinity);
          else
            move(
              item,
              day,
              stops.findIndex((s) => s.id === over.id),
            );
        }}
      >
        <div className="plan-grid">
          <nav aria-label="Trip days">
            <ul className="rail">
              {dates.map((d) => (
                <Target key={d} id={"day:" + d}>
                  <button aria-pressed={d === day} onClick={() => go(d)}>
                    {label(d)}{" "}
                    <span>
                      {active.filter((i) => (i.dayDate ?? "") === d).length}
                    </span>
                  </button>
                </Target>
              ))}
            </ul>
          </nav>
          <article className="timeline" id="day-stops" tabIndex={-1}>
            <a className="plan-jump" href="#trip-map">
              Map and places ↓
            </a>
            <small>
              {day ? "DAY " + (dates.indexOf(day) + 1) : "UNSCHEDULED"} ·{" "}
              {trip.timezone}
            </small>
            <div className="tools">
              <h2>{day ? label(day) : "Ideas"}</h2>
              {editable && (
                <button
                  className="solid"
                  disabled={!writable}
                  onClick={() => setDraft({ kind: "stop" })}
                >
                  Add stop
                </button>
              )}
            </div>
            {!stops.length && (
              <p>
                {day
                  ? "No stops planned for this day."
                  : "Keep ideas here until you choose a day."}
              </p>
            )}
            <ol>
              {stops.map((item, i) => (
                <Target key={item.id} id={item.id}>
                  <Stop item={item} writable={writable}>
                    <div
                      className={
                        selection === item.id ? "entry chosen" : "entry"
                      }
                    >
                      <small>
                        {item.startTime ?? "Any time"}
                        {item.endTime && " – " + item.endTime}
                        {item.durationMinutes
                          ? " · " + item.durationMinutes + " min"
                          : ""}{" "}
                        · {item.itemType}
                      </small>
                      <button
                        id={"plan-" + item.id}
                        className="entry-name"
                        aria-pressed={selection === item.id}
                        onClick={() => select(item.id)}
                      >
                        {i + 1}. {item.title}
                      </button>
                      {warnings.has(item.id) && (
                        <strong className="warning">Time overlap</strong>
                      )}
                      {item.outsideDates && (
                        <strong className="warning">Outside dates</strong>
                      )}
                      {item.locationName && <p>{item.locationName}</p>}
                      {item.lat != null && item.lng != null && (
                        <small>
                          {coordinates({ lat: item.lat, lng: item.lng })}
                        </small>
                      )}
                      {item.notes && <p>{item.notes}</p>}
                      {item.costEstimate && (
                        <p>Estimate · {estimate(item.costEstimate)}</p>
                      )}
                      {editable && (
                        <div className="stop-actions">
                          <button
                            disabled={!writable}
                            onClick={() => setDraft({ kind: "stop", item })}
                          >
                            Edit
                          </button>
                          <button
                            disabled={!writable || !i}
                            aria-label={"Move " + item.title + " up"}
                            onClick={() => move(item, day, i - 1)}
                          >
                            ↑
                          </button>
                          <button
                            disabled={!writable || i === stops.length - 1}
                            aria-label={"Move " + item.title + " down"}
                            onClick={() => move(item, day, i + 1)}
                          >
                            ↓
                          </button>
                          <button
                            className="danger"
                            disabled={!writable}
                            onClick={() =>
                              run(async () => {
                                await write(
                                  "itinerary-items/" + item.id,
                                  "DELETE",
                                  undefined,
                                  item.version,
                                );
                                setUndo(item);
                              })
                            }
                          >
                            Delete
                          </button>
                          <select
                            disabled={!writable}
                            aria-label={"Move " + item.title + " to day"}
                            value={day}
                            onChange={(e) =>
                              move(item, e.target.value, Infinity)
                            }
                          >
                            {dates.map((d) => (
                              <option key={d} value={d}>
                                {d === day ? "Move to…" : label(d)}
                              </option>
                            ))}
                          </select>
                        </div>
                      )}
                    </div>
                  </Stop>
                </Target>
              ))}
            </ol>
            {editable && trash.length > 0 && (
              <details>
                <summary>Recently deleted ({trash.length})</summary>
                {trash.map((item) => (
                  <div key={item.id} className="tools">
                    {item.title}
                    <button disabled={!writable} onClick={() => restore(item)}>
                      Restore
                    </button>
                  </div>
                ))}
              </details>
            )}
          </article>
          <article className="shortlist" id="trip-map" tabIndex={-1}>
            <a className="plan-jump" href="#day-stops">
              Back to stops ↑
            </a>
            {day && (
              <>
                <label>
                  Route mode
                  <select
                    value={mode}
                    onChange={(e) => setMode(e.target.value as Mode)}
                  >
                    {["walking", "cycling", "driving"].map((m) => (
                      <option key={m}>{m}</option>
                    ))}
                  </select>
                </label>
                <p role="status">
                  {routeSummary(
                    pins.filter((p) => p.number),
                    mode,
                  )}
                </p>
              </>
            )}
            <PlanMap
              dayRoute={!!day}
              center={center}
              pins={pins}
              selected={selection}
              onSelect={(id) => {
                select(id);
                moveFocus(id);
              }}
              onPoint={
                writable
                  ? (point) => setDraft({ kind: "place", point })
                  : undefined
              }
            />
            <div className="tools">
              <h2>Places</h2>
              <button aria-pressed={showSaved} onClick={() => show(!showSaved)}>
                {showSaved ? "Hide saved pins" : "Show saved pins"}
              </button>
            </div>
            <label>
              Find a city or town
              <input
                type="search"
                maxLength={100}
                value={query}
                disabled={!online}
                onChange={(e) => search(e.target.value)}
                placeholder="Search local GeoNames data"
              />
            </label>
            <p role="status">{searchState}</p>
            <ul>
              {results.map((p) => (
                <li key={p.providerPlaceId} className="place-row">
                  <div>
                    {p.name}, {p.address}
                    <small>{p.attribution}</small>
                  </div>
                  {editable && (
                    <button disabled={!writable} onClick={() => saveResult(p)}>
                      Save {p.name}
                    </button>
                  )}
                </li>
              ))}
            </ul>
            {editable && (
              <button
                disabled={!writable}
                onClick={() => setDraft({ kind: "place" })}
              >
                ＋ Enter place manually
              </button>
            )}
            <h3>Saved places ({places.length})</h3>
            {!places.length && <p>No places saved yet.</p>}
            <ul>
              {places.map((p) => (
                <li key={p.id} className="place-row">
                  <div>
                    <button
                      id={"plan-" + p.id}
                      aria-pressed={selection === p.id}
                      onClick={() => {
                        show(true);
                        select(p.id);
                      }}
                    >
                      {p.name}
                    </button>
                    <small>{coordinates(p)}</small>
                  </div>
                  {editable && (
                    <button
                      disabled={!writable}
                      onClick={() => setDraft({ kind: "stop", place: p })}
                    >
                      Add to {label(day)}
                    </button>
                  )}
                </li>
              ))}
            </ul>
            <small>City data © GeoNames · CC BY 4.0</small>
          </article>
        </div>
      </DndContext>
      {draft && editable && (
        <PlanEditor
          draft={draft}
          day={day}
          places={places}
          currency={trip.baseCurrency}
          save={save}
          close={() => setDraft(undefined)}
          disabled={!writable}
        />
      )}
    </div>
  );
}
