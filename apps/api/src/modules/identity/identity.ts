import { google } from "./google";
import {
  ArgumentsHost,
  Body,
  Catch,
  Controller,
  Delete,
  Get,
  Headers,
  HttpCode,
  Module,
  Param,
  Patch,
  Post,
  Req,
  Res,
  UseFilters,
  UseGuards,
  Injectable,
  type ExecutionContext,
} from "@nestjs/common";
import { randomUUID } from "node:crypto";
import type { Request, Response } from "express";
import { z } from "zod";
import { Database } from "./database";
import {
  email,
  invalid,
  login,
  Problem,
  profile,
  register,
  token,
  unauthorized,
} from "./security";
import { Sessions } from "./sessions";
import { Delivery, Mailpit, MailPort } from "./mail";

function unavailable(error: unknown) {
  if (!(error instanceof Error)) return false;
  const code = "code" in error ? String(error.code) : "";
  return (
    /^(08[0-9A-Z]{3}|57P0[123]|53300|ECONNREFUSED|ECONNRESET|ETIMEDOUT|EHOSTUNREACH|ENETUNREACH|ENOTFOUND|EAI_AGAIN)$/.test(
      code,
    ) ||
    /^(Connection terminated unexpectedly|Connection terminated due to connection timeout|timeout exceeded when trying to connect)$/.test(
      error.message,
    )
  );
}

@Catch()
export class Errors {
  catch(error: unknown, host: ArgumentsHost) {
    const res = host.switchToHttp().getResponse<Response>();
    const problem =
      error instanceof Problem
        ? error
        : error instanceof z.ZodError
          ? invalid()
          : unavailable(error)
            ? new Problem("SERVICE_UNAVAILABLE", 30)
            : new Problem("INTERNAL");
    if (problem.retry) res.set("Retry-After", String(problem.retry));
    res
      .status(problem.status)
      .type("application/problem+json")
      .send({
        type: "urn:voyage:" + problem.code,
        title: problem.message,
        status: problem.status,
        code: problem.code,
        requestId: res.get("X-Request-Id"),
        current: problem.current,
        retryAfterSeconds: problem.retry,
        errors:
          error instanceof z.ZodError
            ? error.issues.map((issue) => ({
                path: "/" + issue.path.join("/"),
                code: issue.code,
                message: "Invalid value.",
              }))
            : undefined,
      });
  }
}
@Injectable()
export class Limits {
  constructor(private database: Database) {}
  async canActivate(context: ExecutionContext) {
    const http = context.switchToHttp();
    const req = http.getRequest<Request>(),
      res = http.getResponse<Response>();
    const requestId = randomUUID();
    res.set({ "Cache-Control": "no-store", "X-Request-Id": requestId });
    const start = Date.now(),
      operation = context.getHandler().name;
    res.once("finish", () =>
      console.info(
        JSON.stringify({
          requestId,
          operation,
          status: res.statusCode,
          durationMs: Date.now() - start,
        }),
      ),
    );
    if (!process.env.DATABASE_URL) throw new Problem("SERVICE_UNAVAILABLE", 30);
    const ip = req.ip;
    await this.database.limit("ip:" + ip, 300, 60, res);
    if (operation === "preview")
      await this.database.limit("preview:" + ip, 30, 60, res);
    if (req.path.startsWith("/v1/auth/")) {
      const account =
        email.safeParse(req.body?.email).data ??
        req.headers.authorization ??
        "anonymous";
      await this.database.limit(
        [operation, ip, account].join(":"),
        10,
        60,
        res,
      );
    }
    return true;
  }
}
const cookieOptions = {
  httpOnly: true,
  secure: true,
  sameSite: "lax" as const,
  path: "/api/auth",
};
function respond(
  res: Response,
  web: boolean,
  body: Awaited<ReturnType<Sessions["authenticate"]>>,
) {
  if (!web) return body;
  const { refreshToken, ...rest } = body;
  res.cookie("voyage", refreshToken, {
    ...cookieOptions,
    maxAge: 30 * 86400000,
  });
  return rest;
}
function refreshInput(req: Request, logout = false) {
  const shape = z.strictObject({
    refreshToken: z.string().max(128).optional(),
    ...(!logout && { deviceId: z.uuid().optional() }),
  });
  const input = shape.parse(req.body ?? {});
  const cookie = req.headers.cookie?.match(/(?:^|;\s*)voyage=([\w-]+)/)?.[1];
  if (cookie) {
    if (
      input.refreshToken ||
      req.headers.origin !==
        (process.env.WEB_ORIGIN || "http://localhost:3001") ||
      req.headers["x-voyage-csrf"] !== "1"
    )
      throw new Problem("FORBIDDEN");
    return { value: cookie, web: true };
  }
  if (!input.refreshToken) throw logout ? invalid() : unauthorized();
  return {
    value: input.refreshToken,
    web: false,
    device: typeof input.deviceId === "string" ? input.deviceId : undefined,
  };
}

