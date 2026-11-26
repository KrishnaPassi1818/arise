# ARISE 1.0.0 — Game Balance Specification (`v1.0.0`)

Single source of truth for deterministic progression rules implemented in `packages/domain`.

## 1. XP & Level Curve
- XP required to advance from `level` to `level + 1`:
  $$\text{xpForNextLevel}(L) = 100 + (L - 1) \times 25$$
- Level 1 → 2: 100 XP; Level 10 → 11: 325 XP; Level 30 → 31: 825 XP.

## 2. Quest Rewards
| Difficulty | Base XP | Base Gold | Primary Attribute Gain |
| :--- | :---: | :---: | :---: |
| `small` | 10 | 4 | +1 |
| `medium` | 20 | 8 | +2 |
| `large` | 35 | 14 | +3 |
| `major` | 50 | 20 | +4 |

### Category → Attribute Mapping
- `fitness` → `strength`
- `health` → `vitality`
- `study` → `intelligence`
- `career` → `discipline`
- `personal` → `discipline`
- `custom` → `discipline` (or user-selected attribute)

## 3. Task Rewards
| Priority | XP | Gold | Attribute |
| :--- | :---: | :---: | :---: |
| `low` | 8 | 3 | +1 (`discipline`) |
| `medium` | 15 | 6 | +1 (`discipline`) |
| `high` | 25 | 10 | +2 (`discipline`) |

Duplicate protection: Tasks record `reward_claimed_at`. Reopening and re-completing a task never grants a second reward.

## 4. Focus Session Rewards
- Minimum valid duration: **15 minutes** (900 seconds).
- Reward: `1 XP per 2 minutes` (capped at 45 XP per session), `Gold = floor(XP / 3)`, `Sense = +1` (15–39 min) or `+2` (40+ min).

## 5. Equipment Bonus Caps
- Maximum global XP multiplier bonus from all equipped items: **+25%** (`0.25`).
- Maximum global Gold multiplier bonus from all equipped items: **+25%** (`0.25`).
- Bonuses stack additively and are clamped at the cap.

## 6. Hunter Ranks & Six Milestone Bosses
Rank advancement requires **both** the minimum level and defeating the corresponding gate boss:

| Rank Transition | Gate Boss | Min Level | Attribute Requirements | Real-World Challenge |
| :--- | :--- | :---: | :--- | :--- |
| **E → D** | **Iron Sentinel** | 3 | STR ≥ 4, VIT ≥ 4, DIS ≥ 4 | 3-day consistency + 2 focus sessions + 1 fitness/health quest |
| **D → C** | **Archive Warden** | 7 | INT ≥ 8, SEN ≥ 7, DIS ≥ 8 | 5-day streak + 120 focus mins + 3 study/career quests |
| **C → B** | **Crimson Stalker** | 12 | STR ≥ 12, VIT ≥ 12, DIS ≥ 14 | 7-day streak + 5 high-priority tasks + 300 focus mins |
| **B → A** | **Obsidian Sovereign** | 18 | All attributes ≥ 16 | 14-day streak + 10 major/large quests + 600 focus mins |
| **A → S** | **Astral Monarch** | 25 | All attributes ≥ 24 | 21-day streak + 1500 focus mins + 20 quests |
| **S Mastery** | **Apex Shadow** | 32 | All attributes ≥ 35 | 30-day streak + 2500 focus mins + 50 tasks |

## 7. Streaks & Non-Destructive Penalties
- Completing ≥ 1 quest or ≥ 1 valid focus session on a day advances/preserves the streak.
- Configured **rest days** preserve the streak automatically without requiring completions.
- Missing a non-rest day expires unfinished daily quests and resets `current_streak` to `0` (if penalties are enabled), **never** deducting earned XP, Gold, or attributes.
