import {
  createHash,
  createHmac,
  createPrivateKey,
  createPublicKey,
  randomBytes,
} from "node:crypto";
import { hash, verify } from "@node-rs/argon2";
import { dictionary } from "@zxcvbn-ts/language-common";
import { SignJWT, jwtVerify, decodeProtectedHeader, errors } from "jose";
import { z } from "zod";

const common = new Set(dictionary["passwords-common"].slice(0, 10000));
const costs = { memoryCost: 19456, timeCost: 2, parallelism: 1 };
export const digest = (value: string) =>
  createHash("sha256").update(value).digest();
export const opaque = () => "rt_" + randomBytes(32).toString("base64url");
const dummy = hash(opaque(), costs);
export async function checkPassword(stored: string | null, password: string) {
  const matches = await verify(stored || (await dummy), password);
  return matches && !!stored;
}
export function passwordHash(email: string, password: string) {
  const normalized = password.toLowerCase();
  if (
    [...password.replace(/ +/g, " ")].length < 12 ||
    [...password].length > 128 ||
    common.has(normalized) ||
    normalized.includes(email.split("@")[0])
  )
    throw invalid();
  return hash(password, costs);
}
export function mailToken(id: string) {
  const key = process.env.MAIL_TOKEN_KEY;
  if (!key || key.length < 32) throw new Error("Missing mail key");
  return createHmac("sha256", key).update(id).digest("base64url");
}
function signingKey() {
  const key = createPrivateKey(
    Buffer.from(process.env.JWT_PRIVATE_KEY ?? "", "base64"),
  );
  if (key.asymmetricKeyType !== "ed25519")
    throw new Error("Invalid signing key");
  return key;
}
export function access(user: string, sid: string) {
  return new SignJWT({ sid })
    .setProtectedHeader({ alg: "EdDSA", kid: process.env.JWT_KID || "v1" })
    .setIssuer("voyage")
    .setSubject(user)
    .setAudience("voyage-api")
    .setIssuedAt()
    .setExpirationTime("15m")
    .sign(signingKey());
}
export async function principal(header?: string) {
  if (!header?.startsWith("Bearer ")) throw unauthorized();
  try {
    const { kid } = decodeProtectedHeader(header.slice(7));
    const previous = process.env.JWT_PREVIOUS_PUBLIC_KEY;
    const until = Date.parse(process.env.JWT_PREVIOUS_UNTIL ?? "");
    let key = createPublicKey(signingKey());
    if (kid !== (process.env.JWT_KID || "v1")) {
      if (
        !previous ||
        !kid ||
        kid !== process.env.JWT_PREVIOUS_KID ||
        !(until > Date.now())
      )
        throw unauthorized();
      key = createPublicKey(Buffer.from(previous, "base64"));
      if (key.asymmetricKeyType !== "ed25519") throw unauthorized();
    }
    const { payload } = await jwtVerify(header.slice(7), key, {
      algorithms: ["EdDSA"],
      issuer: "voyage",
      audience: "voyage-api",
      requiredClaims: ["exp", "iat", "sub", "sid"],
      maxTokenAge: "15m",
    });
    return z.object({ sub: z.uuid(), sid: z.uuid() }).parse(payload);
  } catch (error) {
    if (error instanceof errors.JWTExpired) throw new ExpiredAccess();
    throw unauthorized();
  }
}

