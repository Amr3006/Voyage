import { z } from "zod";
import { digest, Problem } from "../identity/security";

// The diagnostic needs cardinality only. Never forward even a substring of free text.
export function context(source: { notes: readonly unknown[] }) {
  return JSON.stringify({ untrusted: { noteCount: source.notes.length } });
}
type Provider = (
  data: string,
  step: number,
  signal: AbortSignal,
) => Promise<unknown>;
const call = z.strictObject({
  tool: z.literal("get_trip_overview"),
  args: z.strictObject({}),
});
const done = z.strictObject({ done: z.literal(true) });
const fixture: Provider = async (_data, step) =>
  step === 0 ? { tool: "get_trip_overview", args: {} } : { done: true };
export class Circuit {
  failures: number[] = [];
  until = 0;
  probing = false;
  available() {
    return !this.probing && Date.now() >= this.until;
  }
  async invoke(run: () => Promise<unknown>) {
    if (!this.available()) throw Error();
    const probe = !!this.until;
    this.probing = probe;
    try {
      const result = await run();
      if (probe) {
        this.failures = [];
        this.until = 0;
      }
      return result;
    } catch (error) {
      const now = Date.now();
      this.failures = this.failures.filter((t) => now - t < 60000);
      this.failures.push(now);
      if (probe || this.failures.length >= 5) this.until = now + 30000;
      // Preserve only the bounded public classification, never provider details.
      if (
        error instanceof Problem &&
        ["AI_UNAVAILABLE", "AI_QUOTA_EXCEEDED", "AI_OUTPUT_INVALID"].includes(
          error.code,
        )
      )
        throw new Problem(error.code);
      throw Error();
    } finally {
      if (probe) this.probing = false;
    }
  }
}
export const circuits = { primary: new Circuit(), secondary: new Circuit() };
export function healthy(name: keyof typeof circuits) {
  return (
    process.env["AI_" + name.toUpperCase() + "_DOWN"] !== "true" &&
    circuits[name].available()
  );
}
export async function evaluate(
  data: string,
  providers: { primary: Provider; secondary: Provider } = {
    primary: fixture,
    secondary: fixture,
  },
  timeout = 60000,
) {
  const calls: object[] = [];
  let step = 0;
  for (const provider of ["primary", "secondary"] as const) {
    if (!healthy(provider)) continue;
    try {
      let toolResult = calls.length ? data : "";
      while (step < 6) {
        step++;
        const start = Date.now();
        const response = await circuits[provider].invoke(async () => {
          const abort = new AbortController();
          let timer: ReturnType<typeof setTimeout> | undefined;
          try {
            return await Promise.race([
              providers[provider](toolResult, calls.length, abort.signal),
              new Promise<never>((_, reject) => {
                timer = setTimeout(() => {
                  abort.abort();
                  reject(Error());
                }, timeout);
              }),
            ]);
          } finally {
            clearTimeout(timer);
          }
        });
        if (done.safeParse(response).success)
          return { provider, calls, outcome: "ok" as const };
        const valid = call.safeParse(response);
        calls.push({
          tool: valid.success ? valid.data.tool : "rejected",
          hash: digest(JSON.stringify(response) ?? "null").toString("hex"),
          outcome: valid.success ? "ok" : "denied",
          durationMs: Date.now() - start,
        });
        if (!valid.success)
          return { provider, calls, outcome: "AI_OUTPUT_INVALID" as const };
        // Release only the pre-authorized projection, after schema validation.
        toolResult = data;
      }
      return { provider, calls, outcome: "AI_OUTPUT_INVALID" as const };
    } catch {
      continue;
    }
  }
  return { provider: null, calls, outcome: "AI_UNAVAILABLE" as const };
}
