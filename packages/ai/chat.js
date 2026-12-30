exports.defaults = {
  prompt: "",
  dates: "",
  pace: "balanced",
  budgetLevel: "moderate",
  mode: "fill_empty",
  places: [],
};
exports.options = {
  pace: ["relaxed", "balanced", "fast"],
  budgetLevel: ["low", "moderate", "high"],
  mode: ["fill_empty", "append"],
};
exports.planHint =
  "Draft up to six one-hour stops using saved places and themes like art, nature or food. Relaxed, balanced and fast allow one, two or three stops per day including existing plans. Prices and availability are unverified.";
exports.initial = {
  places: undefined,
  paused: "",
  proposal: undefined,
  id: undefined,
  cursor: undefined,
  busy: false,
  ready: false,
  messages: [],
  selected: [],
  notice: "",
  partial: "",
  threads: [],
};
exports.hint = "Local simulation · Ask “What’s on day 3?” or “Show Ideas”.";
exports.edits =
  "Try “Move Museum to Tuesday morning”, “Rename Lake to Bay”, “Add Lunch on day 2” or “Remove Museum”. Separate edits with semicolons.";
async function stream(response, show) {
  const reader = response.body?.getReader();
  if (!reader) throw Error();
  const decoder = new TextDecoder();
  let buffer = "",
    answer = "",
    done = false,
    proposal;
  while (true) {
    const part = await reader.read();
    buffer += decoder.decode(part.value, { stream: !part.done });
    const records = buffer.split("\n\n");
    buffer = records.pop();
    for (const row of records) {
      const [event, line] = row.split("\n");
      const data = JSON.parse(line.slice(6));
      if (event === "event: token") {
        answer += data.text;
        show(answer);
      }
      if (event === "event: proposal") proposal = data.proposalId;
      if (event === "event: done") done = true;
      if (event === "event: error") throw Error();
    }
    if (part.done) break;
  }
  if (!done) throw Error();
  return proposal;
}
exports.stream = stream;
exports.client = function (trip, transport, uuid, publish, changed) {
  let state = exports.initial,
    active = true,
    attempt,
    decision,
    generation;
  const stop = new AbortController();
  function update(patch) {
    if (active) {
      state = { ...state, ...patch };
      publish(state);
    }
  }
  const base = "trips/" + trip + "/ai/conversations";
  async function request(path, method = "GET", body, key) {
    if (!active) throw Error();
    const res = await transport(path, {
      method,
      signal: stop.signal,
      headers: {
        "Content-Type": "application/json",
        "X-Voyage-CSRF": "1",
        ...(key ? { "Idempotency-Key": key } : {}),
      },
      body: body ? JSON.stringify(body) : undefined,
    });
    if (!res.ok) {
      const problem = await res.json().catch(() => null);
      throw Object.assign(Error(), {
        status: res.status,
        notice:
          problem?.code === "AI_DISABLED"
            ? "AI is off. Check AI preferences and server availability."
            : problem?.title,
      });
    }
    if (res.status === 204) return;
    if (res.headers.get("content-type")?.includes("text/event-stream"))
      return stream(res, (partial) => update({ partial }));
    return res.json();
  }
  async function run(work) {
    if (!active || state.busy) return false;
    update({ busy: true, notice: "", partial: "" });
    try {
      await work();
      return true;
    } catch (e) {
      if (e.status === 429 || e.status === 503)
        update({ paused: "Refresh chat before sending another message." });
      if ([409, 410].includes(e.status))
        update({ proposal: undefined, selected: [] });
      if ([401, 403, 404].includes(e.status)) update(exports.initial);
      update({
        notice:
          e.notice || "Connection interrupted. Refresh to check saved changes.",
      });
      return false;
    } finally {
      update({ busy: false, partial: "" });
    }
  }
  async function history(cursor) {
    const { data, page } = await request(
      "ai/conversations/" +
        state.id +
        "/messages?limit=20" +
        (cursor ? "&cursor=" + cursor : ""),
    );
    update({
      messages: [...data.reverse(), ...(cursor ? state.messages : [])],
      cursor: page.nextCursor,
    });
  }
  async function load(id) {
    const { providerHealthy, quotaRemainingTokens } =
      await request("ai/status");
    const paused = !providerHealthy
      ? "Local providers are unavailable. Refresh to retry."
      : quotaRemainingTokens < 65
        ? "Daily limit reached. Refresh after midnight UTC."
        : "";
    const { data } = await request(base);
    if (!data.some((t) => t.id === id)) id = undefined;
    update({
      ...exports.initial,
      busy: true,
      threads: data,
      paused,
      id: id || data[0]?.id,
    });
    if (state.id) await history();
    update({ ready: true });
  }
  async function review(id) {
    const path = "ai/proposals/" + id;
    let proposal = await request(path);
    for (let i = 0; i < 10 && proposal.status === "generating"; i++) {
      await new Promise((resolve) => setTimeout(resolve, 300));
      proposal = await request(path);
    }
    update({
      proposal,
      selected: [],
      notice:
        proposal.status === "failed"
          ? "Draft failed (" +
            proposal.summary +
            "). Try again or plan manually."
          : proposal.status === "generating"
            ? "Still preparing. Choose Review proposal to check again."
            : "",
    });
  }
  return {
    close() {
      active = false;
      stop.abort();
    },
    open: (id) => run(() => load(id)),
    older: () => run(() => history(state.cursor)),
    newChat: () => run(async () => load((await request(base, "POST", {})).id)),
    clear: () =>
      run(async () => {
        await request("ai/conversations/" + state.id, "DELETE");
        update({ ...exports.initial, busy: true });
        await load();
      }),
    plan: () =>
      run(async () => {
        const places = [];
        let cursor;
        do {
          const result = await request(
            "trips/" +
              trip +
              "/places?limit=100" +
              (cursor ? "&cursor=" + encodeURIComponent(cursor) : ""),
          );
          places.push(...result.data.map(({ id, name }) => ({ id, name })));
          cursor = result.page.nextCursor;
        } while (cursor);
        update({ places });
      }),
    generate: ({ prompt, dates, pace, budgetLevel, mode, places }) =>
      !state.ready || state.paused
        ? Promise.resolve(false)
        : run(async () => {
            const body = {
              prompt: prompt.trim(),
              mode,
              dayDates: dates.trim()
                ? dates.split(",").map((x) => x.trim())
                : undefined,
              constraints: {
                pace,
                budgetLevel,
                mustIncludeSavedPlaceIds: places,
              },
            };
            const signature = JSON.stringify(body);
            if (generation?.signature !== signature)
              generation = { signature, key: uuid() };
            let proposal;
            try {
              proposal = await request(
                "trips/" + trip + "/ai/generate-itinerary",
                "POST",
                body,
                generation.key,
              );
            } catch (e) {
              if (e.status === 422)
                e.notice =
                  "Check trip dates, prompt and required places. Try Append or choose days with room.";
              throw e;
            }
            await load(proposal.conversationId);
            await review(proposal.id);
            generation = undefined;
          }),
    review: (id) => run(() => review(id)),
    toggle(id) {
      if (!state.busy)
        update({
          selected: state.selected.includes(id)
            ? state.selected.filter((x) => x !== id)
            : [...state.selected, id],
        });
    },
    send: (content) =>
      state.paused
        ? Promise.resolve(false)
        : run(async () => {
            if (!state.id) {
              const thread = await request(base, "POST", {});
              update({ id: thread.id, threads: [thread, ...state.threads] });
            }
            if (attempt?.id !== state.id || attempt.content !== content)
              attempt = { id: state.id, content, key: uuid() };
            const pid = await request(
              "ai/conversations/" + state.id + "/messages",
              "POST",
              { content, clientMessageId: attempt.key },
            );
            await history();
            update({ proposal: undefined, selected: [] });
            if (pid) await review(pid);
            attempt = undefined;
          }),
    decide: (reject) =>
      run(async () => {
        const p = state.proposal;
        if (!p || (!reject && !state.selected.length)) return;
        const path = "ai/proposals/" + p.id;
        const signature = JSON.stringify([p.id, reject, state.selected]);
        if (decision?.signature !== signature)
          decision = { signature, key: uuid() };
        const result = await request(
          path + (reject ? "/reject" : "/approve"),
          "POST",
          reject ? {} : { approvedOpIds: state.selected },
          decision.key,
        );
        const proposal = reject ? result : result.proposal;
        const summary = reject
          ? "Proposal rejected."
          : result.results
              .map((r) => {
                const op = p.operations.find((o) => o.opId === r.opId);
                return (
                  op.rationale +
                  " · " +
                  (r.status === "applied"
                    ? "Applied"
                    : r.errorCode === "PROPOSAL_STALE"
                      ? "Skipped (stale)"
                      : "Skipped (day limit)")
                );
              })
              .join("\n");
        update({ proposal, notice: summary, selected: [] });
        if (!reject) changed();
      }),
  };
};
