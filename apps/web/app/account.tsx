"use client";
import { useEffect, useState, type FormEvent } from "react";
import { Invitation } from "./invitation";
import { Atlas } from "./atlas";
import { Avatar } from "./avatar";
import { Brand } from "./brand";
import { Workspace } from "./workspace";
const modes = {
  login: [
    "Welcome back",
    "Sign in to continue planning your travels.",
    "Sign in",
  ],
  register: [
    "Create an account",
    "Keep your travel plans together.",
    "Create account",
  ],
  forgot: [
    "Forgot password?",
    "Enter your email to request a reset link.",
    "Send reset link",
  ],
  reset: [
    "Reset password",
    "Choose a new password for your account.",
    "Reset password",
  ],
  verify: [
    "Verify your email",
    "Confirm your email address to finish setting up Voyage.",
    "Verify email",
  ],
  profile: ["Your profile", "Manage your travel identity.", "Save changes"],
};
type Mode = keyof typeof modes;
type User = {
  id: string;
  displayName: string;
  email: string;
  emailVerified: boolean;
  timezone: string | null;
  locale: string;
  avatarUrl: string | null;
};
type Session = { accessToken: string; user: User };
async function request(
  path: string,
  data: object,
  access?: string,
  method = "POST",
) {
  const res = await fetch("/api/" + path, {
    method,
    headers: {
      "Content-Type": "application/json",
      "X-Voyage-CSRF": "1",
      ...(access ? { Authorization: "Bearer " + access } : {}),
    },
    body: JSON.stringify(data),
  });
  const value = await res.json().catch(() => null);
  if (!res.ok)
    throw new Error(value?.title || "Could not connect. Please try again.");
  return value;
}
async function refresh(): Promise<Session> {
  const run = () => request("auth/refresh", {});
  return navigator.locks
    ? navigator.locks.request("voyage-session", run)
    : run();
}
export default function Account({
  realtime,
  webOrigin,
}: {
  realtime: string;
  webOrigin: string;
}) {
  const [mode, setMode] = useState<Mode>("login"),
    [session, setSession] = useState<Session | null>(null),
    [busy, setBusy] = useState(true),
    [token, setToken] = useState(""),
    [error, setError] = useState(""),
    [notice, setNotice] = useState(""),
    [visible, setVisible] = useState(false);
  const [title, subtitle, label] = modes[mode];
  const account = session?.user;
  const [invite, setInvite] = useState("");
  const [profile, setProfile] = useState(false);
  function openProfile(value: boolean) {
    history.replaceState(null, "", value ? "/profile" : "/");
    setProfile(value);
    setNotice("");
    setError("");
  }
  function go(next: Mode, message = "") {
    setMode(next);
    setError("");
    setNotice(message);
    setVisible(false);
  }
  useEffect(() => {
    // Keep mail links, cookies and realtime on the trusted local origin.
    const local = new URL(location.href);
    if (local.hostname === "127.0.0.1") {
      local.hostname = "localhost";
      if (local.origin === webOrigin) {
        location.replace(local.href);
        return;
      }
    }
    const handleInvite = () => {
      const link = new URLSearchParams(location.hash.slice(1));
      if (link.has("invite")) {
        setInvite(link.get("invite") || "");
        setProfile(false);
        history.replaceState(null, "", "/");
      }
    };
    window.addEventListener("hashchange", handleInvite);
    const timer = setTimeout(async () => {
      const link = new URLSearchParams(location.hash.slice(1));
      handleInvite();
      const action = link.has("reset")
        ? "reset"
        : link.has("verify")
          ? "verify"
          : null;
      const page = location.pathname.slice(1);
      if (action) {
        setToken(link.get(action) || "");
        history.replaceState(null, "", "/");
        go(action);
      } else if (page === "register" || page === "forgot") {
        go(page);
      } else
        try {
          setSession(await refresh());
          setProfile(page === "profile");
          go("profile");
        } catch {
          go("login");
        }
      setBusy(false);
    }, 0);
    return () => {
      clearTimeout(timer);
      window.removeEventListener("hashchange", handleInvite);
    };
  }, [webOrigin]);
  const [renewal, renew] = useState(0);
  // Profile edits change the user object but do not extend JWT lifetime.
  const accessToken = session?.accessToken;
  const userId = session?.user.id;
  useEffect(() => {
    if (!accessToken) return;
    let active = true;
    const timer = setTimeout(
      async () => {
        try {
          const renewed = await refresh();
          if (active) renew(0);
          if (active) {
            if (renewed.user.id !== userId) {
              setSession(null);
              go("login", "The active account changed. Please sign in again.");
            } else setSession(renewed);
          }
        } catch {
          if (active) {
            setSession(null);
            go("login", "Please sign in again.");
          }
        }
      },
      renewal ? 0 : 14 * 60 * 1000,
    );
    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [accessToken, userId, renewal]);
  async function run(task: () => Promise<void>) {
    setBusy(true);
    setError("");
    setNotice("");
    try {
      await task();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Please try again.");
    } finally {
      setBusy(false);
    }
  }
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const fields = Object.fromEntries(new FormData(event.currentTarget));
    if (mode === "register" || mode === "reset") {
      const password = String(fields.password);
      if (
        [...password.replace(/ +/g, " ")].length < 12 ||
        [...password].length > 128
      ) {
        setError(
          "Use 12–128 characters. Repeated spaces count once for the minimum.",
        );
        return;
      }
    }
    void run(async () => {
      if (mode === "login" || mode === "register") {
        setSession(
          await request("auth/" + mode, { ...fields, platform: "web" }),
        );
        openProfile(false);
        go("profile");
      } else if (mode === "forgot") {
        await request("auth/password/forgot", fields);
        history.replaceState(null, "", "/");
        go(
          "login",
          "If the address is registered, a reset link is on its way.",
        );
      } else if (mode === "reset") {
        await request("auth/password/reset", {
          token,
          newPassword: fields.password,
        });
        history.replaceState(null, "", "/");
        setToken("");
        go("login", "Password updated. Sign in again.");
      } else if (mode === "verify") {
        await request("auth/verify-email", { token });
        setToken("");
        const current = await refresh().catch(() => null);
        setSession(current);
        if (current) openProfile(true);
        go(current ? "profile" : "login", "Email verified.");
      } else if (session) {
        const user = await request(
          "users/me",
          {
            ...fields,
            timezone: fields.timezone || null,
            avatarUrl: fields.avatarUrl || null,
          },
          session.accessToken,
          "PATCH",
        );
        setSession((current) =>
          current && current.user.id === user.id
            ? { ...current, user }
            : current,
        );
        setNotice("Profile saved.");
      }
    });
  }
  function change(next: Mode) {
    history.replaceState(
      null,
      "",
      next === "register" ? "/register" : next === "forgot" ? "/forgot" : "/",
    );
    go(next);
  }
  if (session && !profile)
    return (
      <Workspace
        userId={session.user.id}
        realtime={realtime}
        key={session.user.id}
        invite={invite}
        dismiss={() => setInvite("")}
        onExpired={() => renew(1)}
        token={session.accessToken}
        name={session.user.displayName}
        avatarUrl={session.user.avatarUrl}
        profile={() => openProfile(true)}
      />
    );
  return (
    <main>
      <section>
        <Brand />
        <div className="form">
          {session && (
            <button className="back" onClick={() => openProfile(false)}>
              ← My trips
            </button>
          )}
          {invite && !session && (
            <Invitation code={invite} close={() => setInvite("")} />
          )}
          <h1>{title}</h1>
          <p className={account ? "identity" : undefined}>
            {account && (
              <Avatar name={account.displayName} url={account.avatarUrl} />
            )}
            {account?.email || subtitle}
          </p>
          {error && <p role="alert">{error}</p>}
          {notice && <p role="status">{notice}</p>}
          <form key={mode} onSubmit={submit}>
            {(mode === "register" || mode === "profile") && (
              <label>
                Display name
                <input
                  name="displayName"
                  autoComplete="name"
                  defaultValue={account?.displayName}
                  required
                  maxLength={80}
                />
              </label>
            )}
            {mode === "profile" && (
              <>
                <label>
                  Avatar URL
                  <input
                    type="url"
                    name="avatarUrl"
                    pattern="https://.*"
                    placeholder="https://example.com/avatar.jpg"
                    defaultValue={account?.avatarUrl || ""}
                  />
                </label>
                <label>
                  Locale
                  <input
                    name="locale"
                    required
                    placeholder="en"
                    defaultValue={account?.locale}
                  />
                </label>
                <label>
                  Time zone
                  <input
                    name="timezone"
                    placeholder="Africa/Cairo"
                    defaultValue={account?.timezone || ""}
                  />
                </label>
              </>
            )}
            {["register", "login", "forgot"].includes(mode) && (
              <label>
                Email address
                <input
                  name="email"
                  type="email"
                  placeholder="you@example.com"
                  required
                  autoComplete="email"
                  maxLength={254}
                />
              </label>
            )}
            {["login", "register", "reset"].includes(mode) && (
              <div>
                <div className="row">
                  <label htmlFor="password">
                    {mode === "reset" ? "New password" : "Password"}
                  </label>
                  {mode === "login" && (
                    <button type="button" onClick={() => change("forgot")}>
                      Forgot password?
                    </button>
                  )}
                </div>
                <div className="password">
                  <input
                    name="password"
                    id="password"
                    type={visible ? "text" : "password"}
                    autoComplete={
                      mode === "login" ? "current-password" : "new-password"
                    }
                    required
                    minLength={mode === "login" ? 1 : 12}
                    maxLength={256}
                    placeholder="Enter your password"
                  />
                  <button
                    type="button"
                    aria-label={visible ? "Hide password" : "Show password"}
                    onClick={() => setVisible(!visible)}
                  >
                    <svg
                      width="21"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="1.6"
                    >
                      <path d="M2 12Q12-3 22 12Q12 27 2 12Z" />
                      <circle cx="12" cy="12" r="3" />
                      {visible && <path d="M3 3L21 21" />}
                    </svg>
                  </button>
                </div>
                {mode !== "login" && (
                  <p className="hint">
                    Use 12–128 characters. Repeated spaces count once for the
                    minimum. Avoid common passwords and the part of your email
                    before @.
                  </p>
                )}
              </div>
            )}
            <button className="primary" disabled={busy}>
              {busy ? "Please wait…" : label}
              <span aria-hidden="true">→</span>
            </button>
          </form>
          {session ? (
            <div className="actions">
              {!account?.emailVerified && (
                <button
                  disabled={busy}
                  onClick={() =>
                    run(async () => {
                      await request(
                        "auth/verify-email/resend",
                        {},
                        session.accessToken,
                      );
                      setNotice("Check your email for a verification link.");
                    })
                  }
                >
                  Resend verification email
                </button>
              )}
              <button
                disabled={busy}
                onClick={() =>
                  run(async () => {
                    await request("auth/logout", {});
                    setSession(null);
                    change("login");
                  })
                }
              >
                Sign out
              </button>
            </div>
          ) : (
            <div className="actions">
              {mode === "login" ? (
                <>
                  New to Voyage?{" "}
                  <button onClick={() => change("register")}>
                    Create an account
                  </button>
                </>
              ) : (
                <button onClick={() => change("login")}>Back to sign in</button>
              )}
            </div>
          )}
        </div>
      </section>
      <Atlas />
    </main>
  );
}
