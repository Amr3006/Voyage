# Requirements Traceability Matrix

> Sprint 14 · [Portfolio verification](../07-quality-assurance/Portfolio_Review.md) is an additional assessment. The checker compares all 64 R1–R3 assignments, release statuses and story criteria. The original release matrix remains authoritative.

> S9–13 review · Local pass covers the exercised synthetic scenarios. Partial indicates outstanding implementation or verification. The [QA log](../07-quality-assurance/QA_Audit_Log.md) records the scope, including route estimates and native sign-in limits.

S8.5 and S8.6 add no story IDs. See the [MVP closure audit](../07-quality-assurance/MVP_Closure.md) for the dated evidence and limits of every R1 and R2 result.

> Local pass means the principal scenario has supporting evidence. Partial means material checks remain. Gap identifies missing behavior. No result grants release approval. Later stories retain their planning status. The dash marks unscheduled work.

## 1. Functional requirements

| Requirement | Title | Pri/Rel | Use case | Story | API operations | Module | Test cases | Sprint | Status |
|---|---|---|---|---|---|---|---|---|---|
| FR-AUTH-001 | Email registration | M/R1 | UC-01 | US-AUTH-001 | `register`, `resendVerification` | identity | TC-AUTH-001.1, TC-AUTH-001.2, TC-AUTH-001.3, TC-AUTH-001.4 | S1 | Local pass |
| FR-AUTH-002 | Email sign-in with throttling | M/R1 | UC-02 | US-AUTH-002 | `login` | identity | TC-AUTH-002.1, TC-AUTH-002.2, TC-AUTH-002.3 | S1 | Partial |
| FR-AUTH-003 | Google sign-in | A/R3 | UC-02 | US-AUTH-003 | `oauthExchange` | identity | TC-AUTH-003.1, TC-AUTH-003.2, TC-AUTH-003.3, TC-AUTH-003.4 | S9 | Partial |
| FR-AUTH-004 | Apple sign-in | I/R4+ | UC-02 | US-AUTH-004 | `oauthExchange` | identity | TC-AUTH-004.1, TC-AUTH-004.2, TC-AUTH-004.3 | — | Not started |
| FR-AUTH-005 | Account linking without takeover | A/R3 | UC-02 | US-AUTH-005 | `oauthLink`, `oauthUnlink` | identity | TC-AUTH-005.1, TC-AUTH-005.2, TC-AUTH-005.3 | S9 | Partial |
| FR-AUTH-006 | Email verification | M/R1 | UC-01 | US-AUTH-006 | `verifyEmail`, `resendVerification` | identity | TC-AUTH-006.1, TC-AUTH-006.2, TC-AUTH-006.3 | S1 | Local pass |
| FR-AUTH-007 | Password reset | M/R1 | UC-03 | US-AUTH-007 | `forgotPassword`, `resetPassword` | identity | TC-AUTH-007.1, TC-AUTH-007.2, TC-AUTH-007.3 | S1 | Local pass |
| FR-AUTH-008 | Sessions and token rotation | M/R1 | UC-03 | US-AUTH-008 | `refresh`, `logout`, `logoutAll`, `listSessions`, `revokeSession` | identity | TC-AUTH-008.1, TC-AUTH-008.2, TC-AUTH-008.3, TC-AUTH-008.4 | S1 | Local pass |
| FR-AUTH-009 | Change password | I/R4+ | UC-03 | US-AUTH-009 | `changePassword` | identity | TC-AUTH-009.1, TC-AUTH-009.2 | — | Not started |
| FR-AUTH-010 | TOTP multi-factor authentication | I/R4+ | UC-03 | US-AUTH-010 | — | identity | TC-AUTH-010.1 | — | Not started |
| FR-USR-001 | Profile management | M/R1 | UC-24 | US-USR-001 | `getMe`, `updateMe` | identity | TC-USR-001.1, TC-USR-001.2, TC-USR-001.3 | S1 | Local pass |
| FR-USR-002 | Travel and app preferences | I/R4+ | UC-24 | US-USR-002 | `getMyPreferences`, `updateMyPreferences` | identity | TC-USR-002.1, TC-USR-002.2, TC-USR-002.3 | — | Not started |
| FR-USR-003 | Notification preferences | I/R4+ | UC-18 | US-USR-003 | `updateMyPreferences` | identity | TC-USR-003.1, TC-USR-003.2 | — | Not started |
| FR-USR-004 | Account deletion | A/R3 | UC-24 | US-USR-004 | `requestAccountDeletion`, `cancelAccountDeletion` | identity | TC-USR-004.1, TC-USR-004.2, TC-USR-004.3 | S9 | Local pass |
| FR-USR-005 | Personal data export | I/R4+ | UC-24 | US-USR-005 | `requestDataExport`, `getDataExport` | identity | TC-USR-005.1, TC-USR-005.2 | — | Not started |
| FR-USR-006 | Device registration | I/R4+ | UC-18 | US-USR-006 | `registerDevice`, `unregisterDevice` | identity | TC-USR-006.1, TC-USR-006.2 | — | Not started |
| FR-TRP-001 | Create a trip | M/R1 | UC-04 | US-TRP-001 | `createTrip`, `getTripSummary` | trips | TC-TRP-001.1, TC-TRP-001.2, TC-TRP-001.3 | S2 | Local pass |
| FR-TRP-002 | Trip list and search | M/R1 | UC-04 | US-TRP-002 | `listTrips` | trips | TC-TRP-002.1, TC-TRP-002.2, TC-TRP-002.3 | S2 | Local pass |
| FR-TRP-003 | Edit trip details | M/R1 | UC-04 | US-TRP-003 | `updateTrip`, `getTrip` | trips | TC-TRP-003.1, TC-TRP-003.2, TC-TRP-003.3 | S2 | Local pass |
| FR-TRP-004 | Archive and delete trips | M/R1 | UC-04 | US-TRP-004 | `archiveTrip`, `unarchiveTrip`, `deleteTrip` | trips | TC-TRP-004.1, TC-TRP-004.2, TC-TRP-004.3 | S2 | Partial |
| FR-TRP-005 | Duplicate trip as template | I/R4+ | UC-04 | US-TRP-005 | `duplicateTrip` | trips | TC-TRP-005.1, TC-TRP-005.2 | — | Not started |
| FR-TRP-006 | Trip overview | I/R4+ | UC-04 | US-TRP-006 | `getTripSummary` | trips | TC-TRP-006.1, TC-TRP-006.2 | — | Not started |
| FR-TRP-007 | Custom cover photo | I/R4+ | UC-04 | US-TRP-007 | `requestDocumentUpload` | trips | TC-TRP-007.1, TC-TRP-007.2 | — | Not started |
| FR-MEM-001 | Role-based access control | M/R1 | UC-06 | US-MEM-001 | `listMembers` | trips | TC-MEM-001.1, TC-MEM-001.2, TC-MEM-001.3 | S2 | Partial |
| FR-MEM-002 | View members | M/R1 | UC-06 | US-MEM-002 | `listMembers` | trips | TC-MEM-002.1, TC-MEM-002.2 | S2 | Local pass |
| FR-MEM-003 | Change role, remove, leave | M/R1 | UC-06 | US-MEM-003 | `updateMember`, `removeMember`, `leaveTrip` | trips | TC-MEM-003.1, TC-MEM-003.2, TC-MEM-003.3 | S3 | Partial |
| FR-MEM-004 | Transfer ownership | M/R1 | UC-06 | US-MEM-004 | `transferOwnership` | trips | TC-MEM-004.1, TC-MEM-004.2, TC-MEM-004.3 | S3 | Local pass |
| FR-MEM-005 | Placeholder participants | I/R4+ | UC-06 | US-MEM-005 | `addPlaceholderMember`, `createInvitation` | trips | TC-MEM-005.1, TC-MEM-005.2, TC-MEM-005.3 | — | Not started |
| FR-MEM-006 | History retention after removal | M/R1 | UC-06 | US-MEM-006 | `removeMember` | trips | TC-MEM-006.1, TC-MEM-006.2 | S3 | Partial |
| FR-INV-001 | Email invitations | M/R1 | UC-05 | US-INV-001 | `createInvitation`, `listInvitations` | trips | TC-INV-001.1, TC-INV-001.2, TC-INV-001.3 | S3 | Local pass |
| FR-INV-002 | Shareable invite links | I/R4+ | UC-05 | US-INV-002 | `createInvitation`, `revokeInvitation` | trips | TC-INV-002.1, TC-INV-002.2 | — | Not started |
| FR-INV-003 | Preview, accept, decline | M/R1 | UC-05 | US-INV-003 | `previewInvitation`, `acceptInvitation`, `declineInvitation` | trips | TC-INV-003.1, TC-INV-003.2, TC-INV-003.3 | S3 | Local pass |
| FR-INV-004 | Manage invitations | M/R1 | UC-05 | US-INV-004 | `listInvitations`, `revokeInvitation` | trips | TC-INV-004.1 | S3 | Local pass |
| FR-INV-005 | Email-bound invitations | M/R1 | UC-05 | US-INV-005 | `acceptInvitation`, `listMyInvitations` | trips | TC-INV-005.1, TC-INV-005.2 | S3 | Local pass |
| FR-ITN-001 | Day-by-day itinerary | M/R1 | UC-07 | US-ITN-001 | `listItineraryItems` | itinerary | TC-ITN-001.1, TC-ITN-001.2, TC-ITN-001.3 | S4 | Local pass |
| FR-ITN-002 | Itinerary item CRUD | M/R1 | UC-07 | US-ITN-002 | `createItineraryItem`, `getItineraryItem`, `updateItineraryItem`, `deleteItineraryItem` | itinerary | TC-ITN-002.1, TC-ITN-002.2, TC-ITN-002.3 | S4 | Partial |
| FR-ITN-003 | Drag-and-drop reordering | M/R1 | UC-07 | US-ITN-003 | `moveItineraryItem` | itinerary | TC-ITN-003.1, TC-ITN-003.2, TC-ITN-003.3, TC-ITN-003.4 | S4 | Local pass |
| FR-ITN-004 | Times, durations and overlap warnings | M/R1 | UC-07 | US-ITN-004 | `updateItineraryItem` | itinerary | TC-ITN-004.1, TC-ITN-004.2 | S4 | Local pass |
| FR-ITN-005 | Link items to places and bookings | I/R4+ | UC-07 | US-ITN-005 | `updateItineraryItem` | itinerary | TC-ITN-005.1, TC-ITN-005.2 | — | Not started |
| FR-ITN-006 | Undo and restore deletes | M/R1 | UC-07 | US-ITN-006 | `deleteItineraryItem`, `restoreItineraryItem` | itinerary | TC-ITN-006.1, TC-ITN-006.2 | S4 | Local pass |
| FR-ITN-007 | Deterministic day-route optimisation | I/R4+ | UC-25 | US-ITN-007 | `optimizeDay`, `applyDayOrder` | itinerary | TC-ITN-007.1, TC-ITN-007.2, TC-ITN-007.3 | — | Not started |
| FR-ITN-008 | Calendar export | I/R4+ | UC-07 | US-ITN-008 | `exportCalendar` | itinerary | TC-ITN-008.1, TC-ITN-008.2 | — | Not started |
| FR-ITN-009 | Travel time between items | I/R4+ | UC-09 | US-ITN-009 | `getDayRoute`, `computeRoute` | itinerary | TC-ITN-009.1, TC-ITN-009.2, TC-ITN-009.3 | — | Not started |
| FR-MAP-001 | Interactive map | M/R1 | UC-08 | US-MAP-001 | `listItineraryItems` | geo | TC-MAP-001.1, TC-MAP-001.2, TC-MAP-001.3 | S4 | Partial |
| FR-MAP-002 | Place search | M/R1 | UC-08 | US-MAP-002 | `searchPlaces`, `reverseGeocode` | geo | TC-MAP-002.1, TC-MAP-002.2, TC-MAP-002.3 | S4 | Partial |
| FR-MAP-003 | Day route polyline | A/R3 | UC-09 | US-MAP-003 | `getDayRoute` | geo | TC-MAP-003.1, TC-MAP-003.2 | S10 | Partial |
| FR-MAP-004 | Offline map regions | I/R4+ | UC-15 | US-MAP-004 | `getClientConfig` | geo | TC-MAP-004.1, TC-MAP-004.2 | — | Not started |
| FR-MAP-005 | Linked map and list selection | M/R1 | UC-08 | US-MAP-005 | — | geo | TC-MAP-005.1, TC-MAP-005.2 | S4 | Partial |
| FR-PLC-001 | Save places | M/R1 | UC-08 | US-PLC-001 | `createSavedPlace`, `listSavedPlaces` | itinerary | TC-PLC-001.1, TC-PLC-001.2, TC-PLC-001.3 | S4 | Local pass |
| FR-PLC-002 | Organise places | I/R4+ | UC-08 | US-PLC-002 | `updateSavedPlace`, `listSavedPlaces`, `deleteSavedPlace` | itinerary | TC-PLC-002.1, TC-PLC-002.2 | — | Not started |
| FR-PLC-003 | De-duplicate places | I/R4+ | UC-08 | US-PLC-003 | `createSavedPlace`, `listSavedPlaces` | itinerary | TC-PLC-003.1, TC-PLC-003.2 | — | Not started |
| FR-BUD-001 | Trip budget | I/R4+ | UC-12 | US-BUD-001 | `getBudget`, `putBudget` | ledger | TC-BUD-001.1, TC-BUD-001.2 | — | Not started |
| FR-BUD-002 | Spend versus budget | I/R4+ | UC-12 | US-BUD-002 | `getBudget` | ledger | TC-BUD-002.1, TC-BUD-002.2 | — | Not started |
| FR-EXP-001 | Record an expense | M/R2 | UC-10 | US-EXP-001 | `createExpense`, `listExpenses` | ledger | TC-EXP-001.1, TC-EXP-001.2, TC-EXP-001.3 | S7 | Local pass |
| FR-EXP-002 | Split methods | M/R2 | UC-10 | US-EXP-002 | `createExpense` | ledger | TC-EXP-002.1, TC-EXP-002.2, TC-EXP-002.3 | S7 | Local pass |
| FR-EXP-003 | Multi-currency expenses | A/R3 | UC-10 | US-EXP-003 | `createExpense`, `getFxRate` | ledger | TC-EXP-003.1, TC-EXP-003.2, TC-EXP-003.3 | S10 | Local pass |
| FR-EXP-004 | Edit, delete, restore expenses | M/R2 | UC-10 | US-EXP-004 | `updateExpense`, `deleteExpense`, `restoreExpense`, `getExpense` | ledger | TC-EXP-004.1, TC-EXP-004.2, TC-EXP-004.3 | S7 | Local pass |
| FR-EXP-005 | Balances | M/R2 | UC-11 | US-EXP-005 | `getBalances` | ledger | TC-EXP-005.1, TC-EXP-005.2, TC-EXP-005.3, TC-EXP-005.4 | S7 | Local pass |
| FR-EXP-006 | Expense list and analytics | I/R4+ | UC-10 | US-EXP-006 | `listExpenses` | ledger | TC-EXP-006.1, TC-EXP-006.2 | — | Not started |
| FR-EXP-007 | CSV export | I/R4+ | UC-10 | US-EXP-007 | `exportExpensesCsv` | ledger | TC-EXP-007.1, TC-EXP-007.2 | — | Not started |
| FR-EXP-008 | Receipt attachment | I/R4+ | UC-10 | US-EXP-008 | `updateExpense`, `requestDocumentUpload` | ledger | TC-EXP-008.1, TC-EXP-008.2 | — | Not started |
| FR-SET-001 | Settlement suggestions | M/R2 | UC-11 | US-SET-001 | `getSettlementSuggestions` | ledger | TC-SET-001.1, TC-SET-001.2 | S8 | Local pass |
| FR-SET-002 | Record a settlement | M/R2 | UC-11 | US-SET-002 | `createSettlement`, `listSettlements` | ledger | TC-SET-002.1, TC-SET-002.2 | S8 | Local pass |
| FR-SET-003 | Confirm, reject, cancel | M/R2 | UC-11 | US-SET-003 | `confirmSettlement`, `rejectSettlement`, `cancelSettlement` | ledger | TC-SET-003.1, TC-SET-003.2, TC-SET-003.3 | S8 | Partial |
| FR-SET-004 | Settlement reminders | I/R4+ | UC-18 | US-SET-004 | — | ledger | TC-SET-004.1, TC-SET-004.2 | — | Not started |
| FR-BKG-001 | Bookings | I/R4+ | UC-13 | US-BKG-001 | `createBooking`, `getBooking`, `updateBooking`, `deleteBooking`, `listBookings` | travel-docs | TC-BKG-001.1, TC-BKG-001.2, TC-BKG-001.3 | — | Not started |
| FR-BKG-002 | Bookings on timeline and map | I/R4+ | UC-13 | US-BKG-002 | `listBookings` | travel-docs | TC-BKG-002.1, TC-BKG-002.2 | — | Not started |
| FR-BKG-003 | Confirmation codes at hand | I/R4+ | UC-13 | US-BKG-003 | `getBooking` | travel-docs | TC-BKG-003.1 | — | Not started |
| FR-DOC-001 | Document upload | I/R4+ | UC-13 | US-DOC-001 | `requestDocumentUpload`, `completeDocumentUpload` | travel-docs | TC-DOC-001.1, TC-DOC-001.2, TC-DOC-001.3 | — | Not started |
| FR-DOC-002 | Document access control | I/R4+ | UC-13 | US-DOC-002 | `listDocuments`, `getDocumentDownloadUrl`, `deleteDocument`, `updateDocument` | travel-docs | TC-DOC-002.1, TC-DOC-002.2, TC-DOC-002.3 | — | Not started |
| FR-DOC-003 | Documents offline | I/R4+ | UC-15 | US-DOC-003 | `getDocumentDownloadUrl` | travel-docs | TC-DOC-003.1, TC-DOC-003.2 | — | Not started |
| FR-NOT-001 | Trip notes | A/R3 | UC-14 | US-NOT-001 | `createNote`, `updateNote`, `deleteNote`, `listNotes` | planner | TC-NOT-001.1, TC-NOT-001.2, TC-NOT-001.3 | S10 | Local pass |
| FR-CHK-001 | Checklists | A/R3 | UC-14 | US-CHK-001 | `createChecklist`, `createChecklistItem`, `updateChecklistItem`, `listChecklists`, `deleteChecklist`, `deleteChecklistItem` | planner | TC-CHK-001.1, TC-CHK-001.2, TC-CHK-001.3 | S10 | Local pass |
| FR-CHK-002 | Reorder and progress | I/R4+ | UC-14 | US-CHK-002 | `updateChecklistItem`, `updateChecklist` | planner | TC-CHK-002.1, TC-CHK-002.2 | — | Not started |
| FR-SRC-001 | Keyword search | I/R4+ | UC-26 | US-SRC-001 | `searchTrip` | search | TC-SRC-001.1, TC-SRC-001.2, TC-SRC-001.3 | — | Not started |
| FR-RT-001 | Realtime change propagation | M/R1 | UC-17 | US-RT-001 | — | realtime | TC-RT-001.1, TC-RT-001.2, TC-RT-001.3 | S3 | Local pass |
| FR-RT-002 | Presence | I/R4+ | UC-17 | US-RT-002 | — | realtime | TC-RT-002.1, TC-RT-002.2 | — | Not started |
| FR-RT-003 | Realtime authorisation | M/R1 | UC-17 | US-RT-003 | — | realtime | TC-RT-003.1, TC-RT-003.2 | S3 | Local pass |
| FR-RT-004 | Editing indicators | I/R4+ | UC-17 | US-RT-004 | — | realtime | TC-RT-004.1 | — | Not started |
| FR-NTF-001 | Notification centre | A/R3 | UC-18 | US-NTF-001 | `listNotifications`, `markNotificationRead`, `markAllNotificationsRead` | notifications | TC-NTF-001.1, TC-NTF-001.2 | S10 | Local pass |
| FR-NTF-002 | Push notifications | I/R4+ | UC-18 | US-NTF-002 | `registerDevice` | notifications | TC-NTF-002.1, TC-NTF-002.2, TC-NTF-002.3 | — | Not started |
| FR-NTF-003 | Email notifications | I/R4+ | UC-18 | US-NTF-003 | `createInvitation` | notifications | TC-NTF-003.1, TC-NTF-003.2 | — | Not started |
| FR-NTF-004 | Trip reminders | I/R4+ | UC-18 | US-NTF-004 | — | notifications | TC-NTF-004.1, TC-NTF-004.2 | — | Not started |
| FR-OFF-001 | Offline reading | M/R2 | UC-15 | US-OFF-001 | — | sync | TC-OFF-001.1, TC-OFF-001.2 | S5 | Partial |
| FR-OFF-002 | Offline writing and outbox | M/R2 | UC-15 | US-OFF-002 | `syncPush` | sync | TC-OFF-002.1, TC-OFF-002.2, TC-OFF-002.3 | S5 | Local pass |
| FR-OFF-003 | Automatic synchronisation | M/R2 | UC-15 | US-OFF-003 | `syncPush`, `syncPull` | sync | TC-OFF-003.1, TC-OFF-003.2, TC-OFF-003.3 | S6 | Local pass |
| FR-OFF-004 | Idempotent operations | M/R2 | UC-15 | US-OFF-004 | `syncPush` | sync | TC-OFF-004.1, TC-OFF-004.2 | S6 | Local pass |
| FR-OFF-005 | Conflict policies | M/R2 | UC-16 | US-OFF-005 | `syncPush`, `listConflicts`, `resolveConflict` | sync | TC-OFF-005.1, TC-OFF-005.2, TC-OFF-005.3 | S6 | Partial |
| FR-OFF-006 | Tombstones and delete-vs-edit | M/R2 | UC-16 | US-OFF-006 | `syncPush` | sync | TC-OFF-006.1, TC-OFF-006.2 | S6 | Partial |
| FR-OFF-007 | Sync status visibility | M/R2 | UC-15 | US-OFF-007 | — | sync | TC-OFF-007.1, TC-OFF-007.2 | S5 | Local pass |
| FR-OFF-008 | Resync recovery | M/R2 | UC-15 | US-OFF-008 | `getTripSnapshot`, `syncPull` | sync | TC-OFF-008.1, TC-OFF-008.2 | S6 | Partial |
| FR-OFF-009 | Access revocation propagates | M/R2 | UC-15 | US-OFF-009 | `syncPull` | sync | TC-OFF-009.1, TC-OFF-009.2, TC-OFF-009.3 | S6 | Partial |
| FR-OFF-010 | Web read cache | I/R4+ | UC-15 | US-OFF-010 | — | sync | TC-OFF-010.1 | — | Not started |
| FR-AI-001 | AI opt-in and graceful absence | A/R3 | UC-19 | US-AI-001 | `getAiStatus`, `updateMyPreferences`, `getMyPreferences`, `checkAiSafety` | ai | TC-AI-001.1, TC-AI-001.2, TC-AI-001.3 | S11 | Local pass |
| FR-AI-002 | AI itinerary generation | A/R3 | UC-19 | US-AI-002 | `generateItinerary`, `getProposal` | ai | TC-AI-002.1, TC-AI-002.2, TC-AI-002.3 | S13 | Local pass |
| FR-AI-003 | Trip-aware assistant | A/R3 | UC-20 | US-AI-003 | `createConversation`, `sendAiMessage`, `listConversationMessages`, `listConversations`, `deleteConversation` | ai | TC-AI-003.1, TC-AI-003.2, TC-AI-003.3 | S12 | Local pass |
| FR-AI-004 | Natural-language editing | A/R3 | UC-21 | US-AI-004 | `sendAiMessage`, `getProposal` | ai | TC-AI-004.1, TC-AI-004.2, TC-AI-004.3 | S12 | Local pass |
| FR-AI-005 | Proposal approval and staleness | A/R3 | UC-21 | US-AI-005 | `approveProposal`, `rejectProposal`, `listProposals` | ai | TC-AI-005.1, TC-AI-005.2, TC-AI-005.3 | S12 | Local pass |
| FR-AI-006 | Receipt extraction | I/R4+ | UC-22 | US-AI-006 | `extractFromDocument` | ai | TC-AI-006.1, TC-AI-006.2, TC-AI-006.3 | — | Not started |
| FR-AI-007 | Booking extraction | I/R4+ | UC-22 | US-AI-007 | `extractFromDocument` | ai | TC-AI-007.1, TC-AI-007.2 | — | Not started |
| FR-AI-008 | Explained optimisation | I/R4+ | UC-25 | US-AI-008 | `optimizeDay` | ai | TC-AI-008.1 | — | Not started |
| FR-AI-009 | Personalised recommendations | I/R4+ | UC-23 | US-AI-009 | `getRecommendations` | ai | TC-AI-009.1, TC-AI-009.2 | — | Not started |
| FR-AI-010 | Semantic search | I/R4+ | UC-23 | US-AI-010 | `searchTrip` | ai | TC-AI-010.1, TC-AI-010.2, TC-AI-010.3 | — | Not started |
| FR-AI-011 | Quotas, fallback and kill switch | A/R3 | UC-19 | US-AI-011 | `getAiStatus`, `checkAiSafety` | ai | TC-AI-011.1, TC-AI-011.2, TC-AI-011.3 | S11 | Local pass |
| FR-AI-012 | Prompt-injection and data protection | A/R3 | UC-20 | US-AI-012 | `sendAiMessage`, `checkAiSafety` | ai | TC-AI-012.1, TC-AI-012.2, TC-AI-012.3 | S11 | Local pass |
| FR-AI-013 | AI packing suggestions | I/R4+ | UC-14 | US-AI-013 | — | ai | TC-AI-013.1 | — | Not started |
| FR-AUD-001 | Audit trail | A/R3 | UC-06 | US-AUD-001 | — | trips | TC-AUD-001.1, TC-AUD-001.2 | S9 | Local pass |
| FR-OPS-001 | Health and readiness probes | M/R1 | UC-18 | US-OPS-001 | `getHealth`, `getReadiness`, `getClientConfig` | platform | TC-OPS-001.1, TC-OPS-001.2 | S0 | Local pass |
| FR-LND-001 | Public landing page | I/R4+ | UC-01 | US-LND-001 | — | web (landing) | TC-LND-001.1, TC-LND-001.2, TC-LND-001.3 | — | Not started |
| FR-I18N-001 | Internationalisation foundations | I/R4+ | UC-24 | US-I18N-001 | `getClientConfig` | platform | TC-I18N-001.1, TC-I18N-001.2, TC-I18N-001.3 | — | Not started |
| FR-I18N-002 | Arabic and additional languages | I/R4+ | UC-24 | US-I18N-002 | — | platform | TC-I18N-002.1 | — | Not started |
| FR-A11Y-001 | Accessibility conformance | M/R1 | UC-24 | US-A11Y-001 | — | platform | TC-A11Y-001.1, TC-A11Y-001.2, TC-A11Y-001.3 | S2 | Partial |

