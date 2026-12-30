import { ExpiredAccess } from "../identity/security";
import { Injectable } from "@nestjs/common";
import { HttpAdapterHost } from "@nestjs/core";
import { Server, type Socket } from "socket.io";
import { decodeJwt } from "jose";
import { z } from "zod";
import { Sessions } from "../identity/sessions";
import { Database } from "../identity/database";

const auth = z.strictObject({
  token: z.string().max(4096),
  deviceId: z.uuid(),
});
const room = z.strictObject({ tripId: z.uuid().toLowerCase() });
const unavailable = { ok: false, code: "NOT_FOUND" };
const membership = `SELECT t.change_seq,m.id,m.role FROM trips t JOIN trip_members m ON t.id=m.trip_id WHERE t.id=$1 AND m.user_id=$2 AND t.deleted_at IS NULL AND m.deleted_at IS NULL`;

@Injectable()
export class Gateway {
  constructor(
    private host: HttpAdapterHost,
    private sessions: Sessions,
    private db: Database,
  ) {}
  private server?: Server;
  private timer?: NodeJS.Timeout;
  private devices = new Map<string, Socket>();
  onApplicationBootstrap() {
    if (!process.env.DATABASE_URL) return;
    const origin = process.env.WEB_ORIGIN || "http://localhost:3001";
    this.server = new Server(this.host.httpAdapter.getHttpServer(), {
      cors: { origin },
      allowRequest: (req, done) =>
        done(null, !req.headers.origin || req.headers.origin === origin),
      maxHttpBufferSize: 8192,
    });
    const ns = this.server.of("/realtime");
    ns.use(async (s, next) => {
      try {
        const input = auth.parse(s.handshake.auth);
        await this.authenticate(s, input.token);
        s.data.device = s.data.user + ":" + input.deviceId;
        next();
      } catch (error) {
        next(
          Object.assign(new Error("Authentication failed"), {
            data: {
              code:
                error instanceof ExpiredAccess
                  ? "TOKEN_EXPIRED"
                  : "UNAUTHENTICATED",
            },
          }),
        );
      }
    });
    ns.on("connection", (s) => this.connect(s));
    const tick = async () => {
      try {
        await this.relay();
      } catch {
        console.error("Change relay unavailable");
      }
      if (this.timer) this.timer = setTimeout(tick, 250).unref();
    };
    this.timer = setTimeout(tick, 250).unref();
  }
  onModuleDestroy() {
    clearTimeout(this.timer);
    this.timer = undefined;
    this.server?.disconnectSockets(true);
  }
  private async authenticate(s: Socket, token: string) {
    const { user, sid } = await this.sessions.authorized(
      "Bearer " + token,
      async (_db, id, sid) => ({ user: id, sid }),
    );
    if (s.data.user && user !== s.data.user) throw Error();
    s.data.user = user;
    s.data.sid = sid;
    s.data.token = token;
    clearTimeout(s.data.expiry);
    s.data.expiry = setTimeout(
      () => s.disconnect(true),
      Number(decodeJwt(token).exp) * 1000 + 30000 - Date.now(),
    ).unref();
  }
  private connect(s: Socket) {
    const { user, device } = s.data;
    this.devices.get(device)?.disconnect(true);
    this.devices.set(device, s);
    const joinedAt = new Map<string, number>();
    s.data.joinedAt = joinedAt;
    s.join("user:" + user);
    s.on("disconnect", () => {
      clearTimeout(s.data.expiry);
      if (this.devices.get(device) === s) this.devices.delete(device);
    });
    let start = Date.now(),
      hits = 0;
    s.use((_, next) => {
      if (Date.now() - start >= 1000) {
        hits = 0;
        start = Date.now();
      }
      if (++hits > 30) {
        s.emit("error", { code: "RATE_LIMITED", message: "Too many events." });
        return;
      }
      next();
    });
    s.on("trip:join", async (raw, ack) => {
      if (typeof ack !== "function") return;
      const input = room.safeParse(raw);
      if (!input.success) return ack(unavailable);
      const { tripId } = input.data;
      try {
        const result = await this.sessions.authorized(
          "Bearer " + s.data.token,
          async (db, id) => {
            const member = (
              await db.query(membership + " FOR SHARE OF t", [tripId, id])
            ).rows[0];
            if (
              !member ||
              !s.connected ||
              (!s.rooms.has("trip:" + tripId) && s.rooms.size >= 22)
            )
              return unavailable;
            joinedAt.set(tripId, Number(member.change_seq));
            await s.join("trip:" + tripId);
            return { ok: true, presence: [], seq: Number(member.change_seq) };
          },
        );
        ack(result);
      } catch {
        ack(unavailable);
      }
    });
    s.on("trip:leave", (raw, ack) => {
      const input = room.safeParse(raw);
      if (input.success) {
        joinedAt.delete(input.data.tripId);
        s.leave("trip:" + input.data.tripId);
      }
      if (typeof ack === "function") ack({ ok: input.success });
    });
    s.on("auth:refresh", async (raw, ack) => {
      try {
        await this.authenticate(
          s,
          auth.omit({ deviceId: true }).parse(raw).token,
        );
        for (const name of s.rooms)
          if (
            name.startsWith("trip:") &&
            !(await this.db.pool.query(membership, [name.slice(5), user]))
              .rowCount
          )
            this.revoke(s, name.slice(5));
        if (typeof ack === "function") ack({ ok: true });
      } catch {
        s.disconnect(true);
      }
    });
  }
  private revoke(s: Socket, tripId: string) {
    s.data.joinedAt.delete(tripId);
    s.leave("trip:" + tripId);
    s.emit("access.revoked", { tripId });
  }
  private async relay() {
    const ns = this.server!.of("/realtime");
    await this.db.transaction(async (db) => {
      const hints = await db.query(
        "SELECT id FROM outbox_events WHERE processed_at IS NULL AND event_type='notification.new' ORDER BY id LIMIT 500 FOR UPDATE SKIP LOCKED",
      );
      if (hints.rowCount) {
        const ids = hints.rows.map((h) => h.id);
        const events = await db.query(
          `SELECT n.payload->>'proposalId' AS pid,n.id,n.type,n.trip_id AS "tripId",n.created_at AS "createdAt",n.user_id,r.family_id FROM notifications n JOIN refresh_tokens r ON r.user_id=n.user_id AND r.revoked_at IS NULL AND r.rotated_at IS NULL AND r.expires_at>now() WHERE n.event_id=ANY($1::bigint[])`,
          [ids],
        );
        for (const { user_id, family_id, pid, ...hint } of events.rows)
          for (const socket of ns.sockets.values())
            if (socket.data.user === user_id && socket.data.sid === family_id) {
              socket.emit("notification.new", hint);
              if (pid && hint.type === "ai_proposal_ready")
                socket.emit("ai.proposal.ready", {
                  tripId: hint.tripId,
                  proposalId: pid,
                  status: "pending",
                });
            }
        await db.query(
          "UPDATE outbox_events SET processed_at=now() WHERE id=ANY($1::bigint[])",
          [ids],
        );
      }
      const { rows } = await db.query(
        "SELECT id,aggregate_id,payload FROM outbox_events WHERE processed_at IS NULL AND event_type='trip.changed' ORDER BY id LIMIT 500 FOR UPDATE SKIP LOCKED",
      );
      if (!rows.length) return;
      for (const tripId of new Set(rows.map((r) => r.aggregate_id))) {
        const name = "trip:" + tripId;
        if (!ns.adapter.rooms.has(name)) continue;
        const events = rows
          .filter((r) => r.aggregate_id === tripId)
          .map((r) => r.payload);
        const active = (
          await db.query(
            `SELECT m.user_id,m.id,m.version,ARRAY(SELECT r.family_id FROM refresh_tokens r WHERE r.user_id=m.user_id AND r.revoked_at IS NULL AND r.rotated_at IS NULL AND r.expires_at>now()) AS sessions FROM trips t JOIN trip_members m ON m.trip_id=t.id WHERE t.id=$1 AND t.deleted_at IS NULL AND m.deleted_at IS NULL FOR SHARE OF t`,
            [tripId],
          )
        ).rows;
        for (const s of ns.sockets.values()) {
          if (!s.rooms.has(name)) continue;
          const member = active.find((m) => m.user_id === s.data.user);
          if (!member) {
            this.revoke(s, tripId);
            continue;
          }
          if (!member.sessions.includes(s.data.sid)) {
            s.disconnect(true);
            continue;
          }
          for (const e of events)
            if (e.payment?.recipient === member.id)
              s.emit("settlement.changed", {
                tripId,
                id: e.entity,
                status: e.payment.status,
              });
          for (const event of events)
            if (event.type === "member" && !event.profile) {
              const target = active.find((m) => m.id === event.entity);
              s.emit("member.changed", {
                tripId,
                memberId: event.entity,
                change:
                  event.op === "delete"
                    ? "removed"
                    : target?.version === 1
                      ? "joined"
                      : "role_changed",
              });
              // A delayed role hint must not evict a newer authorized join.
              if (
                member.id === event.entity &&
                member.version > 1 &&
                Number(event.seq) > s.data.joinedAt.get(tripId)
              ) {
                s.data.joinedAt.delete(tripId);
                s.leave(name);
              }
            }
          s.emit("trip.changed", {
            tripId,
            seq: Math.max(...events.map((e) => Number(e.seq))),
          });
        }
      }
      await db.query(
        "UPDATE outbox_events SET processed_at=now() WHERE id=ANY($1::bigint[])",
        [rows.map((r) => r.id)],
      );
    });
  }
}
