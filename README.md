# ARISE — Life Progression System (`1.0.0`)

ARISE is an Android-first, offline-capable personal progression application inspired by progression fantasy systems. Users build a Hunter profile, complete daily and custom quests, track deep-work focus sessions, develop five core attributes, earn XP and Gold, acquire equipment, and defeat six milestone bosses to advance from **E-Rank** to **S-Rank**.

## Architecture

```text
arise/
├── apps/mobile/          # Expo + React Native + Expo Router + SQLite
├── packages/
│   ├── contracts/        # Zod schemas, DTOs, and repository interfaces
│   ├── domain/           # Pure deterministic progression, quest, boss, and store rules
│   └── config/           # Shared TypeScript configuration
├── supabase/
│   ├── migrations/       # PostgreSQL schema, RLS policies, and transactional RPCs
│   ├── seed.sql          # Initial quest templates, 6 bosses, and store catalog
│   └── tests/            # RLS & RPC verification SQL
└── docs/                 # Product, UX, architecture, balance, security, and test docs
```

## Quick Start

```bash
# Install workspace dependencies
bun install

# Run domain & contract unit tests
bun test

# Run 30/90/180/365-day progression simulation
bun run simulate:progression

# Start Expo dev server
bun run dev:mobile
```

## Core Principles

1. **Real progress over virtual grinding** — XP represents completed effort.
2. **Offline-capable by design** — SQLite + outbox queue allow full daily loop usage offline.
3. **Fair, deterministic progression** — All rules live in `packages/domain` and are mirrored in Supabase SQL RPCs.
4. **Non-destructive penalties** — Missed quests break streaks/bonuses without deducting earned XP, Gold, or attributes.
5. **Data ownership** — Full JSON export and local/account deletion supported.
