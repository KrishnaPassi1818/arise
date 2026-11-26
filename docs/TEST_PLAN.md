# ARISE 1.0.0 — Test Plan

## 1. Unit Tests (`packages/domain` & `packages/contracts`)
- XP curve and multi-level-up boundary tests.
- Rank eligibility and boss prerequisite evaluation.
- Quest, task, and focus reward calculations.
- Equipment stacking caps (25% max XP/Gold).
- Streak preservation on rest days and non-destructive penalty behavior.
- Idempotency key deduplication and negative/overflow exploit guards.
- 30, 90, 180, and 365-day progression simulation (`bun run simulate:progression`).

## 2. Database & RLS Tests (`supabase/tests/rls_and_rpc_test.sql`)
- Cross-user isolation checks between User A and User B.
- Duplicate `idempotency_key` replay tests on `complete_quest`, `complete_task`, `purchase_item`, and `defeat_boss`.
- Insufficient Gold purchase rejection.

## 3. Mobile & Offline Verification
- TypeScript strict check across all workspaces (`bun run typecheck`).
- Local SQLite schema migration, outbox enqueue, and reconnect sync simulation.
