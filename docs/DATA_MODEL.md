# ARISE 1.0.0 — Data Model

## Core Entities
1. `profiles` — `id` (UUID), `auth_user_id`, `hunter_name`, `role` (`student` | `general` | `custom`), `timezone` (IANA string), `week_start`, `rest_days` (int[]), `penalties_enabled`, `onboarding_completed`.
2. `hunter_stats` — `user_id`, `level`, `total_xp`, `gold`, `rank` (`E`–`S`), `strength`, `vitality`, `intelligence`, `discipline`, `sense`, `current_streak`, `longest_streak`.
3. `quests` — Quest templates and custom definitions (`category`, `difficulty`, `recurrence`, `target_role`, `estimated_minutes`).
4. `quest_instances` — Dated quest instances (`quest_id`, `user_id`, `scheduled_date`, `status`: `available` | `active` | `completed` | `skipped` | `expired`).
5. `quest_completions` — Immutable completion records (`instance_id`, `idempotency_key`, `completed_at`, `client_event_at`).
6. `tasks` — User tasks (`title`, `priority`: `low` | `medium` | `high`, `category`, `estimated_minutes`, `due_date`, `status`, `reward_claimed_at`).
7. `focus_sessions` — Timestamp-based focus sessions (`started_at`, `paused_at`, `total_paused_ms`, `target_minutes`, `actual_minutes`, `status`, `linked_task_id`, `linked_quest_id`).
8. `bosses` — 6 milestone boss definitions (`slug`, `name`, `rank_gate`, `min_level`, `required_attributes`, `challenge_checklist`, `xp_reward`, `gold_reward`).
9. `hunter_bosses` — User boss progress (`boss_id`, `status`: `locked` | `available` | `in_progress` | `defeated`, `checklist_progress`, `defeated_at`).
10. `inventory_items` — Store catalog (`slug`, `name`, `slot`, `rarity`, `price_gold`, `xp_bonus_pct`, `gold_bonus_pct`, `attribute_bonus`).
11. `user_inventory` — Owned items (`item_id`, `equipped`, `purchased_at`).
12. `reward_ledger` — Append-only ledger (`user_id`, `source_type`, `source_id`, `idempotency_key`, `xp_delta`, `gold_delta`, `attribute_deltas`, `reason`).
13. `streak_records` — Daily activity records (`user_id`, `activity_date`, `quests_completed`, `is_rest_day`, `streak_preserved`).
14. `notification_preferences` — Reminder window, quiet hours, focus/quest toggles.
15. `sync_operations` — Outbox queue (`id`, `operation_type`, `payload`, `idempotency_key`, `status`, `attempts`, `next_retry_at`, `last_error`).
