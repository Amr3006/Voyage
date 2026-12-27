import type { NestExpressApplication } from "@nestjs/platform-express";
import type { Request, Response, NextFunction } from "express";
import { randomUUID } from "node:crypto";

// Oversized bodies fail before Nest controller filters and guards run.
export function configureBody(app: NestExpressApplication) {
  app.useBodyParser("json", { limit: "1mb" });
  app.use(
    (
      error: { type?: string },
      req: Request,
      res: Response,
      next: NextFunction,
    ) => {
      if (error.type !== "entity.too.large") return next(error);
      const requestId = randomUUID();
      const code =
        req.path === "/v1/sync/push" ? "BATCH_TOO_LARGE" : "PAYLOAD_TOO_LARGE";
      res
        .status(413)
        .set({ "Cache-Control": "no-store", "X-Request-Id": requestId })
        .type("application/problem+json")
        .send({
          status: 413,
          code,
          requestId,
          title: "Request too large.",
          type: "urn:voyage:" + code,
        });
    },
  );
}
