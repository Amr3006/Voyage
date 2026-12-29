import { useEffect, useRef, type FormEvent } from "react";
import { Brand } from "./brand";
import { Avatar } from "./avatar";
import { Postcard } from "./postcard";
import "./profile.css";

export type Traveller = {
  linkedProviders: string[];
  hasPassword: boolean;
  deletionScheduledFor?: string | null;
  id: string;
  displayName: string;
  email: string;
  emailVerified: boolean;
  timezone: string | null;
  locale: string;
  avatarUrl: string | null;
};

type ProfileProps = {
  account: Traveller;
  security: React.ReactNode;
  busy: boolean;
  notice: string;
  error: string;
  back: () => void;
  signOut: () => void;
  resend: () => void;
  submit: (event: FormEvent<HTMLFormElement>) => void;
};

export function Profile({
  account,
  security,
  busy,
  notice,
  error,
  back,
  signOut,
  resend,
  submit,
}: ProfileProps) {
  const heading = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    heading.current?.focus({ preventScroll: true });
    window.scrollTo(0, 0);
  }, []);
  return (
    <div className="workspace traveller">
      <header>
        <div className="bar">
          <Brand />
          <button onClick={back}>← My trips</button>
        </div>
      </header>
      <main className="profile-page">
        <div className="profile-cover">
          <Postcard variant={1} hero />
        </div>
        <div className="identity">
          <Avatar name={account.displayName} url={account.avatarUrl} />
          <div className="profile-nameplate">
            <h1 ref={heading} tabIndex={-1}>
              <small>Your profile</small>
              {account.displayName}
            </h1>
            <div className="profile-email">
              <span>{account.email}</span>
              {account.emailVerified ? (
                <span className="verified">
                  <span aria-hidden="true">✓ </span>Verified
                </span>
              ) : (
                <button onClick={resend} disabled={busy}>
                  Resend verification email
                </button>
              )}
            </div>
          </div>
        </div>
        <form onSubmit={submit} aria-label="Profile settings">
          <div
            className="profile-section"
            role="group"
            aria-labelledby="personal"
          >
            <div>
              <h2 id="personal">Personal details</h2>
              <p>Your name and photo appear on shared trips.</p>
            </div>
            <label>
              Display name
              <input
                name="displayName"
                autoComplete="name"
                defaultValue={account.displayName}
                required
                maxLength={80}
              />
            </label>
            <div className="profile-photo">
              <label htmlFor="avatar-url">Avatar URL</label>
              <input
                id="avatar-url"
                type="url"
                name="avatarUrl"
                pattern="https://.*"
                placeholder="https://example.com/avatar.jpg"
                defaultValue={account.avatarUrl || ""}
                aria-describedby="photo-help"
              />
              <span id="photo-help">
                Use an HTTPS link or leave blank for initials.
              </span>
            </div>
          </div>
          <div
            className="profile-section"
            role="group"
            aria-labelledby="regional"
          >
            <div>
              <h2 id="regional">Regional preferences</h2>
              <p>Each trip keeps its own time zone.</p>
            </div>
            <label>
              Locale
              <input
                name="locale"
                required
                placeholder="en"
                defaultValue={account.locale}
              />
            </label>
            <label>
              Time zone
              <input
                name="timezone"
                placeholder="Africa/Cairo"
                defaultValue={account.timezone || ""}
              />
            </label>
          </div>
          <div className="profile-controls">
            <button type="button" disabled={busy} onClick={signOut}>
              Sign out
            </button>
            {error && <p role="alert">{error}</p>}
            {notice && <p role="status">{notice}</p>}
            <button className="solid" disabled={busy}>
              {busy ? "Please wait…" : "Save changes"}
            </button>
          </div>
        </form>
        {security}
      </main>
    </div>
  );
}