## 2. Non-functional requirements

| Requirement | Category | Verification | Test case | Status |
|---|---|---|---|---|
| NFR-PERF-001 | Performance | k6 load test in CI nightly (target, unmeasured) | TC-NFR-PERF-001 | Not started |
| NFR-PERF-002 | Performance | Maestro + Flashlight-style trace (target, unmeasured) | TC-NFR-PERF-002 | Not started |
| NFR-PERF-003 | Performance | React Profiler benchmark test | TC-NFR-PERF-003 | Not started |
| NFR-PERF-004 | Performance | Socket latency histogram + Playwright two-client test | TC-NFR-PERF-004 | Not started |
| NFR-PERF-005 | Performance | Integration benchmark | TC-NFR-PERF-005 | Not started |
| NFR-PERF-006 | Performance | Lighthouse CI budgets + RUM | TC-NFR-PERF-006 | Not started |
| NFR-PERF-007 | Performance | Device profiling | TC-NFR-PERF-007 | Not started |
| NFR-PERF-008 | Performance | OTel span metrics | TC-NFR-PERF-008 | Not started |
| NFR-REL-001 | Reliability | Uptime probe + SLO dashboard | TC-NFR-REL-001 | Not started |
| NFR-REL-002 | Reliability | Quarterly restore drill | TC-NFR-REL-002 | Not started |
| NFR-REL-003 | Reliability | Crash-injection tests | TC-NFR-REL-003 | Not started |
| NFR-REL-004 | Reliability | Property-based simulation of N clients with random partitions | TC-NFR-REL-004 | Not started |
| NFR-REL-005 | Reliability | Fault-injection integration tests | TC-NFR-REL-005 | Not started |
| NFR-SEC-001 | Security | ASVS checklist review in QA_Audit_Log | TC-NFR-SEC-001 | Not started |
| NFR-SEC-002 | Security | Unit test + config review | TC-NFR-SEC-002 | Not started |
| NFR-SEC-003 | Security | Automated header scan | TC-NFR-SEC-003 | Not started |
| NFR-SEC-004 | Security | gitleaks in CI | TC-NFR-SEC-004 | Not started |
| NFR-SEC-005 | Security | Integration tests | TC-NFR-SEC-005 | Not started |
| NFR-SEC-006 | Security | OSV-Scanner/npm audit + Dependabot | TC-NFR-SEC-006 | Not started |
| NFR-SEC-007 | Security | Exhaustive matrix tests | TC-NFR-SEC-007 | Not started |
| NFR-SEC-008 | Security | Security tests | TC-NFR-SEC-008 | Not started |
| NFR-SEC-009 | Security | Redaction unit tests + log review | TC-NFR-SEC-009 | Not started |
| NFR-SEC-010 | Security | Security tests | TC-NFR-SEC-010 | Not started |
| NFR-PRV-001 | Privacy | Integration tests + purge job audit | TC-NFR-PRV-001 | Not started |
| NFR-PRV-002 | Privacy | Context-builder unit tests + injection corpus | TC-NFR-PRV-002 | Not started |
| NFR-PRV-003 | Privacy | Doc review + purge tests | TC-NFR-PRV-003 | Not started |
| NFR-A11Y-001 | Accessibility | axe-core, manual screen-reader scripts | TC-NFR-A11Y-001 | Not started |
| NFR-A11Y-002 | Accessibility | Design lint + manual | TC-NFR-A11Y-002 | Not started |
| NFR-A11Y-003 | Accessibility | Visual tests | TC-NFR-A11Y-003 | Not started |
| NFR-MNT-001 | Maintainability | Jest coverage + Stryker | TC-NFR-MNT-001 | Not started |
| NFR-MNT-002 | Maintainability | dependency-cruiser in CI | TC-NFR-MNT-002 | Not started |
| NFR-MNT-003 | Maintainability | OpenAPI diff in CI | TC-NFR-MNT-003 | Not started |
| NFR-MNT-004 | Maintainability | PR checklist | TC-NFR-MNT-004 | Not started |
| NFR-SCL-001 | Scalability | Load test (unmeasured target) | TC-NFR-SCL-001 | Not started |
| NFR-SCL-002 | Scalability | Server validation tests | TC-NFR-SCL-002 | Not started |
| NFR-SCL-003 | Scalability | Architecture review | TC-NFR-SCL-003 | Not started |
| NFR-OBS-001 | Observability | OTel integration test | TC-NFR-OBS-001 | Not started |
| NFR-OBS-002 | Observability | Runbook review | TC-NFR-OBS-002 | Not started |
| NFR-CMP-001 | Compatibility | Device matrix | TC-NFR-CMP-001 | Not started |
| NFR-DAT-001 | Data integrity | PostgreSQL 18.7 DDL checks passed. Domain tests pending. See QA_Audit_Log. | TC-NFR-DAT-001 | Not started |
| NFR-DAT-002 | Data integrity | Lint rule + unit tests | TC-NFR-DAT-002 | Not started |
| NFR-COST-001 | Cost | Doc review | TC-NFR-COST-001 | Not started |
| NFR-I18N-001 | Localisation | Lint + pseudo-locale test | TC-NFR-I18N-001 | Not started |

