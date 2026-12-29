function encoded(bytes: Uint8Array) {
  return btoa(String.fromCharCode(...bytes))
    .replaceAll("+", "-")
    .replaceAll("/", "_")
    .replaceAll("=", "");
}
export async function beginGoogle(googleId: string, account?: string) {
  if (!googleId) return;
  const codeVerifier = encoded(crypto.getRandomValues(new Uint8Array(32)));
  const nonce = crypto.randomUUID();
  const state = crypto.randomUUID();
  const challenge = await crypto.subtle.digest(
    "SHA-256",
    new TextEncoder().encode(codeVerifier),
  );
  sessionStorage.setItem(
    "voyage-google",
    JSON.stringify({
      account,
      codeVerifier,
      nonce,
      state,
      started: Date.now(),
    }),
  );
  const params = new URLSearchParams({
    client_id: googleId,
    response_type: "code",
    scope: "openid email",
    redirect_uri: location.origin + "/",
    nonce,
    state,
    code_challenge: encoded(new Uint8Array(challenge)),
    code_challenge_method: "S256",
  });
  location.assign("https://accounts.google.com/o/oauth2/v2/auth?" + params);
}
export function finishGoogle(query: URLSearchParams) {
  const saved = sessionStorage.getItem("voyage-google");
  sessionStorage.removeItem("voyage-google");
  history.replaceState(null, "", "/");
  const flow = saved && JSON.parse(saved);
  const code = query.get("code");
  if (
    !flow ||
    !code ||
    query.get("state") !== flow.state ||
    Date.now() - flow.started > 600000
  )
    throw Error("Google sign-in expired or was cancelled. Please try again.");
  return {
    account: flow.account,
    body: {
      code,
      codeVerifier: flow.codeVerifier,
      nonce: flow.nonce,
      platform: "web",
      redirectUri: location.origin + "/",
    },
  };
}
