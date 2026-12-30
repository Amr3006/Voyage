# Voyage · CV and interview notes

## CV bullets

- Built a collaborative trip planner with Next.js, Expo, NestJS and PostgreSQL. Verified durable SQLite edits across an Android emulator restart and exercised 10,000 seeded sync schedules.
- Implemented multi-currency splits with integer arithmetic and database constraints. Validated allocation, settlement and end-to-end money calculations against 42,000 generated cases.
- Built an opt-in itinerary assistant with private proposals, per-operation approval and stale-target checks. Verified 101 proposed stops across 30 deterministic planning fixtures.

Use the [30 December test record](../07-quality-assurance/QA_Audit_Log.md) and [fixture definitions](../../evals/results/s13.md) when citing these figures. All counts describe synthetic tests.

## A short interview answer

“I built Voyage around a question that matters when people travel together. If I record something on a train and lose signal halfway through saving, what will everyone see when I reconnect? The phone commits the edit with its outbox entry. The server recognises a retry, and the phone pulls anything it missed. I tested that by cutting API access, adding a stop, killing the app and checking the database after reconnect. The stop appeared once.”

## Follow-up questions

**Why distinguish an acknowledgement from a cursor?** A reply tells me about my operation. Another traveller may have written something just before it. Advancing the cursor to my write would hide that earlier edit.

**What would you demonstrate under contention?** Submit two decisions against one pending payment. Show one terminal outcome and verify the ledger. A viewer can respond to their own receipt without gaining general edit rights.

**How did you debug the scheduling failure?** The tests used hours and minutes. PostgreSQL returned seconds too. Parsing the entire suffix as a number made interval comparisons fail. I reproduced the wrong 09:00 recommendation and verified noon after the correction.

**Why keep AI optional?** A failed request should leave the trip usable. The assistant proposes bounded edits, and approval rechecks permissions and targets. The local score measures deterministic contracts. It says nothing about the usefulness of live model output.

**What would you validate next?** Physical-device recovery and screen readers, prolonged mixed-write load, backups through expiry, external identity assurance and independent human evaluation. I would keep the local demo available while those gates remain open.
