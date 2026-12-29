import { createRemoteJWKSet, jwtVerify, type JWTVerifyGetKey } from "jose";
import { z } from "zod";
import { Problem, unauthorized, email } from "./security";

const keys = createRemoteJWKSet(
  new URL("https://www.googleapis.com/oauth2/v3/certs"),
);
const credential = z.discriminatedUnion("platform", [
  z.strictObject({
    platform: z.literal("web"),
    code: z.string().min(1),
    codeVerifier: z.string().regex(/^[\w.~-]{43,128}$/),
    redirectUri: z.url(),
    nonce: z.string().min(16),
  }),
  z.strictObject({
    platform: z.enum(["android", "ios"]),
    deviceId: z.uuid(),
    idToken: z.string().min(1),
    nonce: z.string().min(16),
  }),
]);

export async function google(raw: unknown, resolver: JWTVerifyGetKey = keys) {
  const input = credential.parse(raw);
  const audience =
    process.env["GOOGLE_" + input.platform.toUpperCase() + "_CLIENT_ID"];
  if (!audience) throw new Problem("SERVICE_UNAVAILABLE", 30);
  let token: string;
  if (input.platform === "web") {
    const secret = process.env.GOOGLE_WEB_CLIENT_SECRET;
    if (
      !secret ||
      input.redirectUri !==
        (process.env.WEB_ORIGIN || "http://localhost:3001") + "/"
    )
      throw new Problem("FORBIDDEN");
    const result = await fetch("https://oauth2.googleapis.com/token", {
      method: "POST",
      redirect: "error",
      signal: AbortSignal.timeout(7000),
      body: new URLSearchParams({
        client_id: audience,
        client_secret: secret,
        code: input.code,
        code_verifier: input.codeVerifier,
        redirect_uri: input.redirectUri,
        grant_type: "authorization_code",
      }),
    }).catch(() => {
      throw new Problem("SERVICE_UNAVAILABLE", 30);
    });
    if (result.status >= 500 || result.status === 429)
      throw new Problem("SERVICE_UNAVAILABLE", 30);
    if (!result.ok) throw unauthorized();
    const json = await result.json().catch(() => null);
    if (typeof json?.id_token !== "string")
      throw new Problem("SERVICE_UNAVAILABLE", 30);
    token = json.id_token;
  } else token = input.idToken;
  try {
    const { payload } = await jwtVerify(token, resolver, {
      algorithms: ["RS256"],
      issuer: ["https://accounts.google.com", "accounts.google.com"],
      audience,
      requiredClaims: ["exp", "sub", "iat"],
      maxTokenAge: "10m",
    });
    if (
      !payload.sub ||
      payload.nonce !== input.nonce ||
      payload.email_verified !== true ||
      (Array.isArray(payload.aud) && payload.aud.length !== 1) ||
      (payload.azp !== undefined && payload.azp !== audience)
    )
      throw unauthorized();
    return {
      subject: payload.sub,
      nonce: input.nonce,
      email: email.parse(payload.email),
      platform: input.platform,
      device: input.platform === "web" ? undefined : input.deviceId,
    };
  } catch (error) {
    if (
      error instanceof TypeError ||
      (error instanceof Error &&
        "code" in error &&
        error.code === "ERR_JWKS_TIMEOUT")
    )
      throw new Problem("SERVICE_UNAVAILABLE", 30);
    throw unauthorized();
  }
}
