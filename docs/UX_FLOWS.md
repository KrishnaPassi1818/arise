# ARISE 1.0.0 — UX Flows & Navigation Map

## 1. Primary Bottom Navigation
1. **System** (`/(tabs)/index`) — Hunter status, today's quests, active focus banner, streak, next boss objective, quick actions.
2. **Quests** (`/(tabs)/quests`) — Daily, recurring, and custom quests + integrated Tasks & Focus launcher.
3. **Arena** (`/(tabs)/arena`) — Rank progression overview and 6 milestone bosses.
4. **Hunter** (`/(tabs)/hunter`) — Attributes, equipment inventory, Gold store, and analytics.
5. **Settings** (`/(tabs)/settings`) — Profile, timezone, rest days, notifications, theme, sync status, export/delete.

## 2. Modal / Stack Routes
- `/onboarding` — Multi-step System Initialization (Welcome → Identity Mode → Role & Goals → Timezone & Rest Days → Briefing → Activate).
- `/tasks` — Prioritized task manager & editor.
- `/focus` — Background-safe Pomodoro focus timer & session history.
- `/store` — Curated Gold Store & item inspection.
- `/analytics` — Detailed completion charts, attribute trends, and streak grid.

## 3. Onboarding Flow
1. **System Initialization**: Explains ARISE principles (offline-first, fair progression, no manipulative mechanics).
2. **Identity Choice**: Continue in **Local-Only Mode** (generates local UUID) or **Sign In / Create Account** (Supabase Auth, optional link later).
3. **Profile & Goals**: Choose `Student`, `General`, or `Custom`; enter Hunter name.
4. **Schedule & Agency**: Auto-detect IANA timezone, choose rest days (e.g., Sunday), toggle non-destructive penalties.
5. **Briefing & Activation**: Preview XP, Gold, Rank E→S, and Boss Gates → Initialize Hunter & seed initial daily quests.
