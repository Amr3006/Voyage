import type { google } from "./google";
import { schedule, eraseDue } from "./privacy";
import { record } from "../../platform/changes";
import { setTimeout as delay } from "node:timers/promises";
import { Injectable } from "@nestjs/common";
import type { PoolClient } from "pg";
import { v7 } from "uuid";
import type { z } from "zod";
import { Database } from "./database";
import { queue } from "./mail";
import {
  access,
  checkPassword,
  digest,
  invalid,
  login,
  opaque,
  passwordHash,
  principal,
  Problem,
  profile,
  register,
  unauthorized,
} from "./security";

const fields = `id,email,email_verified_at IS NOT NULL AS "emailVerified",display_name AS "displayName",
 avatar_url AS "avatarUrl",locale,timezone,ARRAY(SELECT provider FROM auth_identities WHERE user_id=users.id) AS "linkedProviders",
 deletion_requested_at+interval '14 days' AS "deletionScheduledFor",
 password_hash IS NOT NULL AS "hasPassword",created_at AS "createdAt"`;
async function user(db: PoolClient, id: string) {
  const {
    rows: [row],
  } = await db.query(
    "SELECT " +
      fields +
      " FROM users WHERE id=$1 AND status IN ('active','pending_deletion') FOR NO KEY UPDATE",
    [id],
  );
  if (!row) throw unauthorized();
  return row;
}
async function revoke(db: PoolClient, id: string, sid?: string) {
  return db.query(
    "UPDATE refresh_tokens SET revoked_at=now() WHERE user_id=$1 AND ($2::uuid IS NULL OR family_id=$2) AND revoked_at IS NULL",
    [id, sid ?? null],
  );
}
async function issue(
  db: PoolClient,
  id: string,
  device: string,
  sid: string,
  isNewUser = false,
) {
  const refreshToken = opaque();
  const tokenId = v7();
  await db.query(
    `INSERT INTO refresh_tokens(id,user_id,device_id,family_id,token_hash,expires_at)
 VALUES($1,$2,$3,$4,$5,least(now()+interval '30 days',
 (SELECT min(issued_at) FROM refresh_tokens WHERE family_id=$4)+interval '180 days'))`,
    [tokenId, id, device, sid, digest(refreshToken)],
  );
  return {
    tokenId,
    body: {
      accessToken: await access(id, sid),
      refreshToken,
      expiresIn: 900,
      isNewUser,
      user: await user(db, id),
    },
  };
}

async function startSession(
  db: PoolClient,
  id: string,
  device: string,
  platform: string,
  creating: boolean,
) {
  const saved = await db.query(
    `INSERT INTO devices(id,user_id,platform,last_seen_at) VALUES($1,$2,$3,now())
 ON CONFLICT(id) DO UPDATE SET last_seen_at=now() WHERE devices.user_id=$2 AND devices.platform=$3`,
    [device, id, platform],
  );
  if (!saved.rowCount) throw invalid();
  return (await issue(db, id, device, v7(), creating)).body;
}

