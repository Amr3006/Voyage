const { defineConfig } = require("@playwright/test");
const { randomBytes, generateKeyPairSync } = require("node:crypto");
const origin = "http://localhost:3311";
if (!process.env.TEST_DATABASE_URL)
  throw Error(
    "Use a disposable TEST_DATABASE_URL with the identity migration applied",
  );
module.exports = defineConfig({
  use: {
    baseURL: origin,
    launchOptions: { executablePath: process.env.CHROMIUM_PATH },
  },
  webServer: [
    {
      command: "node ../api/dist/main.js",
      url: "http://127.0.0.1:3310/health",
      env: {
        AI_ENABLED: "true",
        PORT: "3310",
        WEB_ORIGIN: origin,
        SMTP_PORT: "3312",
        SMTP_HOST: "127.0.0.1",
        DATABASE_URL: process.env.TEST_DATABASE_URL,
        JWT_PRIVATE_KEY: Buffer.from(
          generateKeyPairSync("ed25519").privateKey.export({
            type: "pkcs8",
            format: "pem",
          }),
        ).toString("base64"),
        MAIL_TOKEN_KEY: randomBytes(32).toString("hex"),
      },
    },
    {
      command: "node_modules/.bin/next start -H 127.0.0.1 -p 3311",
      url: origin,
      env: {
        GOOGLE_WEB_CLIENT_ID: "browser-fixture",
        REALTIME_ORIGIN: "http://127.0.0.1:3310",
        WEB_ORIGIN: origin,
        API_ORIGIN: "http://127.0.0.1:3310",
      },
    },
  ],
});
