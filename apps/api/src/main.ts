import { configureBody } from "./platform/body";
import "reflect-metadata";
import { NestFactory } from "@nestjs/core";
import { AppModule } from "./app";

async function bootstrap() {
  const app =
    await NestFactory.create<
      import("@nestjs/platform-express").NestExpressApplication
    >(AppModule);
  configureBody(app);
  app.enableShutdownHooks();
  await app.listen(
    Number(process.env.PORT ?? 3000),
    process.env.API_BIND ?? "0.0.0.0",
  );
}

void bootstrap();
