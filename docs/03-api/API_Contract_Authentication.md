# API Contract — Authentication

> **Status:** R1 implemented locally in S1. Later releases proposed · **Contract:** `openapi.yaml` · Release indicates earliest use. Apply the SRS §1.4 feature limits on shared operations · **Conventions:** see [API_Standards.md](API_Standards.md).

Base URL: `/v1`. Authentication: `Authorization: Bearer <access token>` unless marked *public*. Errors are `application/problem+json` ([Problem](API_Standards.md#9-error-catalogue)). Minimum access levels: **public** (no token), **user** (authenticated), **viewer / editor / owner** (active trip membership with at least that role).

All S1 operations return `503 SERVICE_UNAVAILABLE` with `Retry-After` when identity storage is unreachable.

## Operations summary

| operationId | Method | Path | Min access | Release |
|---|---|---|---|---|
| [`register`](#register) | POST | `/v1/auth/register` | public | R1 |
| [`login`](#login) | POST | `/v1/auth/login` | public | R1 |
| [`oauthExchange`](#oauthexchange) | POST | `/v1/auth/oauth/{provider}` | public | R3 |
| [`oauthLink`](#oauthlink) | POST | `/v1/auth/oauth/{provider}/link` | user | R3 |
| [`oauthUnlink`](#oauthunlink) | DELETE | `/v1/auth/identities/{provider}` | user | R3 |
| [`refresh`](#refresh) | POST | `/v1/auth/refresh` | public | R1 |
| [`logout`](#logout) | POST | `/v1/auth/logout` | public | R1 |
| [`logoutAll`](#logoutall) | POST | `/v1/auth/logout-all` | user | R1 |
| [`verifyEmail`](#verifyemail) | POST | `/v1/auth/verify-email` | public | R1 |
| [`resendVerification`](#resendverification) | POST | `/v1/auth/verify-email/resend` | user | R1 |
| [`forgotPassword`](#forgotpassword) | POST | `/v1/auth/password/forgot` | public | R1 |
| [`resetPassword`](#resetpassword) | POST | `/v1/auth/password/reset` | public | R1 |
| [`changePassword`](#changepassword) | POST | `/v1/auth/password/change` | user | R4+ |
| [`listSessions`](#listsessions) | GET | `/v1/auth/sessions` | user | R1 |
| [`revokeSession`](#revokesession) | DELETE | `/v1/auth/sessions/{sessionId}` | user | R1 |

## register

**POST `/v1/auth/register`** — Register with email and password

Access: **public** · Success: **201** · Release: R1

Sends a verification email. The account may sign in immediately but cannot accept email-bound invitations until verified.

**Request body:** [RegisterRequest](#schema-registerrequest)

```json
{
  "email": "amr@example.com",
  "password": "correct horse battery staple",
  "displayName": "Amr",
  "locale": "en",
  "deviceId": "018f3c2a-0000-7000-8000-000000000181",
  "platform": "ios"
}
```

**Response 201:** [AuthResponse](#schema-authresponse)

```json
{
  "accessToken": "eyJhbGciOiJFZERTQSJ9...",
  "expiresIn": 900,
  "refreshToken": "rt_9f2c...",
  "user": {
    "id": "018f3c2a-0000-7000-8000-0000000000a1",
    "email": "amr@example.com",
    "emailVerified": true,
    "displayName": "Amr",
    "avatarUrl": null,
    "locale": "en",
    "timezone": "Africa/Cairo",
    "linkedProviders": [
      "google"
    ],
    "hasPassword": true,
    "createdAt": "2027-01-05T09:12:44Z"
  },
  "isNewUser": true
}
```

**Errors**

| Code | HTTP | When |
|---|---|---|
| `EMAIL_TAKEN` | 409 | An account with this email exists. |
| `VALIDATION_FAILED` | 422 | Request body, query or path failed schema or business-rule validation; see errors[]. |
| `RATE_LIMITED` | 429 | Rate limit exceeded; honour Retry-After. |

**Validation highlights:** `email`: Valid, <= 254 chars, normalised to lower case; `password`: 12-128 chars (consecutive spaces count once for the minimum); not in top-10k common list; no composition rules; `displayName`: 1-80 chars; `locale`: BCP 47, default en; `deviceId`: Client-generated; required for mobile

## login

**POST `/v1/auth/login`** — Sign in with email and password

Access: **public** · Success: **200** · Release: R1

Progressive throttling per account+IP; identical response for unknown email and wrong password; constant-time hash comparison.

**Request body:** [LoginRequest](#schema-loginrequest)

```json
{
  "email": "amr@example.com",
  "password": "correct horse battery staple",
  "deviceId": "018f3c2a-0000-7000-8000-000000000181",
  "platform": "ios"
}
```

**Response 200:** [AuthResponse](#schema-authresponse)

```json
{
  "accessToken": "eyJhbGciOiJFZERTQSJ9...",
  "expiresIn": 900,
  "refreshToken": "rt_9f2c...",
  "user": {
    "id": "018f3c2a-0000-7000-8000-0000000000a1",
    "email": "amr@example.com",
    "emailVerified": true,
    "displayName": "Amr",
    "avatarUrl": null,
    "locale": "en",
    "timezone": "Africa/Cairo",
    "linkedProviders": [
      "google"
    ],
    "hasPassword": true,
    "createdAt": "2027-01-05T09:12:44Z"
  },
  "isNewUser": true
}
```

**Errors**

| Code | HTTP | When |
|---|---|---|
| `INVALID_CREDENTIALS` | 401 | Email or password incorrect (identical response for unknown email). |
| `RATE_LIMITED` | 429 | Rate limit exceeded; honour Retry-After. |
| `VALIDATION_FAILED` | 422 | Request body, query or path failed schema or business-rule validation; see errors[]. |

**Validation highlights:** `deviceId`: Required for mobile

## oauthExchange

**POST `/v1/auth/oauth/{provider}`** — Sign in or sign up with Google or Apple

Access: **public** · Success: **200** · Release: R3

ID token signature, iss, aud, exp and nonce are verified against provider JWKS. Never auto-links to an existing password account by email alone (see FR-AUTH-005).

S9 implements Google. Web requests carry `platform: web`, code, PKCE verifier, nonce and the exact configured web origin followed by a slash. Native requests use the ID token, nonce and device ID. Explicit linking requires matching verified addresses.

**Parameters**

| Name | Type | Notes |
|---|---|---|
| `provider` | enum(google,apple) path |  |

**Request body:** [OAuthExchangeRequest](#schema-oauthexchangerequest)

```json
{
  "idToken": "eyJhbGciOiJSUzI1NiJ9...",
  "nonce": "example-random-nonce-12345",
  "deviceId": "018f3c2a-0000-7000-8000-000000000181",
  "platform": "ios"
}
```

**Response 200:** [AuthResponse](#schema-authresponse)

```json
{
  "accessToken": "eyJhbGciOiJFZERTQSJ9...",
  "expiresIn": 900,
  "refreshToken": "rt_9f2c...",
  "user": {
    "id": "018f3c2a-0000-7000-8000-0000000000a1",
    "email": "amr@example.com",
    "emailVerified": true,
    "displayName": "Amr",
    "avatarUrl": null,
    "locale": "en",
    "timezone": "Africa/Cairo",
    "linkedProviders": [
      "google"
    ],
    "hasPassword": true,
    "createdAt": "2027-01-05T09:12:44Z"
  },
  "isNewUser": true
}
```

**Errors**

| Code | HTTP | When |
|---|---|---|
| `LINK_REQUIRED` | 409 | Sign in to the existing account and explicitly link Google. |
| `VALIDATION_FAILED` | 422 | Request body, query or path failed schema or business-rule validation; see errors[]. |
| `UNAUTHENTICATED` | 401 | Missing, invalid or expired credentials. |
| `RATE_LIMITED` | 429 | Rate limit exceeded; honour Retry-After. |

**Validation highlights:** `idToken`: Provider-signed OIDC ID token (native flow); `nonce`: Must match the nonce claim in idToken; `code`: Authorization code (web flow); `codeVerifier`: PKCE verifier (web flow); `redirectUri`: Must be allow-listed; `fullName`: Apple only: sent once on first sign-in; `deviceId`: Required for mobile

## oauthLink

**POST `/v1/auth/oauth/{provider}/link`** — Link a provider to the signed-in account

Access: **user** · Success: **200** · Release: R3

Fails with EMAIL_TAKEN if the provider identity already belongs to another account.

**Request body:** [OAuthExchangeRequest](#schema-oauthexchangerequest)

```json
{
  "idToken": "eyJhbGciOiJSUzI1NiJ9...",
  "nonce": "example-random-nonce-12345",
  "deviceId": "018f3c2a-0000-7000-8000-000000000181",
  "platform": "ios"
}
```

**Response 200:** [User](#schema-user)

```json
{
  "id": "018f3c2a-0000-7000-8000-0000000000a1",
  "email": "amr@example.com",
  "emailVerified": true,
  "displayName": "Amr",
  "avatarUrl": null,
  "locale": "en",
  "timezone": "Africa/Cairo",
  "linkedProviders": [
    "google"
  ],
  "hasPassword": true,
  "createdAt": "2027-01-05T09:12:44Z"
}
```

**Errors**

| Code | HTTP | When |
|---|---|---|
| `VALIDATION_FAILED` | 422 | Request body, query or path failed schema or business-rule validation; see errors[]. |
| `EMAIL_TAKEN` | 409 | An account with this email exists. |
| `FORBIDDEN` | 403 | Authenticated but the caller's role does not permit the action. |
| `UNAUTHENTICATED` | 401 | Missing, invalid or expired credentials. |
| `RATE_LIMITED` | 429 | Rate limit exceeded; honour Retry-After. |

**Validation highlights:** `idToken`: Provider-signed OIDC ID token (native flow); `nonce`: Must match the nonce claim in idToken; `code`: Authorization code (web flow); `codeVerifier`: PKCE verifier (web flow); `redirectUri`: Must be allow-listed; `fullName`: Apple only: sent once on first sign-in; `deviceId`: Required for mobile

## oauthUnlink

**DELETE `/v1/auth/identities/{provider}`** — Unlink a provider

Access: **user** · Success: **204** · Release: R3

Rejected (FORBIDDEN) if it would leave the account with no sign-in method.

**Response 204:** no body.

**Errors**

| Code | HTTP | When |
|---|---|---|
| `FORBIDDEN` | 403 | Authenticated but the caller's role does not permit the action. |
| `UNAUTHENTICATED` | 401 | Missing, invalid or expired credentials. |
| `RATE_LIMITED` | 429 | Rate limit exceeded; honour Retry-After. |

## refresh

**POST `/v1/auth/refresh`** — Rotate refresh token and get a new access token

Access: **public** · Success: **200** · Release: R1

Reuse of a rotated token revokes the whole token family (theft detection).

**Request body:** [RefreshRequest](#schema-refreshrequest)

```json
{
  "refreshToken": "rt_9f2c...",
  "deviceId": "018f3c2a-0000-7000-8000-000000000181"
}
```

**Response 200:** [AuthResponse](#schema-authresponse)

```json
{
  "accessToken": "eyJhbGciOiJFZERTQSJ9...",
  "expiresIn": 900,
  "refreshToken": "rt_9f2c...",
  "user": {
    "id": "018f3c2a-0000-7000-8000-0000000000a1",
    "email": "amr@example.com",
    "emailVerified": true,
    "displayName": "Amr",
    "avatarUrl": null,
    "locale": "en",
    "timezone": "Africa/Cairo",
    "linkedProviders": [
      "google"
    ],
    "hasPassword": true,
    "createdAt": "2027-01-05T09:12:44Z"
  },
  "isNewUser": true
}
```

**Errors**

| Code | HTTP | When |
|---|---|---|
| `FORBIDDEN` | 403 | Cookie request lacks the configured origin or CSRF header. |
| `UNAUTHENTICATED` | 401 | Missing, invalid or expired credentials. |
| `RATE_LIMITED` | 429 | Rate limit exceeded; honour Retry-After. |
| `VALIDATION_FAILED` | 422 | Request body, query or path failed schema or business-rule validation; see errors[]. |

**Validation highlights:** `refreshToken`: Required for mobile

## logout

**POST `/v1/auth/logout`** — Revoke the current session

Access: **public** · Success: **204** · Release: R1

**Request body:** [LogoutRequest](#schema-logoutrequest)

```json
{
  "refreshToken": "rt_9f2c..."
}
```

**Response 204:** no body.

**Errors**

| Code | HTTP | When |
|---|---|---|
| `FORBIDDEN` | 403 | Cookie request lacks the configured origin or CSRF header. |
| `VALIDATION_FAILED` | 422 | Request body, query or path failed schema or business-rule validation; see errors[]. |
| `RATE_LIMITED` | 429 | Rate limit exceeded; honour Retry-After. |

**Validation highlights:** `refreshToken`: Required for mobile; web uses cookie

## logoutAll

**POST `/v1/auth/logout-all`** — Revoke every session of the user

Access: **user** · Success: **204** · Release: R1

**Response 204:** no body.

**Errors**

| Code | HTTP | When |
|---|---|---|
| `UNAUTHENTICATED` | 401 | Missing, invalid or expired credentials. |
| `RATE_LIMITED` | 429 | Rate limit exceeded; honour Retry-After. |

## verifyEmail

**POST `/v1/auth/verify-email`** — Confirm email with a token

Access: **public** · Success: **200** · Release: R1

**Request body:** [VerifyEmailRequest](#schema-verifyemailrequest)

```json
{
  "token": "vt_7ab31c"
}
```

**Response 200:** [User](#schema-user)

```json
{
  "id": "018f3c2a-0000-7000-8000-0000000000a1",
  "email": "amr@example.com",
  "emailVerified": true,
  "displayName": "Amr",
  "avatarUrl": null,
  "locale": "en",
  "timezone": "Africa/Cairo",
  "linkedProviders": [
    "google"
  ],
  "hasPassword": true,
  "createdAt": "2027-01-05T09:12:44Z"
}
```

**Errors**

| Code | HTTP | When |
|---|---|---|
| `VALIDATION_FAILED` | 422 | Request body, query or path failed schema or business-rule validation; see errors[]. |
| `RATE_LIMITED` | 429 | Rate limit exceeded; honour Retry-After. |

**Validation highlights:** `token`: One-time token from the email, 24 h validity

## resendVerification

**POST `/v1/auth/verify-email/resend`** — Resend verification email

Access: **user** · Success: **202** · Release: R1

**Response 202:** no body.

**Errors**

| Code | HTTP | When |
|---|---|---|
| `RATE_LIMITED` | 429 | Rate limit exceeded; honour Retry-After. |
| `UNAUTHENTICATED` | 401 | Missing, invalid or expired credentials. |

## forgotPassword

**POST `/v1/auth/password/forgot`** — Request password reset email

Access: **public** · Success: **202** · Release: R1

Always 202 regardless of whether the email exists.

**Request body:** [ForgotPasswordRequest](#schema-forgotpasswordrequest)

```json
{
  "email": "amr@example.com"
}
```

**Response 202:** no body.

**Errors**

| Code | HTTP | When |
|---|---|---|
| `RATE_LIMITED` | 429 | Rate limit exceeded; honour Retry-After. |
| `VALIDATION_FAILED` | 422 | Request body, query or path failed schema or business-rule validation; see errors[]. |

## resetPassword

**POST `/v1/auth/password/reset`** — Reset password with token

Access: **public** · Success: **204** · Release: R1

Revokes all sessions on success.

**Request body:** [ResetPasswordRequest](#schema-resetpasswordrequest)

```json
{
  "token": "pr_41cc9e",
  "newPassword": "a much longer passphrase"
}
```

**Response 204:** no body.

**Errors**

| Code | HTTP | When |
|---|---|---|
| `VALIDATION_FAILED` | 422 | Request body, query or path failed schema or business-rule validation; see errors[]. |
| `RATE_LIMITED` | 429 | Rate limit exceeded; honour Retry-After. |

**Validation highlights:** `token`: One-time token, 1 h validity; `newPassword`: Same policy as registration

## changePassword

**POST `/v1/auth/password/change`** — Change password

Access: **user** · Success: **204** · Release: R4+

Revokes every other session.

**Request body:** [ChangePasswordRequest](#schema-changepasswordrequest)

```json
{
  "currentPassword": "old passphrase",
  "newPassword": "a much longer passphrase"
}
```

**Response 204:** no body.

**Errors**

| Code | HTTP | When |
|---|---|---|
| `INVALID_CREDENTIALS` | 401 | Email or password incorrect (identical response for unknown email). |
| `VALIDATION_FAILED` | 422 | Request body, query or path failed schema or business-rule validation; see errors[]. |
| `UNAUTHENTICATED` | 401 | Missing, invalid or expired credentials. |
| `RATE_LIMITED` | 429 | Rate limit exceeded; honour Retry-After. |

**Validation highlights:** `currentPassword`: Omitted/ignored if account has no password

## listSessions

**GET `/v1/auth/sessions`** — List active sessions

Access: **user** · Success: **200** · Release: R1

**Response 200:** [Session](#schema-session) list

```json
{
  "data": [
    {
      "id": "018f3c2a-0000-7000-8000-0000000001e1",
      "platform": "ios",
      "userAgent": "Voyage/1.0 (iOS 19.1)",
      "createdAt": "2027-01-05T09:12:44Z",
      "lastUsedAt": "2027-01-09T18:30:02Z",
      "current": true
    }
  ]
}
```

**Errors**

| Code | HTTP | When |
|---|---|---|
| `UNAUTHENTICATED` | 401 | Missing, invalid or expired credentials. |
| `RATE_LIMITED` | 429 | Rate limit exceeded; honour Retry-After. |

## revokeSession

**DELETE `/v1/auth/sessions/{sessionId}`** — Revoke one session

Access: **user** · Success: **204** · Release: R1

**Response 204:** no body.

**Errors**

| Code | HTTP | When |
|---|---|---|
| `NOT_FOUND` | 404 | Resource does not exist or the caller may not know it exists (membership is never leaked). |
| `UNAUTHENTICATED` | 401 | Missing, invalid or expired credentials. |
| `RATE_LIMITED` | 429 | Rate limit exceeded; honour Retry-After. |

---
## Schemas

<a id="schema-registerrequest"></a>
### Schema: RegisterRequest

Create an account with email and password.

| Field | Type | Req | Rules | Example |
|---|---|:-:|---|---|
| `email` | `email` | ✓ | Valid, <= 254 chars, normalised to lower case | `amr@example.com` |
| `password` | `str` | ✓ | 12-128 chars (consecutive spaces count once for the minimum); not in top-10k common list; no composition rules | `correct horse battery staple` |
| `displayName` | `str` | ✓ | 1-80 chars | `Amr` |
| `locale` | `str` |  | BCP 47, default en | `en` |
| `deviceId` | `uuid` |  | Client-generated; required for mobile |  |
| `platform` | `enum(ios,android,web)` | ✓ |  | `ios` |

<a id="schema-authresponse"></a>
### Schema: AuthResponse

Session issued after authentication. refreshToken is returned in the body for mobile clients and as an httpOnly cookie for web.

| Field | Type | Req | Rules | Example |
|---|---|:-:|---|---|
| `accessToken` | `str` | ✓ | JWT, 15 min lifetime | `eyJhbGciOiJFZERTQSJ9...` |
| `expiresIn` | `int` | ✓ | Seconds | `900` |
| `refreshToken` | `str` |  | Opaque, 30-day sliding lifetime, rotated on use (mobile only) | `rt_9f2c...` |
| `user` | `→ User` | ✓ |  |  |
| `isNewUser` | `bool` | ✓ |  | `true` |

<a id="schema-user"></a>
### Schema: User

Authenticated user profile.

| Field | Type | Req | Rules | Example |
|---|---|:-:|---|---|
| `id` | `uuid` | ✓ | UUIDv7 |  |
| `email` | `email` | ✓ | Lower-cased, unique | `amr@example.com` |
| `emailVerified` | `bool` | ✓ |  | `true` |
| `displayName` | `str` | ✓ | 1-80 chars | `Amr` |
| `avatarUrl` | `url?` |  | HTTPS only |  |
| `locale` | `str` | ✓ | BCP 47 | `en` |
| `timezone` | `tz?` |  | IANA zone | `Africa/Cairo` |
| `linkedProviders` | `[enum(google,apple)]` | ✓ |  | `google` |
| `hasPassword` | `bool` | ✓ | false for OAuth-only accounts | `true` |
| `createdAt` | `dt` | ✓ |  | `2027-01-05T09:12:44Z` |

<a id="schema-loginrequest"></a>
### Schema: LoginRequest

Password login.

| Field | Type | Req | Rules | Example |
|---|---|:-:|---|---|
| `email` | `email` | ✓ |  | `amr@example.com` |
| `password` | `str` | ✓ |  | `correct horse battery staple` |
| `deviceId` | `uuid` |  | Required for mobile |  |
| `platform` | `enum(ios,android,web)` | ✓ |  | `ios` |

<a id="schema-oauthexchangerequest"></a>
### Schema: OAuthExchangeRequest

Exchange a provider credential. Native apps send idToken (+nonce); web sends authorization code + PKCE verifier.

| Field | Type | Req | Rules | Example |
|---|---|:-:|---|---|
| `idToken` | `str` |  | Provider-signed OIDC ID token (native flow) | `eyJhbGciOiJSUzI1NiJ9...` |
| `nonce` | `str` |  | Must match the nonce claim in idToken | `3f1a9c` |
| `code` | `str` |  | Authorization code (web flow) | `4/0AbCD` |
| `codeVerifier` | `str` |  | PKCE verifier (web flow) | `dBjftJeZ4CVP` |
| `redirectUri` | `url` |  | Must be allow-listed | `https://app.voyage.app/auth/callback/google` |
| `fullName` | `str` |  | Apple only: sent once on first sign-in | `Amr` |
| `deviceId` | `uuid` |  | Required for mobile |  |
| `platform` | `enum(ios,android,web)` | ✓ |  | `ios` |

<a id="schema-refreshrequest"></a>
### Schema: RefreshRequest

Rotate a refresh token (web: cookie is used and body may be empty).

| Field | Type | Req | Rules | Example |
|---|---|:-:|---|---|
| `refreshToken` | `str` |  | Required for mobile | `rt_9f2c...` |
| `deviceId` | `uuid` |  |  |  |

<a id="schema-logoutrequest"></a>
### Schema: LogoutRequest

Revoke the current session.

| Field | Type | Req | Rules | Example |
|---|---|:-:|---|---|
| `refreshToken` | `str` |  | Required for mobile; web uses cookie | `rt_9f2c...` |

<a id="schema-verifyemailrequest"></a>
### Schema: VerifyEmailRequest

Confirm email ownership.

| Field | Type | Req | Rules | Example |
|---|---|:-:|---|---|
| `token` | `str` | ✓ | One-time token from the email, 24 h validity | `vt_7ab31c` |

<a id="schema-forgotpasswordrequest"></a>
### Schema: ForgotPasswordRequest

Request a reset email. Always returns 202 to prevent account enumeration.

| Field | Type | Req | Rules | Example |
|---|---|:-:|---|---|
| `email` | `email` | ✓ |  | `amr@example.com` |

<a id="schema-resetpasswordrequest"></a>
### Schema: ResetPasswordRequest

Set a new password with a reset token.

| Field | Type | Req | Rules | Example |
|---|---|:-:|---|---|
| `token` | `str` | ✓ | One-time token, 1 h validity | `pr_41cc9e` |
| `newPassword` | `str` | ✓ | Same policy as registration | `a much longer passphrase` |

<a id="schema-changepasswordrequest"></a>
### Schema: ChangePasswordRequest

Change password while signed in; revokes all other sessions.

| Field | Type | Req | Rules | Example |
|---|---|:-:|---|---|
| `currentPassword` | `str` | ✓ | Omitted/ignored if account has no password | `old passphrase` |
| `newPassword` | `str` | ✓ |  | `a much longer passphrase` |

<a id="schema-session"></a>
### Schema: Session

An active refresh-token family (a device sign-in).

| Field | Type | Req | Rules | Example |
|---|---|:-:|---|---|
| `id` | `uuid` | ✓ | Family id |  |
| `platform` | `enum(ios,android,web)` | ✓ |  | `ios` |
| `userAgent` | `str?` |  |  | `Voyage/1.0 (iOS 19.1)` |
| `createdAt` | `dt` | ✓ |  | `2027-01-05T09:12:44Z` |
| `lastUsedAt` | `dt` | ✓ |  | `2027-01-09T18:30:02Z` |
| `current` | `bool` | ✓ | Is the calling session | `true` |
