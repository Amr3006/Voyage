// Local development only. Never print secrets or overwrite an existing key set.
import { generateKeyPairSync, randomBytes } from "node:crypto";
import { writeFileSync } from "node:fs";

const pem = generateKeyPairSync("ed25519").privateKey.export({
  type: "pkcs8",
  format: "pem",
});
writeFileSync(
  ".env.identity",
  [
    "JWT_PRIVATE_KEY=" + Buffer.from(pem).toString("base64"),
    "MAIL_TOKEN_KEY=" + randomBytes(32).toString("hex"),
    "WEB_ORIGIN=http://localhost:3001",
    "",
  ].join("\n"),
  { flag: "wx", mode: 0o600 },
);