## 3. Module → tables

| Module | Primary tables |
|---|---|
| identity | users, user_preferences, auth_identities, refresh_tokens, auth_tokens, devices |
| trips | trips, trip_members, invitations, audit_events |
| itinerary | itinerary_items, saved_places |
| geo | — (provider ports; cache) |
| ledger | budget_lines, expenses, expense_splits, settlements |
| travel-docs | bookings, documents |
| planner | notes, checklists, checklist_items |
| search | search_embeddings |
| realtime | — (ephemeral) |
| notifications | notifications, devices, outbox_events |
| sync | change_log, processed_operations, sync_conflicts |
| ai | ai_conversations, ai_messages, ai_proposals, ai_usage_daily, search_embeddings |
| platform | idempotency_keys, outbox_events |
| web (landing) | — |

## 4. Business rules

The [SRS](Software_Requirements_Specification.md) defines each rule. Read the assertion as a required check within the listed [test cases](../07-quality-assurance/Test_Cases.md). These are proposed checks. Only the specific database scenarios have recorded execution evidence. Sprint values follow the affected requirements in §1 and indicate when to exercise the rule again.

| Rule | Assertion | Functional requirements | Use cases | Test cases | Sprints |
|---|---|---|---|---|---|
| BR-TRP-01 | Exactly one active Owner after commit or rollback | FR-TRP-001, FR-MEM-003, FR-MEM-004 | UC-04, UC-06 | TC-MEM-004.1, TC-MEM-003.3, TC-DB-001 | S2, S3 |
| BR-TRP-02 | Validate dates, zone and currency, then lock currency after a ledger entry | FR-TRP-001, FR-TRP-003, FR-EXP-001, FR-SET-002 | UC-04, UC-10, UC-11 | TC-TRP-001.1, TC-DB-004, TC-DB-005 | S2, S7, S8 |
| BR-TRP-03 | Reject writes while archived and restrict exit to Owner | FR-TRP-004, FR-MEM-001 | UC-04, UC-06 | TC-TRP-004.1, TC-XC-002 | S2 |
| BR-TRP-04 | Return tombstone before purge and revoke after day 30 | FR-TRP-004, FR-OFF-009 | UC-04, UC-15 | TC-TRP-004.2, TC-OFF-009.2, TC-OFF-009.3 | S2, S6 |
| BR-TRP-05 | Move outlying items to Ideas without losing them | FR-TRP-003, FR-ITN-001 | UC-04, UC-07 | TC-TRP-003.1, TC-TRP-003.3 | S2, S4 |
| BR-MEM-01 | Apply one permission matrix across channels | FR-MEM-001, FR-RT-003, FR-OFF-002, FR-AI-004 | UC-06, UC-15, UC-17, UC-21 | TC-MEM-001.2, TC-XC-002, TC-AI-003.3 | S2, S3, S5, S12 |
| BR-MEM-02 | Reserve administration for Owner and allow Editor placeholders | FR-MEM-003, FR-MEM-004, FR-MEM-005, FR-INV-001, FR-INV-002, FR-TRP-004 | UC-04, UC-05, UC-06 | TC-MEM-001.1, TC-MEM-005.2, TC-XC-002 | S2, S3, — |
| BR-MEM-03 | Revoke immediately and preserve ledger attribution | FR-MEM-003, FR-MEM-006, FR-OFF-009, FR-RT-003 | UC-06, UC-15, UC-17 | TC-MEM-003.2, TC-MEM-006.1, TC-OFF-009.1 | S3, S6 |
| BR-MEM-04 | One active membership and no placeholder access | FR-MEM-005, FR-INV-003 | UC-05, UC-06 | TC-DB-002, TC-DB-003, TC-DB-019, TC-MEM-005.2 | S3, — |
| BR-INV-01 | Hash tokens, match verified email and exclude Owner | FR-INV-001, FR-INV-002, FR-INV-003, FR-INV-005 | UC-05 | TC-INV-001.2, TC-INV-005.1, TC-MEM-001.1 | S3, — |
| BR-INV-02 | Check expiry and consume the last available use atomically | FR-INV-001, FR-INV-002, FR-INV-003 | UC-05 | TC-INV-002.1, TC-INV-003.1 | S3, — |
| BR-ITN-01 | Compare position bytewise and break ties by ID | FR-ITN-001, FR-ITN-003 | UC-07 | TC-ITN-001.1, TC-ITN-003.2, TC-DB-022 | S4 |
| BR-ITN-02 | Persist local time and warn on overlap | FR-ITN-002, FR-ITN-004 | UC-07 | TC-ITN-004.1, TC-ITN-004.2 | S4 |
| BR-ITN-03 | Keep the item snapshot after unlink | FR-ITN-005, FR-PLC-002 | UC-07, UC-08 | TC-ITN-005.1, TC-ITN-005.2 | — |
| BR-ITN-04 | Separate 30-day restore from 90-day retention | FR-ITN-006, FR-OFF-006 | UC-07, UC-16 | TC-ITN-006.1, TC-OFF-006.2 | S4, S6 |
| BR-EXP-01 | Use integer minor units at the currency exponent | FR-EXP-001, FR-EXP-003, FR-BUD-001 | UC-10, UC-12 | TC-EXP-003.1, TC-XC-013 | S7, S10, — |
| BR-EXP-02 | Require positive amount, splits and active participants | FR-EXP-001, FR-MEM-005 | UC-06, UC-10 | TC-EXP-001.1, TC-DB-008 | S7, — |
| BR-EXP-03 | Both split totals must reconcile at commit | FR-EXP-001, FR-EXP-002, FR-EXP-004 | UC-10 | TC-EXP-002.3, TC-DB-006, TC-DB-007, TC-DB-009 | S7 |
| BR-EXP-04 | Allocate residual units by remainder then member ID | FR-EXP-002 | UC-10 | TC-EXP-002.1, TC-XC-013 | S7 |
| BR-EXP-05 | Confirm the FX rate and round half to even | FR-EXP-003 | UC-10 | TC-EXP-003.2, TC-DB-010, TC-XC-013 | S10 |
| BR-EXP-06 | Check 10,000 basis points, positive weights and exact totals | FR-EXP-002 | UC-10 | TC-EXP-002.1, TC-EXP-002.2 | S7 |
| BR-EXP-07 | Allocate base units from original shares | FR-EXP-002, FR-EXP-003 | UC-10 | TC-EXP-002.1, TC-EXP-003.2, TC-XC-013 | S7, S10 |
| BR-SET-01 | Exclude deleted expenses and unconfirmed settlements, sum to zero | FR-EXP-005, FR-EXP-004, FR-SET-003 | UC-10, UC-11 | TC-EXP-005.2, TC-EXP-005.4, TC-DB-018 | S7, S8 |
| BR-SET-02 | Check actor, initial state and legal transitions | FR-SET-002, FR-SET-003 | UC-11 | TC-SET-002.1, TC-SET-003.2, TC-DB-012, TC-DB-020 | S8 |
| BR-SET-03 | Reject foreign currency and edits, correct by cancellation or counter-entry | FR-SET-002, FR-SET-003 | UC-11 | TC-SET-002.2, TC-SET-003.1 | S8 |
| BR-SET-04 | Suggest transfers without persisting them | FR-SET-001 | UC-11 | TC-SET-001.1, TC-SET-001.2 | S8 |
| BR-DOC-01 | Limit sensitive files to uploader and omit from context | FR-DOC-002, FR-AI-012 | UC-13, UC-20 | TC-DOC-002.1, TC-DB-013, TC-DB-021, TC-AI-012.2 | S11, — |
| BR-DOC-02 | Check file signature, 20 MiB cap and five-minute private link | FR-DOC-001, FR-DOC-002 | UC-13 | TC-DOC-001.2, TC-DOC-002.1, TC-DB-014 | — |
| BR-SYNC-01 | Ignore device clock skew when replaying writes | FR-OFF-003, FR-OFF-005 | UC-15, UC-16 | TC-OFF-005.3, TC-XC-011 | S6 |
| BR-SYNC-02 | Require base version on updates and increment once per accepted mutation | FR-OFF-002, FR-OFF-005, FR-ITN-002 | UC-07, UC-15, UC-16 | TC-ITN-002.2, TC-OFF-005.2 | S4, S5, S6 |
| BR-SYNC-03 | Roll back sequence allocation with failed writes and pull without gaps | FR-OFF-003, FR-OFF-004 | UC-15 | TC-XC-009, TC-XC-011 | S6 |
| BR-SYNC-04 | Replay the stored result within 30 days | FR-OFF-004 | UC-15 | TC-OFF-004.1, TC-OFF-004.2 | S6 |
| BR-SYNC-05 | Merge disjoint fields and surface conflicting text or money | FR-OFF-005, FR-EXP-004 | UC-10, UC-16 | TC-OFF-005.1, TC-OFF-005.2, TC-EXP-004.2 | S6, S7 |
| BR-SYNC-06 | Rebuild after compaction with outbox intact or purge on revocation | FR-OFF-008, FR-OFF-009 | UC-15 | TC-OFF-008.1, TC-OFF-009.2 | S6 |
| BR-AI-01 | Complete core flows without provider calls | FR-AI-001, FR-AI-002 | UC-19 | TC-AI-001.2, TC-AI-001.3, TC-AI-002.2 | S11, S13 |
| BR-AI-02 | Require approval and recheck permissions | FR-AI-004, FR-AI-005, FR-AI-002 | UC-19, UC-21 | TC-AI-004.3, TC-AI-005.2, TC-AI-002.2 | S12, S13 |
| BR-AI-03 | Remove sensitive documents and personal identifiers before inference | FR-AI-012, FR-DOC-002, FR-AI-006, FR-AI-002 | UC-13, UC-19, UC-20, UC-22 | TC-AI-012.2, TC-AI-006.3, TC-XC-017, TC-AI-002.2 | S11, S13, — |
| BR-AI-04 | Reject unknown IDs, skip stale targets and expire after 24 hours | FR-AI-004, FR-AI-005, FR-AI-002 | UC-19, UC-21 | TC-AI-004.2, TC-AI-005.1, TC-AI-002.2 | S12, S13 |
| BR-AI-05 | Enforce daily budget, six steps and 60-second timeout | FR-AI-011, FR-AI-003, FR-AI-002 | UC-19, UC-20 | TC-AI-011.1, TC-AI-011.3, TC-AI-003.1, TC-AI-002.2 | S11, S12, S13 |
| BR-USR-01 | Block shared ownership and honour the 14-day grace period | FR-USR-004, FR-MEM-004 | UC-06, UC-24 | TC-USR-004.1, TC-XC-018 | S3, S9 |
| BR-NTF-01 | Keep in-app records unless muted and route by channel preference | FR-USR-003, FR-NTF-001, FR-NTF-002, FR-NTF-003 | UC-18 | TC-USR-003.1, TC-USR-003.2 | S10, — |
| BR-LIM-01 | At each trip cap race two creates for the last slot, accept one and reject overflow without side effects | FR-INV-003, FR-MEM-005, FR-ITN-002, FR-EXP-001, FR-PLC-001, FR-DOC-001 | UC-05, UC-06, UC-07, UC-08, UC-10, UC-13 | TC-XC-019, TC-EXP-001.1, TC-DOC-001.1 | S3, S4, S7, — |

## 5. Coverage summary (computed)

| Check | Result |
|---|---|
| Functional requirements | 112 |
| …with ≥1 use case | 112 |
| …with acceptance criteria | 112 |
| …with ≥1 test case | 112 |
| API operations in openapi.yaml | 128 |
| …traced to ≥1 requirement | 128 |
| Functional requirements assigned to a sprint | 64 / 112 targeted in S0–S13, 48 later improvements |
| NFRs with a test case | 43 / 43 |
| Business rules | 42 |
| …mapped to functional requirements | 42 / 42 |
| …with ≥1 use case | 42 / 42 |
| …with ≥1 test case | 42 / 42 |
| …with a sprint or explicit deferral | 42 / 42 |
