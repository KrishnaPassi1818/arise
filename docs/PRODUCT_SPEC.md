# ARISE 1.0.0 — Product Specification

## 1. Vision
ARISE turns real-life personal improvement into a deterministic, offline-capable progression system. Users create a Hunter profile, select a life profile (`student`, `general`, or `custom`), complete daily and custom quests, manage prioritized tasks, run deep-work focus sessions, develop five core attributes, earn XP and Gold, acquire capped equipment, and defeat six milestone bosses to advance from **E-Rank** to **S-Rank**.

## 2. Personas
- **Student**: Prioritizes study blocks, problem-solving, reading, and exam preparation (`Intelligence`, `Sense`, `Discipline`).
- **General**: Balanced daily structure covering fitness, health, career, and personal commitments (`Strength`, `Vitality`, `Discipline`).
- **Custom**: User-defined baseline goals, rest days, and custom quest templates.

## 3. Must-Ship v1.0.0 Features
1. **Onboarding & Hunter Identity**: System initialization sequence, local-only or account-backed identity, profile selection, IANA timezone, week start, rest days, penalty toggle, and mechanics briefing.
2. **Hunter Dashboard (`System`)**: Level, rank, XP bar, Gold balance, 5 attributes, today's quests, active focus timer status, streak/weekly progress, next boss gate, and quick actions.
3. **Quest Engine (`Quests`)**: Profile-based daily quests, recurring habits, custom one-time quests, 6 categories, difficulty tiers, timezone-aware daily reset, rest-day support, reward preview, and quest history.
4. **Tasks**: CRUD, Low/Medium/High priority, effort estimate, category, optional due date, idempotent XP reward (no duplicate rewards on reopen).
5. **Focus Timer**: Configurable focus/break durations, timestamp-based background-safe state machine, optional task/quest link, local notifications, minimum duration validation, `Sense` + XP rewards.
6. **Attributes & Progression**: `Strength`, `Vitality`, `Intelligence`, `Discipline`, `Sense`; deterministic XP curve; E–S ranks requiring both level and boss defeat; non-destructive penalties.
7. **Boss Arena (`Arena`)**: 6 original milestone bosses with transparent level, attribute, streak, and real-world challenge checklists.
8. **Gold & Store**: Wallet, append-only ledger, curated equipment catalog (weapon, armor, accessory, rune), equip/unequip slots, capped passive bonuses.
9. **Analytics**: Daily/weekly completion, XP & attribute totals, focus minutes, completion rate, streak calendar.
10. **Settings & Account**: Profile editing, dark/light theme, reduced motion, haptics, notification preferences, rest days, JSON data export, sync status, local/account deletion.
