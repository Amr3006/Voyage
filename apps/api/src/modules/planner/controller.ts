import {
  Controller,
  Get,
  Post,
  Delete,
  Patch,
  Req,
  Res,
  UseFilters,
  UseGuards,
} from "@nestjs/common";
import type { Request, Response } from "express";
import { z } from "zod";
import { Errors, Limits } from "../identity/identity";
import { Sessions } from "../identity/sessions";
import { invalid } from "../identity/security";
import { MutationService } from "../trips/mutations";
import { read } from "../trips/store";
import { filters, decodeCursor, encodeCursor } from "../trips/validation";
import { entries, type EntryCommand } from "./entries";
const lists = "checklists",
  items = lists + "/:parent/items";
@Controller("v1/trips/:trip")
@UseFilters(Errors)
@UseGuards(Limits)
export class Notebook {
  constructor(
    private sessions: Sessions,
    private mutations: MutationService,
  ) {}
  @Get(["notes", lists])
  list(@Req() r: Request) {
    return this.sessions.authorized(
      r.headers.authorization,
      async (db, user) => {
        const trip = z.uuid().parse(r.params.trip);
        await read(db, user, trip, "trip.read", true);
        const all = await entries(db, trip);
        const notes = /\/notes\/?$/i.test(r.path);
        const rows = notes
          ? all.note
              .filter((n) => !n.deletedAt)
              .sort(
                (a, b) =>
                  Number(b.pinned) - Number(a.pinned) ||
                  +b.updatedAt - +a.updatedAt,
              )
          : all.checklist
              .filter((c) => !c.deletedAt)
              .map((c) => {
                const items = all.checklist_item.filter(
                  (i) => !i.deletedAt && i.checklistId === c.id,
                );
                return {
                  ...c,
                  items,
                  progress: {
                    done: items.filter((i) => i.isChecked).length,
                    total: items.length,
                  },
                };
              });
        const { limit, cursor } = filters
          .pick({ limit: true, cursor: true })
          .parse(r.query);
        const scope = user + r.path,
          after = decodeCursor(cursor, scope);
        const start = after ? rows.findIndex((e) => e.id === after) + 1 : 0;
        if (after && !start) throw invalid();
        return {
          data: rows.slice(start, start + limit),
          page: {
            limit,
            nextCursor:
              start + limit < rows.length
                ? encodeCursor(rows[start + limit - 1].id, scope)
                : null,
          },
        };
      },
    );
  }
  @Post(["notes", lists, items]) create(
    @Req() r: Request,
    @Res() res: Response,
  ) {
    return this.write(r, res, "create");
  }
  @Patch(["notes/:id", items + "/:id"]) update(
    @Req() r: Request,
    @Res() res: Response,
  ) {
    return this.write(r, res, "update");
  }
  @Delete(["notes/:id", lists + "/:id", items + "/:id"]) remove(
    @Req() r: Request,
    @Res() res: Response,
  ) {
    return this.write(r, res, "delete");
  }
  async write(r: Request, res: Response, operation: string) {
    const kind = r.params.parent
      ? "checklist_item"
      : /\/notes(?:\/|$)/i.test(r.path)
        ? "note"
        : "checklist";
    const cmd: EntryCommand = {
      action: "entry",
      kind,
      operation,
      trip: z.uuid().parse(r.params.trip),
      parent: z.uuid().optional().parse(r.params.parent),
      entity: z.uuid().optional().parse(r.params.id),
      etag: r.get("If-Match"),
      key: r.get("Idempotency-Key"),
      body: r.body,
    };
    const value = await this.sessions.authorized(
      r.headers.authorization,
      (db, user) => this.mutations.apply(db, user, cmd),
    );
    if (operation === "delete") return res.status(204).end();
    res
      .set("ETag", '"' + value.version + '"')
      .status(operation === "create" ? 201 : 200)
      .json(value);
  }
}
