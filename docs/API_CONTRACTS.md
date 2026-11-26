# ARISE 1.0.0 — API & Mutation Contracts

All logical operations are defined as Zod schemas in `packages/contracts` and enforced server-side via Supabase RLS and PostgreSQL RPCs.

## Core Operations
- `profile.bootstrap` — Create or load Hunter profile and stats (idempotent).
- `profile.update` — Update Hunter name, role, timezone, rest days, penalty toggle.
- `quest.getDaily` — Ensure and fetch daily quest instances for the Hunter's local date.
- `quest.create` — Create custom or recurring quest.
- `quest.complete` — Idempotent quest completion; derives reward server-side; writes `reward_ledger`.
- `quest.skip` — Mark quest instance as `skipped` (no reward).
- `task.create` / `task.update` / `task.complete` — Task lifecycle with `reward_claimed_at` guard.
- `focus.start` / `focus.finish` — Timestamp-based focus session lifecycle; validates minimum 15-minute duration.
- `boss.getAvailable` / `boss.completeChallenge` — Evaluates level, attribute, and checklist prerequisites before marking defeated and granting rewards.
- `store.getCatalog` / `store.purchase` / `inventory.equip` — Server-authoritative Gold deduction and slot equip rules.
- `sync.pushOperations` / `sync.pullChanges` — Outbox reconciliation with `idempotency_key`.
