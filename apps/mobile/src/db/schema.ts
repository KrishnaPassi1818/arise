import * as SQLite from "expo-sqlite";

const CURRENT_DB_VERSION = 1;

let dbInstance: SQLite.SQLiteDatabase | null = null;

export async function getDatabase(): Promise<SQLite.SQLiteDatabase> {
  if (dbInstance) return dbInstance;
  const db = await SQLite.openDatabaseAsync("arise_local.db");
  await migrateDatabase(db);
  dbInstance = db;
  return db;
}

export async function resetDatabaseConnection(): Promise<void> {
  if (dbInstance) {
    await dbInstance.closeAsync();
    dbInstance = null;
  }
}

async function migrateDatabase(db: SQLite.SQLiteDatabase): Promise<void> {
  await db.execAsync("PRAGMA journal_mode = WAL;");
  const versionRow = await db.getFirstAsync<{ user_version: number }>(
    "PRAGMA user_version;",
  );
  const currentVersion = versionRow?.user_version ?? 0;

  if (currentVersion < 1) {
    await db.execAsync(`
      CREATE TABLE IF NOT EXISTS profiles (
        id TEXT PRIMARY KEY,
        auth_user_id TEXT,
        hunter_name TEXT NOT NULL,
        role TEXT NOT NULL,
        timezone TEXT NOT NULL,
        week_start INTEGER NOT NULL DEFAULT 1,
        rest_days TEXT NOT NULL DEFAULT '[0]',
        penalties_enabled INTEGER NOT NULL DEFAULT 1,
        daily_quest_load INTEGER NOT NULL DEFAULT 4,
        onboarding_completed INTEGER NOT NULL DEFAULT 0,
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL
      );

      CREATE TABLE IF NOT EXISTS hunter_stats (
        user_id TEXT PRIMARY KEY,
        level INTEGER NOT NULL DEFAULT 1,
        total_xp INTEGER NOT NULL DEFAULT 0,
        gold INTEGER NOT NULL DEFAULT 0,
        rank TEXT NOT NULL DEFAULT 'E',
        strength INTEGER NOT NULL DEFAULT 1,
        vitality INTEGER NOT NULL DEFAULT 1,
        intelligence INTEGER NOT NULL DEFAULT 1,
        discipline INTEGER NOT NULL DEFAULT 1,
        sense INTEGER NOT NULL DEFAULT 1,
        current_streak INTEGER NOT NULL DEFAULT 0,
        longest_streak INTEGER NOT NULL DEFAULT 0,
        last_active_date TEXT,
        updated_at TEXT NOT NULL
      );

      CREATE TABLE IF NOT EXISTS quests (
        id TEXT PRIMARY KEY,
        user_id TEXT,
        title TEXT NOT NULL,
        description TEXT NOT NULL DEFAULT '',
        category TEXT NOT NULL,
        difficulty TEXT NOT NULL,
        recurrence TEXT NOT NULL,
        estimated_minutes INTEGER NOT NULL DEFAULT 25,
        target_attribute TEXT NOT NULL,
        is_template INTEGER NOT NULL DEFAULT 0,
        is_active INTEGER NOT NULL DEFAULT 1,
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL
      );

      CREATE TABLE IF NOT EXISTS quest_instances (
        id TEXT PRIMARY KEY,
        user_id TEXT NOT NULL,
        quest_id TEXT NOT NULL,
        title TEXT NOT NULL,
        description TEXT NOT NULL,
        category TEXT NOT NULL,
        difficulty TEXT NOT NULL,
        estimated_minutes INTEGER NOT NULL,
        target_attribute TEXT NOT NULL,
        scheduled_date TEXT NOT NULL,
        status TEXT NOT NULL DEFAULT 'available',
        completed_at TEXT,
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL,
        UNIQUE(user_id, quest_id, scheduled_date)
      );

      CREATE TABLE IF NOT EXISTS tasks (
        id TEXT PRIMARY KEY,
        user_id TEXT NOT NULL,
        title TEXT NOT NULL,
        notes TEXT NOT NULL DEFAULT '',
        priority TEXT NOT NULL DEFAULT 'medium',
        category TEXT NOT NULL DEFAULT 'personal',
        estimated_minutes INTEGER NOT NULL DEFAULT 20,
        due_date TEXT,
        status TEXT NOT NULL DEFAULT 'todo',
        reward_claimed_at TEXT,
        completed_at TEXT,
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL,
        deleted_at TEXT
      );

      CREATE TABLE IF NOT EXISTS focus_sessions (
        id TEXT PRIMARY KEY,
        user_id TEXT NOT NULL,
        label TEXT NOT NULL DEFAULT 'Deep Work',
        target_minutes INTEGER NOT NULL,
        break_minutes INTEGER NOT NULL DEFAULT 5,
        status TEXT NOT NULL,
        started_at TEXT NOT NULL,
        paused_at TEXT,
        total_paused_ms INTEGER NOT NULL DEFAULT 0,
        ended_at TEXT,
        actual_minutes INTEGER NOT NULL DEFAULT 0,
        linked_task_id TEXT,
        linked_quest_id TEXT,
        reward_claimed INTEGER NOT NULL DEFAULT 0,
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL
      );

      CREATE TABLE IF NOT EXISTS hunter_bosses (
        id TEXT PRIMARY KEY,
        user_id TEXT NOT NULL,
        boss_id TEXT NOT NULL,
        status TEXT NOT NULL DEFAULT 'locked',
        checklist_progress TEXT NOT NULL DEFAULT '{}',
        defeated_at TEXT,
        updated_at TEXT NOT NULL,
        UNIQUE(user_id, boss_id)
      );

      CREATE TABLE IF NOT EXISTS user_inventory (
        id TEXT PRIMARY KEY,
        user_id TEXT NOT NULL,
        item_id TEXT NOT NULL,
        equipped INTEGER NOT NULL DEFAULT 0,
        purchased_at TEXT NOT NULL,
        UNIQUE(user_id, item_id)
      );

      CREATE TABLE IF NOT EXISTS reward_ledger (
        id TEXT PRIMARY KEY,
        user_id TEXT NOT NULL,
        source_type TEXT NOT NULL,
        source_id TEXT NOT NULL,
        idempotency_key TEXT NOT NULL,
        xp_delta INTEGER NOT NULL,
        gold_delta INTEGER NOT NULL,
        attribute_deltas TEXT NOT NULL DEFAULT '{}',
        reason TEXT NOT NULL,
        created_at TEXT NOT NULL,
        UNIQUE(user_id, idempotency_key)
      );

      CREATE TABLE IF NOT EXISTS notification_preferences (
        user_id TEXT PRIMARY KEY,
        quest_reminders_enabled INTEGER NOT NULL DEFAULT 1,
        focus_completion_enabled INTEGER NOT NULL DEFAULT 1,
        reminder_hour INTEGER NOT NULL DEFAULT 9,
        reminder_minute INTEGER NOT NULL DEFAULT 0,
        quiet_hours_start INTEGER NOT NULL DEFAULT 22,
        quiet_hours_end INTEGER NOT NULL DEFAULT 7,
        haptics_enabled INTEGER NOT NULL DEFAULT 1,
        reduced_motion INTEGER NOT NULL DEFAULT 0,
        theme_mode TEXT NOT NULL DEFAULT 'dark'
      );

      CREATE TABLE IF NOT EXISTS sync_operations (
        id TEXT PRIMARY KEY,
        user_id TEXT NOT NULL,
        operation_type TEXT NOT NULL,
        payload_json TEXT NOT NULL,
        idempotency_key TEXT NOT NULL,
        status TEXT NOT NULL DEFAULT 'pending',
        attempts INTEGER NOT NULL DEFAULT 0,
        next_retry_at TEXT,
        last_error TEXT,
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL,
        UNIQUE(user_id, idempotency_key)
      );

      PRAGMA user_version = ${CURRENT_DB_VERSION};
    `);
  }
}
