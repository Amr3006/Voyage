// Local-only stack. Never load the root .env, which can point at staging.
import { spawn, execFileSync } from "node:child_process";
import { existsSync, mkdirSync, readdirSync, readFileSync } from "node:fs";
import { resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { parseEnv } from "node:util";
import { createServer } from "node:net";
import { once } from "node:events";

process.chdir(resolve(dirname(fileURLToPath(import.meta.url)), ".."));
const dir = resolve(".local");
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
  for (const port of [3000, 3001, 1025, 8025]) {
    const server = createServer().listen(port, "127.0.0.1");
    await once(server, "listening");
    server.close();
  }
  for (const bin of ["initdb", "psql", "pg_ctl", "mailpit"])
    run(bin, [bin === "mailpit" ? "--help" : "--version"], { stdio: "ignore" });
  mkdirSync(dir, { recursive: true, mode: 0o700 });
  if (!existsSync(".env.identity"))
    run(process.execPath, ["tools/dev-identity.mjs"]);
  const keys = parseEnv(readFileSync(".env.identity", "utf8"));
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
    "127.0.0.1:8025",
    "--smtp",
    "127.0.0.1:1025",
  ]);
  const web = {
    WEB_ORIGIN: "http://localhost:3001",
    API_ORIGIN: "http://127.0.0.1:3000",
    REALTIME_ORIGIN: "http://127.0.0.1:3000",
  };
  launch(process.execPath, ["apps/api/dist/main.js"], {
    ...web,
    API_BIND: "127.0.0.1",
    PORT: "3000",
    DATABASE_URL: `postgresql://voyage@localhost/postgres?host=${encodeURIComponent(data)}`,
    JWT_PRIVATE_KEY: keys.JWT_PRIVATE_KEY,
    MAIL_TOKEN_KEY: keys.MAIL_TOKEN_KEY,
  });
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
} catch (error) {
  console.error(error.message);
  await stop(1);
}
