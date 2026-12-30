import { Injectable } from "@nestjs/common";
import { createTransport } from "nodemailer";
import type { PoolClient } from "pg";
import { v7 } from "uuid";
import { Database } from "./database";
import { digest, mailToken } from "./security";

export async function queue(
  db: PoolClient,
  user: string,
  purpose: "email_verify" | "password_reset",
) {
  const id = v7();
  await db.query(
    "UPDATE auth_tokens SET consumed_at=now() WHERE user_id=$1 AND purpose=$2 AND consumed_at IS NULL",
    [user, purpose],
  );
  await db.query(
    `INSERT INTO auth_tokens(id,user_id,purpose,token_hash,expires_at)
 VALUES($1,$2,$3,$4,now()+$5*interval '1 hour')`,
    [
      id,
      user,
      purpose,
      digest(mailToken(id)),
      purpose === "email_verify" ? 24 : 1,
    ],
  );
}
export abstract class MailPort {
  abstract send(to: string, action: string, token: string): Promise<void>;
}
@Injectable()
export class Mailpit extends MailPort {
  async send(to: string, action: string, token: string) {
    const smtp = createTransport({
      host: process.env.SMTP_HOST || "127.0.0.1",
      port: Number(process.env.SMTP_PORT || 1025),
      connectionTimeout: 3000,
      socketTimeout: 5000,
      greetingTimeout: 3000,
    });
    const link = new URL(
      "/",
      process.env.WEB_ORIGIN || "http://localhost:3001",
    );
    link.hash = action + "=" + token;
    await smtp.sendMail({
      from: "Voyage <account@voyage.test>",
      to,
      subject:
        action === "invite"
          ? "Join a trip on Voyage"
          : action === "verify"
            ? "Verify your email"
            : "Reset your password",
      text: link.href,
    });
  }
}
@Injectable()
export class Delivery {
  constructor(
    private db: Database,
    private mail: MailPort,
  ) {}
  private inFlight?: Promise<void>;
  private timer?: NodeJS.Timeout;
  onModuleInit() {
    if (!process.env.DATABASE_URL) return;
    const tick = async () => {
      this.inFlight = this.deliver().catch(() => {
        console.error("Mail queue unavailable");
      });
      await this.inFlight;
      if (this.timer) this.timer = setTimeout(tick, 2000).unref();
    };
    this.timer = setTimeout(tick, 2000).unref();
  }
  onModuleDestroy() {
    clearTimeout(this.timer);
    this.timer = undefined;
    return this.inFlight;
  }
  async deliver() {
    await this.db.pool.query(
      "DELETE FROM identity_limits WHERE until_at<=now()",
    );
    const {
      rows: [job],
    } = await this.db.pool
      .query(`UPDATE auth_tokens SET retry_at=now()+interval '1 minute'
 WHERE id=(SELECT id FROM auth_tokens WHERE sent_at IS NULL AND consumed_at IS NULL AND expires_at>now()
 AND retry_at<=now() ORDER BY retry_at LIMIT 1 FOR UPDATE SKIP LOCKED)
 RETURNING id,purpose,(SELECT email FROM users WHERE id=auth_tokens.user_id) AS email`);
    if (!job) {
      const {
        rows: [invite],
      } = await this.db.pool
        .query(`UPDATE invitations SET retry_at=now()+interval '1 minute'
 WHERE id=(SELECT id FROM invitations WHERE status='pending' AND sent_at IS NULL AND expires_at>now()
 AND retry_at<=now() ORDER BY retry_at LIMIT 1 FOR UPDATE SKIP LOCKED) RETURNING id,email`);
      if (invite) {
        await this.mail.send(
          invite.email,
          "invite",
          mailToken("invite:" + invite.id),
        );
        await this.db.pool.query(
          "UPDATE invitations SET sent_at=now() WHERE id=$1",
          [invite.id],
        );
      }
      return;
    }
    await this.mail.send(
      job.email,
      job.purpose === "email_verify" ? "verify" : "reset",
      mailToken(job.id),
    );
    await this.db.pool.query(
      "UPDATE auth_tokens SET sent_at=now() WHERE id=$1",
      [job.id],
    );
  }
}
