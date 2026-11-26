# Changelog

## [1.0.0] - 2026-11-25

### Added
- Monorepo setup with Bun workspaces (`apps/mobile`, `packages/domain`, `packages/contracts`, `packages/config`).
- Pure TypeScript progression engine (`packages/domain`) with deterministic XP curve, E-to-S ranks, 5 attributes, 6 milestone bosses, equipment bonus caps, streaks, rest-day policy, and non-destructive penalties.
- Shared Zod contracts and repository interfaces (`packages/contracts`).
- PostgreSQL / Supabase migrations, RLS policies, transactional RPCs, and seed catalog (`supabase/`).
- Expo SDK 58 Android-first mobile application (`apps/mobile`) with SQLite offline-first persistence, outbox sync queue, dark futuristic System UI, and full feature flows (Onboarding, Dashboard, Quests, Tasks, Focus Timer, Boss Arena, Store & Inventory, Analytics, Settings & Data Export/Deletion).
