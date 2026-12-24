import {
  Controller,
  Get,
  Post,
  Patch,
  Delete,
  Req,
  Res,
  UseFilters,
  UseGuards,
} from "@nestjs/common";
import type { Request, Response } from "express";
import { z } from "zod";
import { Errors, Limits } from "../identity/identity";
import { Sessions } from "../identity/sessions";
import { MutationService } from "../trips/mutations";
import { read } from "../trips/store";
import { listItems, listPlaces, getItem, type PlanCommand } from "./planner";

@Controller("v1/trips/:trip")
@UseFilters(Errors)
@UseGuards(Limits)
export class PlannerController {
  constructor(
    private sessions: Sessions,
    private mutations: MutationService,
  ) {}
  @Get("itinerary-items")
  items(@Req() r: Request) {
    return this.sessions.authorized(r.headers.authorization, async (db, user) =>
      listItems(
        db,
        await read(db, user, z.uuid().parse(r.params.trip), "trip.read", true),
        r.query,
      ),
    );
  }
  @Get("places")
  places(@Req() r: Request) {
    return this.sessions.authorized(r.headers.authorization, async (db, user) =>
      listPlaces(
        db,
        await read(db, user, z.uuid().parse(r.params.trip), "trip.read", true),
        r.query,
      ),
    );
  }
  @Get("itinerary-items/:id")
  async item(@Req() r: Request, @Res({ passthrough: true }) res: Response) {
    const item = await this.sessions.authorized(
      r.headers.authorization,
      async (db, user) => {
        const trip = await read(
          db,
          user,
          z.uuid().parse(r.params.trip),
          "trip.read",
          true,
        );
        return getItem(db, trip.id, z.uuid().parse(r.params.id));
      },
    );
    res.set("ETag", '"' + item.version + '"');
    return item;
  }
  private async change(
    r: Request,
    res: Response,
    action: PlanCommand["action"] | "place",
  ) {
    const result = await this.sessions.authorized(
      r.headers.authorization,
      (db, user) =>
        this.mutations.apply(db, user, {
          action: "plan",
          id: z.uuid().parse(r.params.trip),
          operation: action,
          key: r.get("Idempotency-Key"),
          body: r.body,
          itemId: r.params.id ? String(r.params.id) : undefined,
          etag: r.get("If-Match"),
        }),
    );
    if (result.replay) res.set("Idempotency-Replayed", "true");
    if (!result.value) return res.status(204).end();
    res.set("ETag", '"' + result.value.version + '"');
    res.status(result.status).json(result.value);
  }
  @Post("places") save(@Req() r: Request, @Res() res: Response) {
    return this.change(r, res, "place");
  }
  @Post("itinerary-items") add(@Req() r: Request, @Res() res: Response) {
    return this.change(r, res, "add");
  }
  @Patch("itinerary-items/:id") edit(@Req() r: Request, @Res() res: Response) {
    return this.change(r, res, "edit");
  }
  @Post("itinerary-items/:id/move") move(
    @Req() r: Request,
    @Res() res: Response,
  ) {
    return this.change(r, res, "move");
  }
  @Post("itinerary-items/:id/restore") restore(
    @Req() r: Request,
    @Res() res: Response,
  ) {
    return this.change(r, res, "restore");
  }
  @Delete("itinerary-items/:id") remove(
    @Req() r: Request,
    @Res() res: Response,
  ) {
    return this.change(r, res, "remove");
  }
}
