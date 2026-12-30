import { GenerationWorker } from "./modules/ai/generation";
import { Chat } from "./modules/ai/chat";
import { AiController } from "./modules/ai/controller";
import { SyncController } from "./modules/sync/controller";
import { Gateway } from "./modules/realtime/gateway";
import { TripsModule } from "./modules/trips/trips";
import { IdentityModule } from "./modules/identity/identity";
import {
  Controller,
  Get,
  Header,
  Module,
  ServiceUnavailableException,
} from "@nestjs/common";
import { Client } from "pg";

const version = process.env.APP_VERSION || "0.1.0";
const timeout = 2000;

async function databaseReady() {
  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) return false;
  const client = new Client({
    connectionString,
    connectionTimeoutMillis: timeout,
    query_timeout: timeout,
  });
  // A socket failure between query completion and shutdown emits an idle error.
  client.on("error", () => {});
  try {
    await client.connect();
    await client.query("SELECT 1");
    return true;
  } finally {
    await client.end();
  }
}

async function storageReady(url: string) {
  const response = await fetch(url, {
    signal: AbortSignal.timeout(timeout),
    redirect: "error",
  });
  await response.body?.cancel();
  return response.ok;
}

@Controller(["health", "v1/health"])
class HealthController {
  @Get()
  @Header("Cache-Control", "no-store")
  live() {
    return { status: "ok", version };
  }

  @Get("ready")
  @Header("Cache-Control", "no-store")
  async ready() {
    const url = process.env.STORAGE_HEALTH_URL;
    const [database, storage] = await Promise.all([
      databaseReady().catch(() => false),
      url ? storageReady(url).catch(() => false) : true,
    ]);
    const checks = {
      database: database ? "ok" : "down",
      ...(url && { storage: storage ? "ok" : "down" }),
    };
    if (!database || !storage) {
      throw new ServiceUnavailableException({
        status: "down",
        version,
        checks,
      });
    }
    return { status: "ok", version, checks };
  }
}

const names = new Intl.DisplayNames(["en"], { type: "currency" });
const currencies = Intl.supportedValuesOf("currency").map((code) => ({
  code,
  exponent: new Intl.NumberFormat("en", {
    style: "currency",
    currency: code,
  }).resolvedOptions().maximumFractionDigits,
  name: names.of(code) ?? code,
}));

@Controller("v1/meta")
class MetaController {
  @Get("config")
  config() {
    return {
      minSupportedAppVersion: "0.1.0",
      currencies,
      limits: { itineraryItems: 2000, savedPlaces: 1000 },
      featureFlags: { syncPush: true, syncPull: true },
      mapStyleUrl: "voyage://atlas/regional",
    };
  }
}

@Module({
  imports: [IdentityModule, TripsModule],
  controllers: [
    Chat,
    AiController,
    SyncController,
    HealthController,
    MetaController,
  ],
  providers: [Gateway, GenerationWorker],
})
export class AppModule {}
