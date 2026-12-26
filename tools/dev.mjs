// Local-only stack. Never load the root .env, which can point at staging.
import { spawn, execFileSync } from "node:child_process";
import { existsSync, mkdirSync, readdirSync, readFileSync } from "node:fs";
import { resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { parseEnv } from "node:util";
import { createServer } from "node:net";
import { networkInterfaces } from "node:os";
import { once } from "node:events";

process.chdir(resolve(dirname(fileURLToPath(import.meta.url)), ".."));
const iphone = process.argv.includes("--iphone");
const dir = resolve(iphone ? ".local/iphone" : ".local");
const identity = iphone
  ? resolve(dir, ".env.identity")
  : resolve(".env.identity");
function phoneAddress() {
  const interfaces = networkInterfaces();
  const iface = process.env.VOYAGE_INTERFACE;
  if (iface && /^anri[0-9]+$/.test(iface)) {
    const link = interfaces[iface]?.find(
      (ip) => ip.family === "IPv6" && ip.address.startsWith("fe80:"),
    );
    if (!link) throw Error("Connect the iPhone and check VOYAGE_INTERFACE.");
    return link.address + "%" + iface;
  }
  const address = interfaces[process.env.VOYAGE_INTERFACE || "en0"]?.find(
    (ip) =>
      ip.family === "IPv4" &&
      !ip.internal &&
      /^(10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.)/.test(ip.address),
  )?.address;
  if (!address)
    throw Error(
      "Join private Wi-Fi or set VOYAGE_INTERFACE to the Mac Wi-Fi interface.",
    );
  return address;
}
const data = resolve(dir, "postgres");
const pg =
  process.env.PG_BIN ||
  [
    "/opt/homebrew/opt/postgresql@18/bin",
    "/usr/local/opt/postgresql@18/bin",
  ].find((p) => existsSync(p + "/pg_ctl"));
const env = {
  ...process.env,
  PATH: [pg, process.env.PATH].filter(Boolean).join(":"),
  NODE_ENV: "development",
  NEXT_TELEMETRY_DISABLED: "1",
  TURBO_TELEMETRY_DISABLED: "1",
};
for (const key of Object.keys(env))
  if (/^PG|DATABASE_URL|^SMTP_|^MP_|^JWT_|^STORAGE_HEALTH_URL/.test(key))
    delete env[key];
const run = (cmd, args, opts = {}) =>
  execFileSync(cmd, args, { env, stdio: "inherit", ...opts });
const children = new Set();
let started = false,
  closing = false;
async function stop(code) {
  if (closing) return;
  closing = true;
  const done = Array.from(children, (child) => {
    const result = once(child, "exit").catch(() => {});
    child.kill("SIGTERM");
    return result;
  });
  await Promise.all(done);
  if (started) run("pg_ctl", ["-D", data, "stop", "-m", "fast"]);
  process.exitCode = code;
}
function launch(cmd, args, vars = {}, cwd = ".") {
  const child = spawn(cmd, args, {
    cwd,
    env: { ...env, ...vars },
    stdio: "inherit",
  });
  children.add(child);
  child.once("error", (error) => {
    children.delete(child);
    console.error(error.message);
    void stop(1);
  });
  child.once("exit", (code) => {
    children.delete(child);
    void stop(code ?? 1);
  });
}
try {
  const bind = iphone ? phoneAddress() : "127.0.0.1";
  const ports = iphone ? [36300, 36302, 36303, 8081] : [3000, 3001, 1025, 8025];
  const [apiPort, smtpPort, mailPort] = iphone ? ports : [3000, 1025, 8025];
  for (const port of ports) {
    const server = createServer().listen(
      port,
      port === apiPort ? bind : "127.0.0.1",
    );
    await once(server, "listening");
    server.close();
  }
  for (const bin of ["initdb", "psql", "pg_ctl", "mailpit"])
    run(bin, [bin === "mailpit" ? "--help" : "--version"], { stdio: "ignore" });
  mkdirSync(dir, { recursive: true, mode: 0o700 });
  if (!existsSync(identity))
    run(process.execPath, [resolve("tools/dev-identity.mjs")], {
      cwd: dirname(identity),
    });
  const keys = parseEnv(readFileSync(identity, "utf8"));
  if (!existsSync(data + "/PG_VERSION"))
    run("initdb", [
      "-D",
      data,
      "-U",
      "voyage",
      "-A",
      "trust",
      "--encoding=UTF8",
      "--locale=C",
    ]);
  // No TCP listener. The socket lives in a directory only this OS user can enter.
  run("pg_ctl", [
    "-D",
    data,
    "-o",
    `-c listen_addresses= -k "${data}"`,
    "-l",
    dir + "/postgres.log",
    "start",
  ]);
  started = true;
  const sql = [
    "-X",
    "-v",
    "ON_ERROR_STOP=1",
    "-h",
    data,
    "-U",
    "voyage",
    "-d",
    "postgres",
  ];
  run("psql", [
    ...sql,
    "-c",
    "CREATE TABLE IF NOT EXISTS local_migrations (name text PRIMARY KEY)",
  ]);
  for (const file of readdirSync("apps/api/sql")
    .filter((f) => /^\d{3}_[a-z_]+\.sql$/.test(f))
    .sort()) {
    if (
      run(
        "psql",
        [...sql, "-Atc", `SELECT 1 FROM local_migrations WHERE name='${file}'`],
        { stdio: "pipe" },
      )
        .toString()
        .trim()
    )
      continue;
    run("psql", [
      ...sql,
      "-1",
      "-f",
      "apps/api/sql/" + file,
      "-c",
      `INSERT INTO local_migrations VALUES ('${file}')`,
    ]);
  }
  run(process.execPath, [
    "apps/api/node_modules/typescript/bin/tsc",
    "-p",
    "apps/api",
  ]);
  process.on("SIGINT", () => void stop(0));
  process.on("SIGTERM", () => void stop(0));
  launch("mailpit", [
    "--quiet",
    "--listen",
    `127.0.0.1:${mailPort}`,
    "--smtp",
    `127.0.0.1:${smtpPort}`,
  ]);
  const web = {
    WEB_ORIGIN: "http://localhost:3001",
    API_ORIGIN: "http://127.0.0.1:3000",
    REALTIME_ORIGIN: "http://127.0.0.1:3000",
  };
  launch(process.execPath, ["apps/api/dist/main.js"], {
    ...web,
    API_BIND: bind,
    PORT: String(apiPort),
    SMTP_PORT: String(smtpPort),
    DATABASE_URL: `postgresql://voyage@localhost/postgres?host=${encodeURIComponent(data)}`,
    JWT_PRIVATE_KEY: keys.JWT_PRIVATE_KEY,
    MAIL_TOKEN_KEY: keys.MAIL_TOKEN_KEY,
  });
  if (iphone) {
    const host = bind.includes("%")
      ? execFileSync("scutil", ["--get", "LocalHostName"], {
          encoding: "utf8",
        }).trim() + ".local"
      : bind;
    const origin = `http://${host}:${apiPort}`;
    console.log(`iPhone test API on private interface: ${origin}/health/ready`);
    console.log(
      `Use test credentials only. Mailpit on this Mac: http://127.0.0.1:${mailPort}`,
    );
    const args = process.argv.includes("--start")
      ? ["start", "--dev-client", "--lan"]
      : ["run:ios", "--device"];
    launch(
      process.execPath,
      ["node_modules/expo/bin/cli", ...args],
      {
        EXPO_PUBLIC_VOYAGE_API_ORIGIN: origin,
        REACT_NATIVE_PACKAGER_HOSTNAME: host,
        EXPO_NO_TELEMETRY: "1",
      },
      "apps/mobile",
    );
  } else {
    launch(
      process.execPath,
      [
        "node_modules/next/dist/bin/next",
        "dev",
        "--webpack",
        "-H",
        "127.0.0.1",
        "-p",
        "3001",
      ],
      web,
      "apps/web",
    );
    console.log(
      "Voyage http://localhost:3001   API http://127.0.0.1:3000/health/ready   Mailpit http://127.0.0.1:8025",
    );
  }
} catch (error) {
  console.error(error.message);
  await stop(1);
}
