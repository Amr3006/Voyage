import { z } from "zod";
import { createHash, createHmac, timingSafeEqual } from "node:crypto";
import { invalid } from "../identity/security";

const zone = z
  .string()
  .max(100)
  .refine((v) => {
    try {
      return (
        !/^[+-]/.test(v) && !!new Intl.DateTimeFormat("en", { timeZone: v })
      );
    } catch {
      return false;
    }
  });
const currencies = new Set(Intl.supportedValuesOf("currency"));
const date = z.iso.date().refine((v) => v.slice(0, 4) !== "0000");
const shape = {
  title: z.string().trim().min(1).max(120),
  destinationName: z.string().trim().min(1).max(200),
  description: z.string().max(2000),
  destinationLat: z.number().min(-90).max(90),
  destinationLng: z.number().min(-180).max(180),
  startDate: date,
  endDate: date,
  timezone: zone,
  baseCurrency: z.string().refine((code) => currencies.has(code)),
};
export const create = z.strictObject({
  ...shape,
  id: z.uuidv7().optional(),
  description: shape.description.optional(),
  destinationLat: shape.destinationLat.optional(),
  destinationLng: shape.destinationLng.optional(),
});
export const update = z
  .strictObject({
    ...shape,
    description: shape.description.nullable(),
    destinationLat: shape.destinationLat.nullable(),
    destinationLng: shape.destinationLng.nullable(),
  })
  .partial()
  .refine((value) => Object.keys(value).length > 0);
export type Details = z.infer<typeof create>;
export function validateRange(
  t: Pick<Details, "startDate" | "endDate"> & {
    destinationLat?: number | null;
    destinationLng?: number | null;
  },
) {
  const span = Date.parse(t.endDate) - Date.parse(t.startDate);
  if (
    !Number.isFinite(span) ||
    span < 0 ||
    span > 180 * 86400000 ||
    (t.destinationLat == null) !== (t.destinationLng == null)
  )
    throw invalid();
}
export const filters = z.strictObject({
  bucket: z
    .enum(["ongoing", "upcoming", "past", "archived", "all"])
    .default("all"),
  q: z.string().trim().max(200).default(""),
  limit: z.coerce.number().int().min(1).max(100).default(25),
  cursor: z.string().min(1).max(1024).optional(),
});
export function fingerprint(input: Details) {
  return createHash("sha256").update(JSON.stringify(input)).digest("hex");
}
function signature(data: string, scope: string) {
  const key = process.env.MAIL_TOKEN_KEY;
  if (!key) throw Error("Missing server key");
  return createHmac("sha256", key)
    .update("trip-list-v1:" + scope + ":" + data)
    .digest("base64url");
}
export function encodeCursor(id: string, scope: string) {
  const payload = id + "." + (Date.now() + 86400000);
  return payload + "." + signature(payload, scope);
}
export function decodeCursor(value: string | undefined, scope: string) {
  if (!value) return null;
  const [id, expiry, mac, ...extra] = value.split(".");
  if (
    extra.length ||
    !mac ||
    !/^\d+$/.test(expiry) ||
    Number(expiry) <= Date.now()
  )
    throw invalid();
  const expected = Buffer.from(signature(id + "." + expiry, scope));
  if (
    Buffer.byteLength(mac) !== expected.length ||
    !timingSafeEqual(Buffer.from(mac), expected)
  )
    throw invalid();
  return z.uuid().parse(id);
}
