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
import {
  getExpense,
  listExpenses,
  ledgerBalances,
  type LedgerCommand,
} from "./ledger";
@Controller("v1/trips/:trip")
@UseFilters(Errors)
@UseGuards(Limits)
export class LedgerController {
  constructor(
    private sessions: Sessions,
    private mutations: MutationService,
  ) {}
  @Get("expenses") list(@Req() r: Request) {
    return this.sessions.authorized(r.headers.authorization, async (db, user) =>
      listExpenses(
        db,
        await read(
          db,
          user,
          z.uuid().parse(r.params.trip),
          "expense.read",
          true,
        ),
        r.query,
      ),
    );
  }
  @Get("balances") balances(@Req() r: Request) {
    return this.sessions.authorized(r.headers.authorization, async (db, user) =>
      ledgerBalances(
        db,
        await read(
          db,
          user,
          z.uuid().parse(r.params.trip),
          "expense.read",
          true,
        ),
      ),
    );
  }
  @Get("expenses/:id") async get(@Req() r: Request, @Res() res: Response) {
    const row = await this.sessions.authorized(
      r.headers.authorization,
      async (db, user) => {
        const trip = await read(
          db,
          user,
          z.uuid().parse(r.params.trip),
          "expense.read",
          true,
        );
        return getExpense(db, trip.id, z.uuid().parse(r.params.id));
      },
    );
    res.set("ETag", '"' + row.version + '"').json(row);
  }
  private async change(
    r: Request,
    res: Response,
    operation: LedgerCommand["operation"],
  ) {
    const result = await this.sessions.authorized(
      r.headers.authorization,
      (db, user) =>
        this.mutations.apply(db, user, {
          action: "expense",
          operation,
          id: z.uuid().parse(r.params.trip),
          entityId: r.params.id ? String(r.params.id) : undefined,
          body: operation === "restore" ? undefined : r.body,
          etag: r.get("If-Match"),
          key: r.get("Idempotency-Key"),
        }),
    );
    if (result.replay) res.set("Idempotency-Replayed", "true");
    if (!result.value) return res.status(204).end();
    res
      .set("ETag", '"' + result.value.version + '"')
      .status(result.status)
      .json(result.value);
  }
  @Post("expenses") create(@Req() r: Request, @Res() res: Response) {
    return this.change(r, res, "create");
  }
  @Patch("expenses/:id") update(@Req() r: Request, @Res() res: Response) {
    return this.change(r, res, "update");
  }
  @Delete("expenses/:id") remove(@Req() r: Request, @Res() res: Response) {
    return this.change(r, res, "delete");
  }
  @Post("expenses/:id/restore") restore(
    @Req() r: Request,
    @Res() res: Response,
  ) {
    return this.change(r, res, "restore");
  }
}