@Controller("v1")
@UseFilters(Errors)
@UseGuards(Limits)
class IdentityController {
  constructor(private sessions: Sessions) {}
  @Post("auth/oauth/google")
  @HttpCode(200)
  async exchangeGoogle(
    @Body() raw: unknown,
    @Res({ passthrough: true }) res: Response,
  ) {
    const identity = await google(raw);
    return respond(
      res,
      identity.platform === "web",
      await this.sessions.provider(identity),
    );
  }
  @Post("auth/oauth/google/link")
  @HttpCode(200)
  async linkGoogle(
    @Body() raw: unknown,
    @Headers("authorization") header?: string,
  ) {
    return this.sessions.provider(await google(raw), { header });
  }
  @Delete("auth/identities/google")
  @HttpCode(204)
  unlinkGoogle(@Headers("authorization") header?: string) {
    return this.sessions.unlink(header);
  }
  @Post("users/me/deletion")
  @HttpCode(202)
  requestDeletion(@Headers("authorization") header?: string) {
    return this.sessions.deletion(header);
  }
  @Delete("users/me/deletion")
  cancelDeletion(@Headers("authorization") header?: string) {
    return this.sessions.deletion(header, true);
  }
  @Post("auth/register")
  async register(
    @Body() raw: unknown,
    @Res({ passthrough: true }) res: Response,
  ) {
    const input = register.parse(raw);
    return respond(
      res,
      input.platform === "web",
      await this.sessions.authenticate(input),
    );
  }
  @Post("auth/login")
  @HttpCode(200)
  async login(@Body() raw: unknown, @Res({ passthrough: true }) res: Response) {
    const input = login.parse(raw);
    return respond(
      res,
      input.platform === "web",
      await this.sessions.authenticate(input),
    );
  }
  @Post("auth/refresh")
  @HttpCode(200)
  async refresh(
    @Req() req: Request,
    @Res({ passthrough: true }) res: Response,
  ) {
    const { value, web, device } = refreshInput(req);
    const result = await this.sessions.rotate(value, web, false, device);
    if (!result) throw unauthorized();
    return respond(res, web, result);
  }
  @Post("auth/logout")
  @HttpCode(204)
  async logout(@Req() req: Request, @Res({ passthrough: true }) res: Response) {
    const { value, web } = refreshInput(req, true);
    await this.sessions.rotate(value, web, true);
    if (web) res.clearCookie("voyage", cookieOptions);
  }
  @Post("auth/logout-all")
  @HttpCode(204)
  async all(
    @Headers("authorization") header: string,
    @Res({ passthrough: true }) res: Response,
  ) {
    await this.sessions.remove(header);
    res.clearCookie("voyage", cookieOptions);
  }
  @Get("auth/sessions")
  list(@Headers("authorization") header: string) {
    return this.sessions.list(header);
  }
  @Delete("auth/sessions/:sessionId")
  @HttpCode(204)
  remove(
    @Headers("authorization") header: string,
    @Param("sessionId") id: string,
  ) {
    return this.sessions.remove(header, z.uuid().parse(id));
  }
  @Post("auth/verify-email")
  @HttpCode(200)
  verify(@Body() raw: unknown) {
    return this.sessions.consume(z.strictObject({ token }).parse(raw).token);
  }
  @Post("auth/verify-email/resend")
  @HttpCode(202)
  resend(@Headers("authorization") header: string) {
    return this.sessions.resend(header);
  }
  @Post("auth/password/forgot")
  @HttpCode(202)
  forgot(@Body() raw: unknown) {
    return this.sessions.forgot(z.strictObject({ email }).parse(raw).email);
  }
  @Post("auth/password/reset")
  @HttpCode(204)
  reset(@Body() raw: unknown) {
    const input = z
      .strictObject({ token, newPassword: z.string().max(256) })
      .parse(raw);
    return this.sessions.consume(input.token, input.newPassword);
  }
  @Get("users/me")
  me(@Headers("authorization") header: string) {
    return this.sessions.me(header);
  }
  @Patch("users/me")
  update(@Headers("authorization") header: string, @Body() raw: unknown) {
    return this.sessions.me(header, profile.parse(raw));
  }
}

@Module({
  controllers: [IdentityController],
  exports: [Sessions, Limits, Database],
  providers: [
    Database,
    Sessions,
    Limits,
    Delivery,
    { provide: MailPort, useClass: Mailpit },
  ],
})
export class IdentityModule {}
