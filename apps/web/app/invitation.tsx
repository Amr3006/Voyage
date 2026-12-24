import { useEffect, useState } from "react";

type Preview = {
  tripTitle: string;
  destinationName: string;
  inviterName: string;
  startDate: string;
  endDate: string;
  role: string;
  requiresEmail: string;
  memberCount: number;
};
export function Invitation({
  code,
  token,
  close,
}: {
  code: string;
  token?: string;
  close: (id?: string) => void;
}) {
  const [preview, setPreview] = useState<Preview>();
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    const controller = new AbortController();
    fetch("/api/invitation", {
      headers: { "X-Invitation": code },
      signal: controller.signal,
    })
      .then(async (r) => {
        const value = await r.json();
        if (!r.ok) throw Error(value.title);
        setPreview(value);
      })
      .catch((e) => {
        if (!controller.signal.aborted) setError(e.message);
      });
    return () => controller.abort();
  }, [code]);
  async function respond(action: string) {
    setBusy(true);
    setError("");
    try {
      const response = await fetch("/api/invitation/" + action, {
        method: "POST",
        headers: {
          "X-Invitation": code,
          "X-Voyage-CSRF": "1",
          Authorization: "Bearer " + token,
        },
      });
      if (response.status === 204) return close();
      const value = await response.json();
      if (!response.ok) throw Error(value.title);
      close(value.trip.id);
    } catch (e) {
      setError((e as Error).message);
      setBusy(false);
    }
  }
  return (
    <article className="invitation">
      {preview ? (
        <>
          <h2>{preview.tripTitle}</h2>
          <p>
            {preview.inviterName} invited you as {preview.role} ·{" "}
            {preview.memberCount} travelling
          </p>
          <p>
            {preview.destinationName} · {preview.startDate} – {preview.endDate}
          </p>
          <p>
            {token
              ? "Use a verified account matching"
              : "Sign in or register with"}{" "}
            {preview.requiresEmail}.
          </p>
          {token && (
            <>
              <button
                className="solid"
                disabled={busy}
                onClick={() => respond("accept")}
              >
                Accept invitation
              </button>{" "}
              <button disabled={busy} onClick={() => respond("decline")}>
                Decline
              </button>
            </>
          )}
        </>
      ) : (
        !error && <p role="status">Checking invitation…</p>
      )}
      {error && <p role="alert">{error}</p>}
      <button disabled={busy} onClick={() => close()}>
        Dismiss invitation
      </button>
    </article>
  );
}