@Injectable()
export class Sessions {
  constructor(readonly database: Database) {}
  private timer?: NodeJS.Timeout;
  onModuleInit() {
    if (!process.env.DATABASE_URL) return;
    this.timer = setInterval(
      () =>
        this.database
          .transaction(eraseDue)
          .catch(() => console.error("Account retention unavailable")),
      3600000,
    );
    this.timer.unref();
  }
  onModuleDestroy() {
    clearInterval(this.timer);
  }
  deletion(header?: string, cancel = false) {
    return this.authorized(header, async (db, id) => {
      if (!cancel) return schedule(db, id);
      const updated = await db.query(
        "UPDATE users SET status='active',deletion_requested_at=NULL WHERE id=$1 AND status='pending_deletion' AND deletion_requested_at>clock_timestamp()-interval '14 days'",
        [id],
      );
      if (!updated.rowCount) throw new Problem("NOT_FOUND");
      return user(db, id);
    });
  }
  unlink(header?: string) {
    return this.authorized(header, async (db, id) => {
      if (!(await user(db, id)).hasPassword) throw new Problem("FORBIDDEN");
      await db.query(
        "DELETE FROM auth_identities WHERE provider='google' AND user_id=$1",
        [id],
      );
    });
  }
  async provider(
    identity: Awaited<ReturnType<typeof google>>,
    link?: { header?: string },
  ) {
    const { subject, email, platform, device } = identity;
    // Reserve only on successful exchange or link. The mail worker expires these buckets.
    async function consume(db: PoolClient) {
      const used = await db.query(
        "INSERT INTO identity_limits(bucket,hits,until_at) VALUES($1,1,now()+interval '11 minutes') ON CONFLICT DO NOTHING",
        [digest("google-nonce:" + identity.nonce)],
      );
      if (!used.rowCount) throw unauthorized();
    }
    async function attach(db: PoolClient, id: string) {
      const added = await db.query(
        "INSERT INTO auth_identities(user_id,provider,provider_user_id,email) VALUES($1,'google',$2,$3) ON CONFLICT DO NOTHING",
        [id, subject, email],
      );
      if (!added.rowCount) throw new Problem("EMAIL_TAKEN");
    }
    if (link)
      return this.authorized(link.header, async (db, id) => {
        await consume(db);
        const account = await user(db, id);
        if (!account.emailVerified || account.email.toLowerCase() !== email)
          throw new Problem("FORBIDDEN");
        await attach(db, id);
        return user(db, id);
      });
    return this.database.transaction(async (db) => {
      await consume(db);
      await db.query("SELECT pg_advisory_xact_lock(hashtextextended($1,0))", [
        "google:" + subject,
      ]);
      const existing = await db.query(
        "SELECT user_id FROM auth_identities WHERE provider='google' AND provider_user_id=$1",
        [subject],
      );
      const id = existing.rows[0]?.user_id ?? v7();
      if (existing.rowCount) {
        await user(db, id);
        if (
          !(
            await db.query(
              "SELECT 1 FROM auth_identities WHERE user_id=$1 AND provider='google' AND provider_user_id=$2",
              [id, subject],
            )
          ).rowCount
        )
          throw unauthorized();
      }
      if (!existing.rowCount) {
        const created = await db.query(
          "INSERT INTO users(id,email,email_verified_at,display_name) VALUES($1,$2,now(),'Traveller') ON CONFLICT(email) DO NOTHING",
          [id, email],
        );
        if (!created.rowCount) throw new Problem("LINK_REQUIRED");
        await attach(db, id);
      }
      return startSession(db, id, device ?? v7(), platform, !existing.rowCount);
    });
  }
  async authenticate(input: z.infer<typeof login> | z.infer<typeof register>) {
    const result = await this.database.transaction(async (db) => {
      const { email, password, platform } = input;
      const device = input.deviceId ?? v7();
      const creating = "displayName" in input;
      let id: string;
      if (creating) {
        id = v7();
        const inserted = await db.query(
          `INSERT INTO users (id,email,password_hash,display_name,locale)
 VALUES($1,$2,$3,$4,$5) ON CONFLICT(email) DO NOTHING`,
          [
            id,
            email,
            await passwordHash(email, password),
            input.displayName,
            input.locale,
          ],
        );
        if (!inserted.rowCount) throw new Problem("EMAIL_TAKEN");
        await queue(db, id, "email_verify");
      } else {
        // Serialize attempts for this address even when there is no account yet.
        await db.query("SELECT pg_advisory_xact_lock(hashtextextended($1,0))", [
          email,
        ]);
        const bucket = digest("failed:" + email);
        const {
          rows: [limit],
        } = await db.query(
          "SELECT hits,ceil(extract(epoch FROM until_at-now()))::int AS wait FROM identity_limits WHERE bucket=$1 AND until_at>now()",
          [bucket],
        );
        if (limit?.hits >= 5) throw new Problem("RATE_LIMITED", limit.wait);
        const {
          rows: [account],
        } = await db.query(
          "SELECT id,password_hash,status FROM users WHERE email=$1 FOR UPDATE",
          [email],
        );
        if (
          !(await checkPassword(account?.password_hash, password)) ||
          !["active", "pending_deletion"].includes(account?.status)
        ) {
          await db.query(
            `INSERT INTO identity_limits VALUES($1,1,now()+interval '15 minutes')
 ON CONFLICT(bucket) DO UPDATE SET hits=$2,until_at=now()+interval '15 minutes'`,
            [bucket, (limit?.hits ?? 0) + 1],
          );
          return { failedAttempts: (limit?.hits ?? 0) + 1 };
        }
        id = account.id;
        await db.query("DELETE FROM identity_limits WHERE bucket=$1", [bucket]);
      }
      return startSession(db, id, device, platform, creating);
    });
    if ("failedAttempts" in result) {
      // Back off after releasing the connection and account lock.
      await delay(50 * 2 ** (result.failedAttempts - 1));
      throw new Problem("INVALID_CREDENTIALS");
    }
    return result;
  }

  async rotate(value: string, web: boolean, logout: boolean, device?: string) {
    const result = await this.database.transaction(async (db) => {
      const key = digest(value);
      const {
        rows: [owner],
      } = await db.query(
        "SELECT user_id FROM refresh_tokens WHERE token_hash=$1",
        [key],
      );
      if (!owner) return null;
      await user(db, owner.user_id);
      const {
        rows: [r],
      } = await db.query(
        `SELECT r.*,d.platform,r.expires_at<=clock_timestamp() AS expired
 FROM refresh_tokens r JOIN devices d ON r.device_id=d.id WHERE token_hash=$1`,
        [key],
      );
      if (
        !r ||
        web !== (r.platform === "web") ||
        (device && device !== r.device_id)
      )
        return null;
      if (logout || r.rotated_at) {
        // Commit revocation before reporting replay to the client.
        await revoke(db, r.user_id, r.family_id);
        return null;
      }
      if (r.revoked_at || r.expired) return null;
      const next = await issue(db, r.user_id, r.device_id, r.family_id);
      await db.query(
        "UPDATE refresh_tokens SET rotated_at=now(),replaced_by=$1 WHERE id=$2",
        [next.tokenId, r.id],
      );
      return next.body;
    });
    if (!result && !logout) throw unauthorized();
    return result;
  }

