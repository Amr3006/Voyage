// Only builds with a configured platform credential module expose these actions.
// A cancelled picker returns null. Never persist the ID token or reuse its nonce.
export interface GooglePicker {
  getIdToken(nonce: string): Promise<string | null>;
}
export async function googleCredential(
  picker: GooglePicker,
  platform: string,
  deviceId: string,
  random: Uint8Array,
) {
  if ((platform !== "ios" && platform !== "android") || random.length !== 32)
    throw Error("Google sign-in unavailable");
  const nonce = Array.from(random, (b) => b.toString(16).padStart(2, "0")).join(
    "",
  );
  const idToken = await picker.getIdToken(nonce);
  if (idToken === null) return null;
  if (typeof idToken !== "string" || !idToken.trim())
    throw Error("No credential");
  return { deviceId, platform: platform as "ios" | "android", idToken, nonce };
}
