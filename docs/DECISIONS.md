# ARISE 1.0.0 — Architecture Decision Records

## ADR-001: Bun Workspaces + Expo SDK 58
- **Decision**: Use Bun workspaces (`apps/mobile`, `packages/*`) and Expo SDK 58 with Expo Router.
- **Rationale**: Single lockfile (`bun.lock`), fast TypeScript execution and testing (`bun test`), and current Expo SDK compatibility.

## ADR-002: Pure Domain Package (`packages/domain`)
- **Decision**: Isolate all progression, XP, rank, boss, store, and streak rules in `packages/domain` with zero platform imports.
- **Rationale**: Deterministic unit testing, 365-day simulation, and exact parity with PostgreSQL RPCs.

## ADR-003: SQLite + Outbox Queue for Offline-First
- **Decision**: Persist all user state locally in `expo-sqlite` and enqueue mutations in `sync_operations` with exponential backoff and `idempotency_key`.
- **Rationale**: Core daily loop works in airplane mode and reconciles safely without duplicate rewards.
