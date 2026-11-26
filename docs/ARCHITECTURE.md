# ARISE 1.0.0 — Architecture

## 1. Monorepo Structure
- `apps/mobile`: Expo SDK 58 + React Native + Expo Router + Zustand + TanStack Query + Expo SQLite.
- `packages/domain`: Pure TypeScript game rules, XP/rank/attribute/boss/store/streak math. Zero React, SQLite, or Supabase imports.
- `packages/contracts`: Zod schemas, shared DTOs, and repository interfaces.
- `packages/config`: Shared ESLint/TypeScript presets.
- `supabase/`: PostgreSQL migrations, RLS policies, transactional RPCs, and seed data.

## 2. Layering & Dependency Rules
```text
Screens (app/, src/features/)
  → State / Hooks (TanStack Query + Zustand)
    → Repository Interfaces (packages/contracts)
      ├── Local SQLite Repository (apps/mobile/src/db/)
      └── Remote Supabase Repository + Outbox Sync (apps/mobile/src/sync/)
    → Pure Domain Engine (packages/domain)
```

## 3. Key Invariants
- **Offline-first**: Every action validates against `packages/domain`, writes atomically to SQLite, appends to `sync_operations` outbox, and updates UI immediately.
- **Server-authoritative sync**: When authenticated and online, outbox operations invoke transactional Supabase RPCs with `idempotency_key` deduplication.
- **No direct Supabase calls in UI**: Screens only interact with repositories and TanStack Query hooks.