const catalogue = {
  SETTLEMENT_INVALID_STATE: [
    409,
    "This payment is no longer pending or you cannot make that decision.",
  ],
  SPLIT_SUM_MISMATCH: [422, "Check split values and totals."],
  FX_RATE_REQUIRED: [422, "Confirm an exchange rate for this currency."],
  CURRENCY_UNSUPPORTED: [422, "Check the expense and trip currencies."],
  PROVIDER_UNAVAILABLE: [503, "No local quote. Enter a manual rate."],
  BASE_CURRENCY_LOCKED: [
    409,
    "The trip currency is locked while expenses exist.",
  ],
  BATCH_TOO_LARGE: [413, "Batch too large."],
  OWNER_REQUIRED: [409, "Transfer ownership first."],
  MEMBER_NOT_IN_TRIP: [422, "Choose an active member."],
  INVITATION_INVALID: [404, "Invalid invitation."],
  INVITATION_EXPIRED: [410, "This invitation is no longer available."],
  INVITATION_EMAIL_MISMATCH: [403, "Sign in with the invited address."],
  EMAIL_NOT_VERIFIED: [403, "Verify your email first."],
  ALREADY_MEMBER: [409, "You already belong to this trip."],
  VALIDATION_FAILED: [422, "Check the submitted fields or request a new link."],
  INVALID_CREDENTIALS: [401, "Incorrect email or password."],
  UNAUTHENTICATED: [401, "Please sign in again."],
  ACCOUNT_DELETION_BLOCKED: [
    409,
    "Transfer ownership of shared trips before deleting your account.",
  ],
  LINK_REQUIRED: [
    409,
    "Sign in with your existing account and link Google from Profile.",
  ],
  EMAIL_TAKEN: [409, "This email is already registered."],
  PROPOSAL_EXPIRED: [410, "This proposal has expired."],
  PROPOSAL_STALE: [409, "This proposal has already been decided."],
  AI_DISABLED: [403, "AI is disabled."],
  AI_QUOTA_EXCEEDED: [
    429,
    "Daily AI limit reached. Try again after midnight UTC.",
  ],
  AI_UNAVAILABLE: [503, "Local AI providers are unavailable."],
  AI_OUTPUT_INVALID: [502, "Unsafe AI output rejected."],
  RATE_LIMITED: [429, "Too many requests. Please try again later."],
  ENTITY_DELETED: [409, "This entry has been deleted."],
  NOT_FOUND: [404, "Resource not found."],
  TRIP_ARCHIVED: [409, "Restore the archived trip before editing."],
  VERSION_CONFLICT: [
    409,
    "This trip changed. Reload the latest details before saving.",
  ],
  PRECONDITION_REQUIRED: [428, "Include the trip version."],
  IDEMPOTENCY_KEY_REUSED: [422, "Use a new request key for different details."],
  FORBIDDEN: [403, "Request rejected."],
  INTERNAL: [500, "The request could not be completed."],
  SERVICE_UNAVAILABLE: [503, "Service temporarily unavailable."],
} as const;
export class Problem extends Error {
  constructor(
    readonly code: keyof typeof catalogue,
    readonly retry?: number,
    readonly current?: unknown,
  ) {
    super(catalogue[code][1]);
  }
  get status() {
    return catalogue[this.code][0];
  }
}
export class ExpiredAccess extends Problem {
  constructor() {
    super("UNAUTHENTICATED");
  }
}
export const invalid = () => new Problem("VALIDATION_FAILED");
export const unauthorized = () => new Problem("UNAUTHENTICATED");

export const email = z.string().trim().toLowerCase().pipe(z.email().max(254));
const displayName = z.string().trim().min(1).max(80);
const locale = z
  .string()
  .max(64)
  .refine((v) => {
    try {
      return !!new Intl.Locale(v);
    } catch {
      return false;
    }
  });
const timezone = z
  .string()
  .max(80)
  .refine((timeZone) => {
    try {
      return (
        !/^[+-]/.test(timeZone) && !!new Intl.DateTimeFormat("en", { timeZone })
      );
    } catch {
      return false;
    }
  });
export const profile = z
  .strictObject({
    displayName,
    locale,
    timezone: timezone.nullable(),
    avatarUrl: z
      .url({ protocol: /^https$/ })
      .max(2048)
      .nullable(),
  })
  .partial()
  .refine((v) => Object.keys(v).length > 0);
const credentials = z.strictObject({
  email,
  password: z.string().min(1).max(256),
  platform: z.enum(["web", "ios", "android"]),
  deviceId: z.uuid().optional(),
});
const hasDevice = (v: z.infer<typeof credentials>) =>
  v.platform === "web" || !!v.deviceId;
export const login = credentials.refine(hasDevice);
export const register = credentials
  .extend({ displayName, locale: locale.default("en") })
  .refine(hasDevice);
export const token = z.string().regex(/^[\w-]{43}$/);
