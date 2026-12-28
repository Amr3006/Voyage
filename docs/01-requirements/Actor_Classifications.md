# Actor Classifications

> Roles map one-to-one to the permission policy in [Authentication_and_Authorization.md](../04-engineering/Authentication_and_Authorization.md).

## 1. Human actors

| Actor | Type | Description | Typical goals |
|---|---|---|---|
| **Guest** | Anonymous | Unauthenticated visitor or invitee previewing a link | Learn about Voyage; register; preview an invitation |
| **User** | Authenticated, account-level | Any signed-in account, independent of any trip | Manage profile, preferences, security, notifications; create trips; export or delete data |
| **Invitee** | Transitional | A Guest/User holding an invitation token | Preview, accept or decline joining a trip |
| **Owner** | Trip role (exactly one per trip) | Created or was handed the trip | Everything, including membership, roles, archive/delete, ownership transfer |
| **Editor** | Trip role | Active planner | Create/edit itinerary, places, expenses, settlements, bookings, documents, notes, checklists; add placeholders; use AI tools |
| **Viewer** | Trip role | Limited participant | Read permitted content, leave the trip and confirm or reject pending receipts addressed to them |
| **Placeholder participant** | Non-actor entity | A named person without an account who can be a payer/splitter | Be included in expense splits (never signs in) |
| **Platform operator** | Operational | The developer running the service | Monitor, back up/restore, rotate secrets, disable AI via kill switch (no in-app admin UI in MVP) |

Role hierarchy: Owner ⊃ Editor ⊃ Viewer. A User is a member of many trips with a possibly different role in each.

## 2. External systems

| System | Role | Interface | Failure impact |
|---|---|---|---|
| Google / Apple identity | OAuth/OIDC providers | ID token + JWKS verification | Email sign-in still works |
| Map tile provider | Vector tiles & style | MapLibre style URL (PMTiles/hosted) | Cached tiles/regions; list views still work |
| Geocoding provider | Place search | `GeocodingProvider` port | Manual place entry |
| Routing provider | Routes, matrices | `RoutingProvider` port | Straight-line estimates, cached routes |
| FX provider | Suggested rates | `FxProvider` port | Manual rate entry |
| E-mail service | Verification, reset, invitations | `MailPort` (SMTP/HTTP) | Links retried via outbox; invite links can be copied |
| Expo Push / APNs / FCM | Push notifications | `PushPort` | In-app notifications unaffected |
| Object storage (S3-compatible) | Documents, exports | Presigned URLs | Uploads/downloads fail; metadata intact |
| LLM / embedding providers | AI features | `AiProvider` port (AI SDK adapter) | AI features unavailable; everything else unaffected |

## 3. Actor × capability summary

| Capability | Guest | User | Viewer | Editor | Owner |
|---|:-:|:-:|:-:|:-:|:-:|
| Register / sign in / landing | ✓ | ✓ | | | |
| Preview invitation | ✓ | ✓ | | | |
| Create trip | | ✓ | | | |
| Read trip content (itinerary, places, notes, bookings, expenses, balances) | | | ✓ | ✓ | ✓ |
| Edit itinerary, places, notes, checklists | | | | ✓ | ✓ |
| Confirm or reject own pending receipt | | | ✓ | ✓ | ✓ |
| Record expenses, settlements, budgets | | | | ✓ | ✓ |
| Upload / manage documents and bookings | | | | ✓ | ✓ |
| Use AI read tools (assistant Q&A, search) | | | ✓ | ✓ | ✓ |
| Approve AI proposals / run extraction | | | | ✓ | ✓ |
| Add placeholder participants | | | | ✓ | ✓ |
| Invite, change roles, remove members | | | | | ✓ |
| Archive, delete, transfer ownership | | | | | ✓ |
| Leave trip | | | ✓ | ✓ | after transfer |
