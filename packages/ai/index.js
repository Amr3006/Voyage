exports.disclosure =
  "Optional local AI checks use a simulated provider. This check uses synthetic data. Trip checks can share a note count only. No text, documents or identifiers leave Voyage. Turn AI off at any time without affecting planning.";
exports.settings = async function (send, action) {
  const prefs = "users/me/preferences";
  const { aiEnabled } = await send(
    prefs,
    typeof action === "boolean" ? { aiEnabled: action } : undefined,
    typeof action === "boolean" ? "PATCH" : "GET",
  );
  if (!aiEnabled)
    return { enabled: false, ready: false, message: "AI is off." };
  try {
    const result =
      action === "check" ? await send("ai/check", {}, "POST") : null;
    const status = await send("ai/status", undefined, "GET");
    const ready = status.providerHealthy && status.quotaRemainingTokens >= 64;
    const message = !status.providerHealthy
      ? "Local providers are unavailable."
      : !ready
        ? "Daily limit reached. Resets at midnight UTC."
        : status.quotaRemainingTokens +
          " tokens remaining today. A check uses 64.";
    return {
      enabled: true,
      ready,
      message:
        (result
          ? "Check passed using the " + result.provider + " provider. "
          : "") + message,
    };
  } catch {
    return {
      enabled: true,
      ready: false,
      message:
        "Consent saved. AI is currently unavailable. Refresh to check availability and quota.",
    };
  }
};
