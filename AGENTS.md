# AGENTS.md — ARISE Collaboration & Ownership Contract

## Roles & Ownership

| Role | Ownership | Must Not Independently Change |
| :--- | :--- | :--- |
| **A0 — Orchestrator** | Phase gates, integration, `docs/DECISIONS.md` | Domain logic without review |
| **A1 — Product / UX** | `docs/PRODUCT_SPEC.md`, `docs/UX_FLOWS.md`, copy | App architecture |
| **A2 — Mobile Foundation** | `apps/mobile/app/`, `apps/mobile/src/theme/`, `apps/mobile/src/components/` | Database migrations |
| **A3 — Backend / Database** | `supabase/migrations/`, `supabase/seed.sql`, `supabase/functions/` | Mobile screens |
| **A4 — Domain / Game Engine** | `packages/domain/`, `packages/contracts/`, `docs/GAME_BALANCE.md` | UI or direct DB access |
| **A5 — Feature Engineer** | `apps/mobile/src/features/` | Shared contracts without approval |
| **A6 — Offline / Sync** | `apps/mobile/src/db/`, `apps/mobile/src/sync/` | Reward policy |
| **A7 — QA / Security** | Tests, RLS verification, `docs/TEST_PLAN.md`, `docs/SECURITY.md` | Unreviewed production behavior |

## Architectural Rules

1. UI components never call Supabase directly; all data flows through repository interfaces.
2. `packages/domain` must remain pure TypeScript with zero React, SQLite, or Supabase imports.
3. All XP, Gold, rank, and inventory changes go through the immutable `reward_ledger` transaction model.
4. Never trust client-provided XP, Gold, level, price, bonus, or boss-defeat status on the server.
5. Never expose `SUPABASE_SERVICE_ROLE_KEY` in `apps/mobile`.
6. Enable RLS on every user-owned table in PostgreSQL.
