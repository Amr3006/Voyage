import { Inbox } from "../notifications/inbox";
import { Notebook } from "../planner/controller";
import { Problem } from "../identity/security";
import { LedgerController } from "../ledger/controller";
import { PlannerController } from "../itinerary/controller";
import { GeoController, LocalCities, GeocodingProvider } from "../geo/geo";
import {
  Controller,
  Delete,
  Get,
  Headers,
  Module,
  Param,
  Patch,
  Post,
  Query,
  Req,
  Res,
  UseFilters,
  UseGuards,
} from "@nestjs/common";
import { Collaboration } from "./collaboration";
import { z } from "zod";
import type { Request, Response } from "express";
import { Errors, IdentityModule, Limits } from "../identity/identity";
import { Sessions } from "../identity/sessions";
import { MutationService, Retention } from "./mutations";
import { list, members, read, summary } from "./store";

@Controller("v1/fx")
@UseFilters(Errors)
@UseGuards(Limits)
class Rates {
  constructor(private sessions: Sessions) {}
  @Get("rates")
  quote(@Req() req: Request) {
    return this.sessions.authorized(req.headers.authorization, async (db) => {
      const unit = z
        .string()
        .refine((c) => Intl.supportedValuesOf("currency").includes(c));
      const { base, quote, date } = z
        .object({
          base: unit,
          quote: unit,
          date: z.iso.date().default(new Date().toISOString().slice(0, 10)),
        })
        .parse(req.query);
      const r = await db.query(
        "SELECT base,quote,rate_date::text AS date,rate::text,source FROM fx_rates WHERE base=$1 AND quote=$2 AND rate_date=$3",
        [base, quote, date],
      );
      if (!r.rowCount) throw new Problem("PROVIDER_UNAVAILABLE");
      return r.rows[0];
    });
  }
}
@Controller("v1/trips")
@UseFilters(Errors)
@UseGuards(Limits)
class TripsController {
  constructor(
    private sessions: Sessions,
    private mutations: MutationService,
  ) {}
  @Get()
  index(@Headers("authorization") auth: string, @Query() query: unknown) {
    return this.sessions.authorized(auth, (db, user) => list(db, user, query));
  }
  @Get(":id")
  async get(
    @Headers("authorization") auth: string,
    @Param("id") id: string,
    @Res({ passthrough: true }) res: Response,
  ) {
    const trip = await this.sessions.authorized(auth, (db, user) =>
      read(db, user, z.uuid().parse(id)),
    );
    res.set("ETag", '"' + trip.version + '"');
    return trip;
  }
  @Get(":id/summary")
  details(@Headers("authorization") auth: string, @Param("id") id: string) {
    return this.sessions.authorized(auth, (db, user) =>
      summary(db, user, z.uuid().parse(id)),
    );
  }
  @Get(":id/members")
  people(@Headers("authorization") auth: string, @Param("id") id: string) {
    return this.sessions.authorized(auth, (db, user) =>
      members(db, user, z.uuid().parse(id)),
    );
  }
  private async apply(
    req: Request,
    res: Response,
    action: "create" | "update" | "delete" | "archive" | "unarchive",
  ) {
    const result = await this.sessions.authorized(
      req.headers.authorization,
      (db, user) =>
        this.mutations.apply(
          db,
          user,
          action === "create"
            ? { action, body: req.body, key: req.get("Idempotency-Key") }
            : {
                action,
                id: String(req.params.id),
                etag: req.get("If-Match"),
                body: req.body,
                undo: req.get("X-Voyage-Undo-Dates") === "1",
              },
        ),
    );
    if (result.replay) res.set("Idempotency-Replayed", "true");
    if (result.moved) res.set("X-Voyage-Moved", String(result.moved));
    if (!result.trip) return res.status(204).end();
    res.set("ETag", '"' + result.trip.version + '"');
    res.status(result.status).json(result.trip);
  }
  @Post() create(@Req() req: Request, @Res() res: Response) {
    return this.apply(req, res, "create");
  }
  @Patch(":id") update(@Req() req: Request, @Res() res: Response) {
    return this.apply(req, res, "update");
  }
  @Delete(":id") remove(@Req() req: Request, @Res() res: Response) {
    return this.apply(req, res, "delete");
  }
  @Post(":id/archive") archive(@Req() req: Request, @Res() res: Response) {
    return this.apply(req, res, "archive");
  }
  @Post(":id/unarchive") restore(@Req() req: Request, @Res() res: Response) {
    return this.apply(req, res, "unarchive");
  }
}
@Module({
  imports: [IdentityModule],
  exports: [MutationService],
  controllers: [
    Rates,
    Notebook,
    Inbox,
    TripsController,
    Collaboration,
    LedgerController,
    PlannerController,
    GeoController,
  ],
  providers: [
    { provide: GeocodingProvider, useClass: LocalCities },
    MutationService,
    Retention,
  ],
})
export class TripsModule {}
