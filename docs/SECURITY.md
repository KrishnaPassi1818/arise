# ARISE 1.0.0 — Security & Privacy

1. **Row-Level Security (RLS)**: Enabled on all 13 user-owned tables (`auth.uid() = user_id`). Catalog tables (`bosses`, `inventory_items`) are read-only for authenticated users.
2. **Server-Authoritative Rewards**: Client never sends XP, Gold, or price values to RPCs; PostgreSQL RPCs compute rewards from trusted definitions and `reward_ledger` enforces `UNIQUE (user_id, idempotency_key)`.
3. **Secrets Isolation**: Only `EXPO_PUBLIC_SUPABASE_URL` and `EXPO_PUBLIC_SUPABASE_ANON_KEY` are exposed to the mobile app. `SUPABASE_SERVICE_ROLE_KEY` is never bundled.
4. **Secure Local Storage**: Auth session tokens are stored via `expo-secure-store` (with safe fallback on web).
5. **Minimal Permissions**: No location, contacts, health, or background activity permissions requested in v1.0.0.
6. **Data Ownership**: Full JSON export and local/account deletion flows are built into Settings.
