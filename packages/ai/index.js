exports.disclosure =
  "Local simulation uses your questions, prompts, itinerary titles, dates, times and saved place names. Drafts are private until you approve stops. Private chats are stored for up to 90 days. You can delete them earlier. No external AI receives your data. Turn AI off at any time without affecting planning.";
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
