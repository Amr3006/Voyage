import { Problem } from "../identity/security";

// Deliberately restricted to a single two-slot synthetic evaluation.
// No prompt, coordinates, identifiers, titles or provider URLs from callers.
export function geminiFixture(key: string, send: typeof fetch = fetch) {
  let used = false;
  return async (count: number) => {
    if (!key.trim() || count !== 2 || used) throw new Problem("AI_UNAVAILABLE");
    used = true;
    try {
      const res = await send(
        "https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash-lite:generateContent",
        {
          method: "POST",
          redirect: "error",
          signal: AbortSignal.timeout(15000),
          headers: {
            "Content-Type": "application/json",
            "x-goog-api-key": key,
          },
          body: JSON.stringify({
            contents: [
              {
                parts: [
                  {
                    text: "Synthetic itinerary. Return JSON with only a visits array for slots 0 and 1 in order. Each entry has only integer slot and durationMinutes equal to 60.",
                  },
                ],
              },
            ],
            generationConfig: {
              temperature: 0,
              responseMimeType: "application/json",
              maxOutputTokens: 96,
              thinkingConfig: { thinkingBudget: 0 },
            },
          }),
        },
      );
      if (res.status === 429) throw new Problem("AI_QUOTA_EXCEEDED");
      if (!res.ok) throw new Problem("AI_UNAVAILABLE");
      const body = await res.json();
      const candidate = body?.candidates?.[0];
      const text = candidate?.content?.parts?.[0]?.text;
      if (
        candidate?.finishReason !== "STOP" ||
        typeof text !== "string" ||
        text.length > 2048
      )
        throw new Problem("AI_OUTPUT_INVALID");
      try {
        return JSON.parse(text) as unknown;
      } catch {
        throw new Problem("AI_OUTPUT_INVALID");
      }
    } catch (error) {
      if (error instanceof Problem) throw error;
      throw new Problem("AI_UNAVAILABLE");
    }
  };
}