  async authorized<T>(
    header: string | undefined,
    work: (db: PoolClient, id: string, sid: string) => Promise<T>,
  ) {
    const { sub, sid } = await principal(header);
    return this.database.transaction(async (db) => {
      await user(db, sub);
      const current = await db.query(
        "SELECT 1 FROM refresh_tokens WHERE user_id=$1 AND family_id=$2 AND revoked_at IS NULL AND rotated_at IS NULL AND expires_at>now()",
        [sub, sid],
      );
      if (!current.rowCount) throw unauthorized();
      return work(db, sub, sid);
    });
  }
  me(header?: string, patch?: z.infer<typeof profile>) {
    return this.authorized(header, async (db, id) => {
      if (patch) {
        const before = await user(db, id);
        await db.query(
          `UPDATE users SET display_name=coalesce($2,display_name),locale=coalesce($3,locale),
 timezone=CASE WHEN $4 THEN $5 ELSE timezone END,avatar_url=CASE WHEN $6 THEN $7 ELSE avatar_url END,updated_at=now() WHERE id=$1`,
          [
            id,
            patch.displayName,
            patch.locale,
            "timezone" in patch,
            patch.timezone,
            "avatarUrl" in patch,
            patch.avatarUrl,
          ],
        );
        const after = await user(db, id);
        if (
          before.displayName !== after.displayName ||
          before.avatarUrl !== after.avatarUrl
        ) {
          // Acquire trip locks in a stable order, then recheck active membership.
          const trips = await db.query(
            "SELECT t.id FROM trips t JOIN trip_members m ON t.id=m.trip_id WHERE m.user_id=$1 AND m.deleted_at IS NULL AND t.deleted_at IS NULL ORDER BY t.id FOR UPDATE OF t",
            [id],
          );
          for (const trip of trips.rows) {
            const member = await db.query(
              "UPDATE trip_members SET display_name=$3,version=version+1,updated_at=now() WHERE trip_id=$1 AND user_id=$2 AND deleted_at IS NULL RETURNING id",
              [trip.id, id, after.displayName],
            );
            if (member.rowCount)
              await record(
                db,
                trip.id,
                id,
                "member",
                member.rows[0].id,
                false,
                true,
              );
          }
        }
        return after;
      }
      return user(db, id);
    });
  }
  list(header?: string) {
    return this.authorized(header, async (db, id, sid) => ({
      data: (
        await db.query(
          `SELECT family_id AS id,platform,min(issued_at) AS "createdAt",max(issued_at) AS "lastUsedAt",family_id=$2 AS current
 FROM refresh_tokens r JOIN devices d ON d.id=r.device_id WHERE r.user_id=$1 AND revoked_at IS NULL
 GROUP BY family_id,platform HAVING bool_or(rotated_at IS NULL AND expires_at>now()) ORDER BY max(issued_at) DESC`,
          [id, sid],
        )
      ).rows,
    }));
  }
  remove(header?: string, sid?: string) {
    return this.authorized(header, async (db, id) => {
      const result = await revoke(db, id, sid);
      if (sid && !result.rowCount) throw new Problem("NOT_FOUND");
    });
  }
  resend(header?: string) {
    return this.authorized(header, async (db, id) => {
      if (!(await user(db, id)).emailVerified)
        await queue(db, id, "email_verify");
    });
  }
  forgot(email: string) {
    return this.database.transaction(async (db) => {
      const {
        rows: [account],
      } = await db.query(
        "SELECT id FROM users WHERE email=$1 AND status IN ('active','pending_deletion') FOR UPDATE",
        [email],
      );
      if (account) await queue(db, account.id, "password_reset");
    });
  }
  consume(value: string, password?: string) {
    return this.database.transaction(async (db) => {
      const purpose =
        password === undefined ? "email_verify" : "password_reset";
      const key = digest(value);
      const {
        rows: [owner],
      } = await db.query(
        "SELECT user_id FROM auth_tokens WHERE token_hash=$1 AND purpose=$2",
        [key, purpose],
      );
      if (!owner) throw invalid();
      const account = await user(db, owner.user_id);
      const consumed = await db.query(
        "UPDATE auth_tokens SET consumed_at=now() WHERE token_hash=$1 AND consumed_at IS NULL AND expires_at>clock_timestamp()",
        [key],
      );
      if (!consumed.rowCount) throw invalid();
      if (password !== undefined) {
        await db.query(
          "UPDATE users SET password_hash=$1,updated_at=now() WHERE id=$2",
          [await passwordHash(account.email, password), account.id],
        );
        await revoke(db, account.id);
        return;
      }
      await db.query(
        "UPDATE users SET email_verified_at=now(),updated_at=now() WHERE id=$1",
        [account.id],
      );
      return user(db, account.id);
    });
  }
}
