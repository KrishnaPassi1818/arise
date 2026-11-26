import * as Crypto from "expo-crypto";
import type {
  AnalyticsSummary,
  AriseRepository,
  AttributeKey,
  BootstrapProfileInput,
  BossDefinition,
  CompletionResult,
  CreateQuestInput,
  CreateTaskInput,
  FocusSession,
  HunterBoss,
  HunterStats,
  InventoryItem,
  NotificationPreferences,
  Profile,
  QuestInstance,
  RewardLedgerEntry,
  StartFocusInput,
  SyncOperation,
  Task,
  UpdateProfileInput,
  UserInventory,
} from "@arise/contracts";
import {
  BOSS_CATALOG,
  CATEGORY_TO_ATTRIBUTE,
  QUEST_TEMPLATES,
  STORE_CATALOG,
  applyRewardsToStats,
  calculateElapsedFocusMs,
  calculateFocusReward,
  calculateQuestReward,
  calculateTaskReward,
  evaluateBossEligibility,
  getLocalDateString,
  updateStreakOnActivity,
} from "@arise/domain";
import { getDatabase } from "./schema";

function uuid(): string {
  return Crypto.randomUUID();
}

function nowIso(): string {
  return new Date().toISOString();
}

export class SqliteAriseRepository implements AriseRepository {
  private async enqueueSync(
    userId: string,
    operationType: string,
    payload: unknown,
    idempotencyKey: string,
  ): Promise<void> {
    const db = await getDatabase();
    const now = nowIso();
    await db.runAsync(
      `INSERT OR IGNORE INTO sync_operations
       (id, user_id, operation_type, payload_json, idempotency_key, status, attempts, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, 'pending', 0, ?, ?)`,
      [uuid(), userId, operationType, JSON.stringify(payload), idempotencyKey, now, now],
    );
  }

  private async getEquippedItems(userId: string): Promise<InventoryItem[]> {
    const db = await getDatabase();
    const rows = await db.getAllAsync<{ item_id: string }>(
      "SELECT item_id FROM user_inventory WHERE user_id = ? AND equipped = 1",
      [userId],
    );
    const ownedIds = new Set(rows.map((r) => r.item_id));
    return STORE_CATALOG.filter((item) => ownedIds.has(item.id));
  }

  async getProfile(): Promise<Profile | null> {
    const db = await getDatabase();
    const row = await db.getFirstAsync<Record<string, unknown>>(
      "SELECT * FROM profiles LIMIT 1",
    );
    if (!row) return null;
    return {
      id: String(row.id),
      authUserId: row.auth_user_id ? String(row.auth_user_id) : null,
      hunterName: String(row.hunter_name),
      role: row.role as Profile["role"],
      timezone: String(row.timezone),
      weekStart: Number(row.week_start),
      restDays: JSON.parse(String(row.rest_days)) as number[],
      penaltiesEnabled: Number(row.penalties_enabled) === 1,
      dailyQuestLoad: Number(row.daily_quest_load),
      onboardingCompleted: Number(row.onboarding_completed) === 1,
      createdAt: String(row.created_at),
      updatedAt: String(row.updated_at),
    };
  }

  async bootstrapProfile(
    input: BootstrapProfileInput,
  ): Promise<{ profile: Profile; stats: HunterStats }> {
    const existing = await this.getProfile();
    if (existing) {
      const stats = await this.getHunterStats();
      if (stats) return { profile: existing, stats };
    }

    const db = await getDatabase();
    const id = uuid();
    const now = nowIso();

    await db.withTransactionAsync(async () => {
      await db.runAsync(
        `INSERT INTO profiles
         (id, auth_user_id, hunter_name, role, timezone, week_start, rest_days, penalties_enabled, daily_quest_load, onboarding_completed, created_at, updated_at)
         VALUES (?, NULL, ?, ?, ?, ?, ?, ?, ?, 1, ?, ?)`,
        [
          id,
          input.hunterName,
          input.role,
          input.timezone,
          input.weekStart,
          JSON.stringify(input.restDays),
          input.penaltiesEnabled ? 1 : 0,
          input.dailyQuestLoad,
          now,
          now,
        ],
      );

      await db.runAsync(
        `INSERT INTO hunter_stats
         (user_id, level, total_xp, gold, rank, strength, vitality, intelligence, discipline, sense, current_streak, longest_streak, last_active_date, updated_at)
         VALUES (?, 1, 0, 0, 'E', 1, 1, 1, 1, 1, 0, 0, NULL, ?)`,
        [id, now],
      );

      await db.runAsync(
        `INSERT INTO notification_preferences (user_id) VALUES (?)`,
        [id],
      );

      for (const boss of BOSS_CATALOG) {
        await db.runAsync(
          `INSERT INTO hunter_bosses (id, user_id, boss_id, status, checklist_progress, updated_at)
           VALUES (?, ?, ?, ?, '{}', ?)`,
          [uuid(), id, boss.id, boss.sortOrder === 1 ? "available" : "locked", now],
        );
      }
    });

    await this.enqueueSync(id, "profile.bootstrap", input, `bootstrap:${id}`);
    const profile = (await this.getProfile())!;
    const stats = (await this.getHunterStats())!;
    return { profile, stats };
  }

  async updateProfile(input: UpdateProfileInput): Promise<Profile> {
    const existing = await this.getProfile();
    if (!existing) throw new Error("Profile not initialized");
    const db = await getDatabase();
    const now = nowIso();
    const merged: Profile = {
      ...existing,
      ...input,
      updatedAt: now,
    };

    await db.runAsync(
      `UPDATE profiles SET
         hunter_name = ?, role = ?, timezone = ?, week_start = ?,
         rest_days = ?, penalties_enabled = ?, daily_quest_load = ?, updated_at = ?
       WHERE id = ?`,
      [
        merged.hunterName,
        merged.role,
        merged.timezone,
        merged.weekStart,
        JSON.stringify(merged.restDays),
        merged.penaltiesEnabled ? 1 : 0,
        merged.dailyQuestLoad,
        now,
        existing.id,
      ],
    );

    await this.enqueueSync(existing.id, "profile.update", input, `profile-upd:${now}`);
    return merged;
  }

  async getHunterStats(): Promise<HunterStats | null> {
    const profile = await this.getProfile();
    if (!profile) return null;
    const db = await getDatabase();
    const row = await db.getFirstAsync<Record<string, unknown>>(
      "SELECT * FROM hunter_stats WHERE user_id = ?",
      [profile.id],
    );
    if (!row) return null;
    return {
      userId: String(row.user_id),
      level: Number(row.level),
      totalXp: Number(row.total_xp),
      gold: Number(row.gold),
      rank: row.rank as HunterStats["rank"],
      strength: Number(row.strength),
      vitality: Number(row.vitality),
      intelligence: Number(row.intelligence),
      discipline: Number(row.discipline),
      sense: Number(row.sense),
      currentStreak: Number(row.current_streak),
      longestStreak: Number(row.longest_streak),
      lastActiveDate: row.last_active_date ? String(row.last_active_date) : null,
      updatedAt: String(row.updated_at),
    };
  }

  private mapQuestInstance(row: Record<string, unknown>): QuestInstance {
    return {
      id: String(row.id),
      userId: String(row.user_id),
      questId: String(row.quest_id),
      title: String(row.title),
      description: String(row.description),
      category: row.category as QuestInstance["category"],
      difficulty: row.difficulty as QuestInstance["difficulty"],
      estimatedMinutes: Number(row.estimated_minutes),
      targetAttribute: row.target_attribute as AttributeKey,
      scheduledDate: String(row.scheduled_date),
      status: row.status as QuestInstance["status"],
      completedAt: row.completed_at ? String(row.completed_at) : null,
      createdAt: String(row.created_at),
      updatedAt: String(row.updated_at),
    };
  }

  async getDailyQuests(dateIso: string): Promise<QuestInstance[]> {
    const profile = await this.getProfile();
    if (!profile) return [];
    const db = await getDatabase();

    // Expire past available quests cleanly (non-destructive)
    await db.runAsync(
      `UPDATE quest_instances SET status = 'expired', updated_at = ?
       WHERE user_id = ? AND scheduled_date < ? AND status IN ('available', 'active')`,
      [nowIso(), profile.id, dateIso],
    );

    const existing = await db.getAllAsync<Record<string, unknown>>(
      "SELECT * FROM quest_instances WHERE user_id = ? AND scheduled_date = ? ORDER BY created_at ASC",
      [profile.id, dateIso],
    );

    if (existing.length === 0) {
      const templates = QUEST_TEMPLATES.filter(
        (t) => t.role === profile.role || t.role === "all",
      ).slice(0, profile.dailyQuestLoad);
      const now = nowIso();
      for (const tpl of templates) {
        await db.runAsync(
          `INSERT OR IGNORE INTO quest_instances
           (id, user_id, quest_id, title, description, category, difficulty, estimated_minutes, target_attribute, scheduled_date, status, created_at, updated_at)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'available', ?, ?)`,
          [
            uuid(),
            profile.id,
            tpl.id,
            tpl.title,
            tpl.description,
            tpl.category,
            tpl.difficulty,
            tpl.estimatedMinutes,
            tpl.targetAttribute,
            dateIso,
            now,
            now,
          ],
        );
      }
      const seeded = await db.getAllAsync<Record<string, unknown>>(
        "SELECT * FROM quest_instances WHERE user_id = ? AND scheduled_date = ? ORDER BY created_at ASC",
        [profile.id, dateIso],
      );
      return seeded.map((r) => this.mapQuestInstance(r));
    }

    return existing.map((r) => this.mapQuestInstance(r));
  }

  async createCustomQuest(
    input: CreateQuestInput,
    dateIso: string,
  ): Promise<QuestInstance> {
    const profile = await this.getProfile();
    if (!profile) throw new Error("Profile not initialized");
    const db = await getDatabase();
    const questId = uuid();
    const instanceId = uuid();
    const now = nowIso();
    const attr = input.targetAttribute ?? CATEGORY_TO_ATTRIBUTE[input.category];

    await db.withTransactionAsync(async () => {
      await db.runAsync(
        `INSERT INTO quests (id, user_id, title, description, category, difficulty, recurrence, estimated_minutes, target_attribute, is_template, is_active, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 0, 1, ?, ?)`,
        [
          questId,
          profile.id,
          input.title,
          input.description,
          input.category,
          input.difficulty,
          input.recurrence,
          input.estimatedMinutes,
          attr,
          now,
          now,
        ],
      );
      await db.runAsync(
        `INSERT INTO quest_instances
         (id, user_id, quest_id, title, description, category, difficulty, estimated_minutes, target_attribute, scheduled_date, status, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'available', ?, ?)`,
        [
          instanceId,
          profile.id,
          questId,
          input.title,
          input.description,
          input.category,
          input.difficulty,
          input.estimatedMinutes,
          attr,
          dateIso,
          now,
          now,
        ],
      );
    });

    await this.enqueueSync(profile.id, "quest.create", { questId, instanceId, input, dateIso }, `qcreate:${instanceId}`);
    const row = await db.getFirstAsync<Record<string, unknown>>(
      "SELECT * FROM quest_instances WHERE id = ?",
      [instanceId],
    );
    return this.mapQuestInstance(row!);
  }

  private async recordRewardTransaction(
    profile: Profile,
    stats: HunterStats,
    sourceType: RewardLedgerEntry["sourceType"],
    sourceId: string,
    idempotencyKey: string,
    xpDelta: number,
    goldDelta: number,
    attributeChanges: Partial<Record<AttributeKey, number>>,
    reason: string,
  ): Promise<CompletionResult> {
    const db = await getDatabase();
    const existingLedger = await db.getFirstAsync<Record<string, unknown>>(
      "SELECT * FROM reward_ledger WHERE user_id = ? AND idempotency_key = ?",
      [profile.id, idempotencyKey],
    );

    if (existingLedger) {
      return {
        eventId: idempotencyKey,
        status: "already_processed",
        xpAwarded: Number(existingLedger.xp_delta),
        goldAwarded: Number(existingLedger.gold_delta),
        attributeChanges: JSON.parse(String(existingLedger.attribute_deltas)),
        levelUp: false,
        newLevel: stats.level,
        newRank: stats.rank,
        ledgerEntryId: String(existingLedger.id),
      };
    }

    const now = nowIso();
    const todayLocal = getLocalDateString(new Date(), profile.timezone);
    const { nextStats, levelUp } = applyRewardsToStats(
      stats,
      xpDelta,
      goldDelta,
      attributeChanges,
      now,
    );
    const streak = updateStreakOnActivity(
      nextStats,
      todayLocal,
      profile.restDays,
      profile.penaltiesEnabled,
    );

    const ledgerId = uuid();
    await db.runAsync(
      `UPDATE hunter_stats SET
         level = ?, total_xp = ?, gold = ?,
         strength = ?, vitality = ?, intelligence = ?, discipline = ?, sense = ?,
         current_streak = ?, longest_streak = ?, last_active_date = ?, updated_at = ?
       WHERE user_id = ?`,
      [
        nextStats.level,
        nextStats.totalXp,
        nextStats.gold,
        nextStats.strength,
        nextStats.vitality,
        nextStats.intelligence,
        nextStats.discipline,
        nextStats.sense,
        streak.currentStreak,
        streak.longestStreak,
        streak.lastActiveDate,
        now,
        profile.id,
      ],
    );

    await db.runAsync(
      `INSERT INTO reward_ledger
       (id, user_id, source_type, source_id, idempotency_key, xp_delta, gold_delta, attribute_deltas, reason, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        ledgerId,
        profile.id,
        sourceType,
        sourceId,
        idempotencyKey,
        xpDelta,
        goldDelta,
        JSON.stringify(attributeChanges),
        reason,
        now,
      ],
    );

    return {
      eventId: idempotencyKey,
      status: "accepted",
      xpAwarded: xpDelta,
      goldAwarded: goldDelta,
      attributeChanges,
      levelUp,
      newLevel: nextStats.level,
      newRank: nextStats.rank,
      ledgerEntryId: ledgerId,
    };
  }

  async completeQuest(
    instanceId: string,
    idempotencyKey: string,
  ): Promise<CompletionResult> {
    const profile = await this.getProfile();
    const stats = await this.getHunterStats();
    if (!profile || !stats) throw new Error("Hunter not initialized");
    const db = await getDatabase();
    const row = await db.getFirstAsync<Record<string, unknown>>(
      "SELECT * FROM quest_instances WHERE id = ? AND user_id = ?",
      [instanceId, profile.id],
    );
    if (!row) throw new Error("Quest instance not found");

    const instance = this.mapQuestInstance(row);
    if (instance.status === "completed") {
      return {
        eventId: idempotencyKey,
        status: "already_processed",
        xpAwarded: 0,
        goldAwarded: 0,
        attributeChanges: {},
        levelUp: false,
        newLevel: stats.level,
        newRank: stats.rank,
        ledgerEntryId: "duplicate",
      };
    }

    const equipped = await this.getEquippedItems(profile.id);
    const reward = calculateQuestReward(
      instance.difficulty,
      instance.category,
      equipped,
      instance.targetAttribute,
    );

    let result!: CompletionResult;
    await db.withTransactionAsync(async () => {
      const now = nowIso();
      await db.runAsync(
        "UPDATE quest_instances SET status = 'completed', completed_at = ?, updated_at = ? WHERE id = ?",
        [now, now, instanceId],
      );
      result = await this.recordRewardTransaction(
        profile,
        stats,
        "quest",
        instanceId,
        idempotencyKey,
        reward.xp,
        reward.gold,
        reward.attributeChanges,
        `Completed quest: ${instance.title}`,
      );
    });

    await this.enqueueSync(
      profile.id,
      "quest.complete",
      { instanceId, idempotencyKey },
      idempotencyKey,
    );
    return result;
  }

  async skipQuest(instanceId: string): Promise<QuestInstance> {
    const db = await getDatabase();
    const now = nowIso();
    await db.runAsync(
      "UPDATE quest_instances SET status = 'skipped', updated_at = ? WHERE id = ?",
      [now, instanceId],
    );
    const row = await db.getFirstAsync<Record<string, unknown>>(
      "SELECT * FROM quest_instances WHERE id = ?",
      [instanceId],
    );
    return this.mapQuestInstance(row!);
  }

  async getQuestHistory(limit = 50): Promise<QuestInstance[]> {
    const profile = await this.getProfile();
    if (!profile) return [];
    const db = await getDatabase();
    const rows = await db.getAllAsync<Record<string, unknown>>(
      "SELECT * FROM quest_instances WHERE user_id = ? ORDER BY scheduled_date DESC, updated_at DESC LIMIT ?",
      [profile.id, limit],
    );
    return rows.map((r) => this.mapQuestInstance(r));
  }

  private mapTask(row: Record<string, unknown>): Task {
    return {
      id: String(row.id),
      userId: String(row.user_id),
      title: String(row.title),
      notes: String(row.notes),
      priority: row.priority as Task["priority"],
      category: row.category as Task["category"],
      estimatedMinutes: Number(row.estimated_minutes),
      dueDate: row.due_date ? String(row.due_date) : null,
      status: row.status as Task["status"],
      rewardClaimedAt: row.reward_claimed_at ? String(row.reward_claimed_at) : null,
      completedAt: row.completed_at ? String(row.completed_at) : null,
      createdAt: String(row.created_at),
      updatedAt: String(row.updated_at),
      deletedAt: row.deleted_at ? String(row.deleted_at) : null,
    };
  }

  async getTasks(): Promise<Task[]> {
    const profile = await this.getProfile();
    if (!profile) return [];
    const db = await getDatabase();
    const rows = await db.getAllAsync<Record<string, unknown>>(
      "SELECT * FROM tasks WHERE user_id = ? AND deleted_at IS NULL AND status != 'archived' ORDER BY status ASC, created_at DESC",
      [profile.id],
    );
    return rows.map((r) => this.mapTask(r));
  }

  async createTask(input: CreateTaskInput): Promise<Task> {
    const profile = await this.getProfile();
    if (!profile) throw new Error("Profile not initialized");
    const db = await getDatabase();
    const id = uuid();
    const now = nowIso();
    await db.runAsync(
      `INSERT INTO tasks (id, user_id, title, notes, priority, category, estimated_minutes, due_date, status, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'todo', ?, ?)`,
      [
        id,
        profile.id,
        input.title,
        input.notes,
        input.priority,
        input.category,
        input.estimatedMinutes,
        input.dueDate,
        now,
        now,
      ],
    );
    await this.enqueueSync(profile.id, "task.create", { id, ...input }, `tcreate:${id}`);
    const row = await db.getFirstAsync<Record<string, unknown>>(
      "SELECT * FROM tasks WHERE id = ?",
      [id],
    );
    return this.mapTask(row!);
  }

  async completeTask(
    taskId: string,
    idempotencyKey: string,
  ): Promise<CompletionResult> {
    const profile = await this.getProfile();
    const stats = await this.getHunterStats();
    if (!profile || !stats) throw new Error("Hunter not initialized");
    const db = await getDatabase();
    const row = await db.getFirstAsync<Record<string, unknown>>(
      "SELECT * FROM tasks WHERE id = ? AND user_id = ?",
      [taskId, profile.id],
    );
    if (!row) throw new Error("Task not found");
    const task = this.mapTask(row);
    const now = nowIso();

    if (task.rewardClaimedAt) {
      await db.runAsync(
        "UPDATE tasks SET status = 'completed', completed_at = ?, updated_at = ? WHERE id = ?",
        [now, now, taskId],
      );
      return {
        eventId: idempotencyKey,
        status: "already_processed",
        xpAwarded: 0,
        goldAwarded: 0,
        attributeChanges: {},
        levelUp: false,
        newLevel: stats.level,
        newRank: stats.rank,
        ledgerEntryId: "already_claimed",
      };
    }

    const equipped = await this.getEquippedItems(profile.id);
    const reward = calculateTaskReward(task.priority, equipped);
    let result!: CompletionResult;

    await db.withTransactionAsync(async () => {
      await db.runAsync(
        "UPDATE tasks SET status = 'completed', completed_at = ?, reward_claimed_at = ?, updated_at = ? WHERE id = ?",
        [now, now, now, taskId],
      );
      result = await this.recordRewardTransaction(
        profile,
        stats,
        "task",
        taskId,
        idempotencyKey,
        reward.xp,
        reward.gold,
        reward.attributeChanges,
        `Completed task: ${task.title}`,
      );
    });

    await this.enqueueSync(profile.id, "task.complete", { taskId, idempotencyKey }, idempotencyKey);
    return result;
  }

  async reopenTask(taskId: string): Promise<Task> {
    const db = await getDatabase();
    const now = nowIso();
    await db.runAsync(
      "UPDATE tasks SET status = 'todo', completed_at = NULL, updated_at = ? WHERE id = ?",
      [now, taskId],
    );
    const row = await db.getFirstAsync<Record<string, unknown>>(
      "SELECT * FROM tasks WHERE id = ?",
      [taskId],
    );
    return this.mapTask(row!);
  }

  async archiveTask(taskId: string): Promise<void> {
    const db = await getDatabase();
    const now = nowIso();
    await db.runAsync(
      "UPDATE tasks SET status = 'archived', deleted_at = ?, updated_at = ? WHERE id = ?",
      [now, now, taskId],
    );
  }

  private mapFocusSession(row: Record<string, unknown>): FocusSession {
    return {
      id: String(row.id),
      userId: String(row.user_id),
      label: String(row.label),
      targetMinutes: Number(row.target_minutes),
      breakMinutes: Number(row.break_minutes),
      status: row.status as FocusSession["status"],
      startedAt: String(row.started_at),
      pausedAt: row.paused_at ? String(row.paused_at) : null,
      totalPausedMs: Number(row.total_paused_ms),
      endedAt: row.ended_at ? String(row.ended_at) : null,
      actualMinutes: Number(row.actual_minutes),
      linkedTaskId: row.linked_task_id ? String(row.linked_task_id) : null,
      linkedQuestId: row.linked_quest_id ? String(row.linked_quest_id) : null,
      rewardClaimed: Number(row.reward_claimed) === 1,
      createdAt: String(row.created_at),
      updatedAt: String(row.updated_at),
    };
  }

  async getActiveFocusSession(): Promise<FocusSession | null> {
    const profile = await this.getProfile();
    if (!profile) return null;
    const db = await getDatabase();
    const row = await db.getFirstAsync<Record<string, unknown>>(
      "SELECT * FROM focus_sessions WHERE user_id = ? AND status IN ('running', 'paused') ORDER BY created_at DESC LIMIT 1",
      [profile.id],
    );
    return row ? this.mapFocusSession(row) : null;
  }

  async getFocusHistory(limit = 30): Promise<FocusSession[]> {
    const profile = await this.getProfile();
    if (!profile) return [];
    const db = await getDatabase();
    const rows = await db.getAllAsync<Record<string, unknown>>(
      "SELECT * FROM focus_sessions WHERE user_id = ? AND status IN ('completed', 'cancelled') ORDER BY created_at DESC LIMIT ?",
      [profile.id, limit],
    );
    return rows.map((r) => this.mapFocusSession(r));
  }

  async startFocusSession(input: StartFocusInput): Promise<FocusSession> {
    const profile = await this.getProfile();
    if (!profile) throw new Error("Profile not initialized");
    const existing = await this.getActiveFocusSession();
    if (existing) return existing;

    const db = await getDatabase();
    const id = uuid();
    const now = nowIso();
    await db.runAsync(
      `INSERT INTO focus_sessions
       (id, user_id, label, target_minutes, break_minutes, status, started_at, total_paused_ms, actual_minutes, linked_task_id, linked_quest_id, reward_claimed, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, 'running', ?, 0, 0, ?, ?, 0, ?, ?)`,
      [
        id,
        profile.id,
        input.label,
        input.targetMinutes,
        input.breakMinutes,
        now,
        input.linkedTaskId,
        input.linkedQuestId,
        now,
        now,
      ],
    );
    const row = await db.getFirstAsync<Record<string, unknown>>(
      "SELECT * FROM focus_sessions WHERE id = ?",
      [id],
    );
    return this.mapFocusSession(row!);
  }

  async pauseFocusSession(sessionId: string): Promise<FocusSession> {
    const db = await getDatabase();
    const now = nowIso();
    await db.runAsync(
      "UPDATE focus_sessions SET status = 'paused', paused_at = ?, updated_at = ? WHERE id = ? AND status = 'running'",
      [now, now, sessionId],
    );
    const row = await db.getFirstAsync<Record<string, unknown>>(
      "SELECT * FROM focus_sessions WHERE id = ?",
      [sessionId],
    );
    return this.mapFocusSession(row!);
  }

  async resumeFocusSession(sessionId: string): Promise<FocusSession> {
    const db = await getDatabase();
    const row = await db.getFirstAsync<Record<string, unknown>>(
      "SELECT * FROM focus_sessions WHERE id = ?",
      [sessionId],
    );
    if (!row) throw new Error("Focus session not found");
    const session = this.mapFocusSession(row);
    const nowMs = Date.now();
    const pausedMs = session.pausedAt
      ? Math.max(0, nowMs - Date.parse(session.pausedAt))
      : 0;
    const now = new Date(nowMs).toISOString();

    await db.runAsync(
      "UPDATE focus_sessions SET status = 'running', paused_at = NULL, total_paused_ms = ?, updated_at = ? WHERE id = ?",
      [session.totalPausedMs + pausedMs, now, sessionId],
    );
    const updated = await db.getFirstAsync<Record<string, unknown>>(
      "SELECT * FROM focus_sessions WHERE id = ?",
      [sessionId],
    );
    return this.mapFocusSession(updated!);
  }

  async finishFocusSession(
    sessionId: string,
    idempotencyKey: string,
  ): Promise<CompletionResult> {
    const profile = await this.getProfile();
    const stats = await this.getHunterStats();
    if (!profile || !stats) throw new Error("Hunter not initialized");
    const db = await getDatabase();
    const row = await db.getFirstAsync<Record<string, unknown>>(
      "SELECT * FROM focus_sessions WHERE id = ? AND user_id = ?",
      [sessionId, profile.id],
    );
    if (!row) throw new Error("Focus session not found");
    const session = this.mapFocusSession(row);

    const elapsedMs = calculateElapsedFocusMs(
      session.startedAt,
      session.pausedAt,
      session.totalPausedMs,
      Date.now(),
    );
    const actualMinutes = Math.floor(elapsedMs / 60_000);
    const equipped = await this.getEquippedItems(profile.id);
    const reward = calculateFocusReward(actualMinutes, equipped);
    const now = nowIso();
    let result!: CompletionResult;

    await db.withTransactionAsync(async () => {
      await db.runAsync(
        "UPDATE focus_sessions SET status = 'completed', ended_at = ?, actual_minutes = ?, reward_claimed = ?, updated_at = ? WHERE id = ?",
        [now, actualMinutes, reward.xp > 0 ? 1 : 0, now, sessionId],
      );
      if (reward.xp > 0) {
        result = await this.recordRewardTransaction(
          profile,
          stats,
          "focus_session",
          sessionId,
          idempotencyKey,
          reward.xp,
          reward.gold,
          reward.attributeChanges,
          `Focus session (${actualMinutes}m): ${session.label}`,
        );
      } else {
        result = {
          eventId: idempotencyKey,
          status: "accepted",
          xpAwarded: 0,
          goldAwarded: 0,
          attributeChanges: {},
          levelUp: false,
          newLevel: stats.level,
          newRank: stats.rank,
          ledgerEntryId: "below_min_duration",
        };
      }
    });

    await this.enqueueSync(
      profile.id,
      "focus.finish",
      { sessionId, actualMinutes, idempotencyKey },
      idempotencyKey,
    );
    return result;
  }

  async cancelFocusSession(sessionId: string): Promise<FocusSession> {
    const db = await getDatabase();
    const now = nowIso();
    await db.runAsync(
      "UPDATE focus_sessions SET status = 'cancelled', ended_at = ?, updated_at = ? WHERE id = ?",
      [now, now, sessionId],
    );
    const row = await db.getFirstAsync<Record<string, unknown>>(
      "SELECT * FROM focus_sessions WHERE id = ?",
      [sessionId],
    );
    return this.mapFocusSession(row!);
  }

  async getBosses(): Promise<{ definition: BossDefinition; state: HunterBoss }[]> {
    const profile = await this.getProfile();
    if (!profile) return [];
    const db = await getDatabase();
    const rows = await db.getAllAsync<Record<string, unknown>>(
      "SELECT * FROM hunter_bosses WHERE user_id = ?",
      [profile.id],
    );
    const byBossId = new Map<string, HunterBoss>();
    for (const r of rows) {
      byBossId.set(String(r.boss_id), {
        id: String(r.id),
        userId: String(r.user_id),
        bossId: String(r.boss_id),
        status: r.status as HunterBoss["status"],
        checklistProgress: JSON.parse(String(r.checklist_progress)),
        defeatedAt: r.defeated_at ? String(r.defeated_at) : null,
        updatedAt: String(r.updated_at),
      });
    }

    return BOSS_CATALOG.map((definition) => ({
      definition,
      state: byBossId.get(definition.id) ?? {
        id: uuid(),
        userId: profile.id,
        bossId: definition.id,
        status: definition.sortOrder === 1 ? "available" : "locked",
        checklistProgress: {},
        defeatedAt: null,
        updatedAt: nowIso(),
      },
    }));
  }

  async toggleBossChallenge(
    bossId: string,
    challengeId: string,
    completed: boolean,
  ): Promise<HunterBoss> {
    const profile = await this.getProfile();
    if (!profile) throw new Error("Profile not initialized");
    const db = await getDatabase();
    const row = await db.getFirstAsync<Record<string, unknown>>(
      "SELECT * FROM hunter_bosses WHERE user_id = ? AND boss_id = ?",
      [profile.id, bossId],
    );
    if (!row) throw new Error("Boss record not found");
    const progress = JSON.parse(String(row.checklist_progress)) as Record<string, boolean>;
    progress[challengeId] = completed;
    const now = nowIso();
    const nextStatus =
      row.status === "defeated"
        ? "defeated"
        : Object.values(progress).some(Boolean)
          ? "in_progress"
          : "available";

    await db.runAsync(
      "UPDATE hunter_bosses SET checklist_progress = ?, status = ?, updated_at = ? WHERE user_id = ? AND boss_id = ?",
      [JSON.stringify(progress), nextStatus, now, profile.id, bossId],
    );

    return {
      id: String(row.id),
      userId: profile.id,
      bossId,
      status: nextStatus as HunterBoss["status"],
      checklistProgress: progress,
      defeatedAt: row.defeated_at ? String(row.defeated_at) : null,
      updatedAt: now,
    };
  }

  async defeatBoss(
    bossId: string,
    idempotencyKey: string,
  ): Promise<CompletionResult> {
    const profile = await this.getProfile();
    const stats = await this.getHunterStats();
    if (!profile || !stats) throw new Error("Hunter not initialized");

    const bossDef = BOSS_CATALOG.find((b) => b.id === bossId);
    if (!bossDef) throw new Error("Boss not found");

    const db = await getDatabase();
    const row = await db.getFirstAsync<Record<string, unknown>>(
      "SELECT * FROM hunter_bosses WHERE user_id = ? AND boss_id = ?",
      [profile.id, bossId],
    );
    if (!row) throw new Error("Boss state not found");
    if (row.status === "defeated") {
      return {
        eventId: idempotencyKey,
        status: "already_processed",
        xpAwarded: 0,
        goldAwarded: 0,
        attributeChanges: {},
        levelUp: false,
        newLevel: stats.level,
        newRank: stats.rank,
        ledgerEntryId: "already_defeated",
      };
    }

    const equipped = await this.getEquippedItems(profile.id);
    const checklist = JSON.parse(String(row.checklist_progress)) as Record<string, boolean>;
    const eligibility = evaluateBossEligibility(bossDef, stats, equipped, checklist);
    if (!eligibility.eligible) {
      throw new Error(eligibility.missingReasons[0] ?? "Boss requirements not met");
    }

    const now = nowIso();
    let result!: CompletionResult;

    await db.withTransactionAsync(async () => {
      await db.runAsync(
        "UPDATE hunter_bosses SET status = 'defeated', defeated_at = ?, updated_at = ? WHERE user_id = ? AND boss_id = ?",
        [now, now, profile.id, bossId],
      );
      await db.runAsync(
        "UPDATE hunter_stats SET rank = ?, updated_at = ? WHERE user_id = ?",
        [bossDef.nextRank, now, profile.id],
      );

      // Unlock next boss in sequence
      const nextBoss = BOSS_CATALOG.find((b) => b.sortOrder === bossDef.sortOrder + 1);
      if (nextBoss) {
        await db.runAsync(
          "UPDATE hunter_bosses SET status = 'available', updated_at = ? WHERE user_id = ? AND boss_id = ? AND status = 'locked'",
          [now, profile.id, nextBoss.id],
        );
      }

      const freshStats = { ...stats, rank: bossDef.nextRank };
      result = await this.recordRewardTransaction(
        profile,
        freshStats,
        "boss",
        bossId,
        idempotencyKey,
        bossDef.xpReward,
        bossDef.goldReward,
        {},
        `Defeated Boss: ${bossDef.name} (Promoted to ${bossDef.nextRank}-Rank)`,
      );
      result.newRank = bossDef.nextRank;
    });

    await this.enqueueSync(profile.id, "boss.defeat", { bossId, idempotencyKey }, idempotencyKey);
    return result;
  }

  async getStoreCatalog(): Promise<InventoryItem[]> {
    return [...STORE_CATALOG];
  }

  async getUserInventory(): Promise<UserInventory[]> {
    const profile = await this.getProfile();
    if (!profile) return [];
    const db = await getDatabase();
    const rows = await db.getAllAsync<Record<string, unknown>>(
      "SELECT * FROM user_inventory WHERE user_id = ?",
      [profile.id],
    );
    return rows.map((r) => ({
      id: String(r.id),
      userId: String(r.user_id),
      itemId: String(r.item_id),
      equipped: Number(r.equipped) === 1,
      purchasedAt: String(r.purchased_at),
    }));
  }

  async purchaseItem(
    itemId: string,
    idempotencyKey: string,
  ): Promise<{ inventory: UserInventory; remainingGold: number }> {
    const profile = await this.getProfile();
    const stats = await this.getHunterStats();
    if (!profile || !stats) throw new Error("Hunter not initialized");
    const item = STORE_CATALOG.find((i) => i.id === itemId);
    if (!item) throw new Error("Item not found");

    const db = await getDatabase();
    const existing = await db.getFirstAsync<Record<string, unknown>>(
      "SELECT * FROM user_inventory WHERE user_id = ? AND item_id = ?",
      [profile.id, itemId],
    );
    if (existing) {
      return {
        inventory: {
          id: String(existing.id),
          userId: profile.id,
          itemId,
          equipped: Number(existing.equipped) === 1,
          purchasedAt: String(existing.purchased_at),
        },
        remainingGold: stats.gold,
      };
    }

    if (stats.gold < item.priceGold) {
      throw new Error(`Insufficient Gold: need ${item.priceGold}, have ${stats.gold}`);
    }

    const invId = uuid();
    const now = nowIso();
    const remainingGold = stats.gold - item.priceGold;

    await db.withTransactionAsync(async () => {
      await db.runAsync(
        "UPDATE hunter_stats SET gold = ?, updated_at = ? WHERE user_id = ?",
        [remainingGold, now, profile.id],
      );
      await db.runAsync(
        "INSERT INTO user_inventory (id, user_id, item_id, equipped, purchased_at) VALUES (?, ?, ?, 0, ?)",
        [invId, profile.id, itemId, now],
      );
      await db.runAsync(
        `INSERT INTO reward_ledger (id, user_id, source_type, source_id, idempotency_key, xp_delta, gold_delta, attribute_deltas, reason, created_at)
         VALUES (?, ?, 'admin_adjustment', ?, ?, 0, ?, '{}', ?, ?)`,
        [uuid(), profile.id, itemId, idempotencyKey, -item.priceGold, `Purchased ${item.name}`, now],
      );
    });

    await this.enqueueSync(profile.id, "store.purchase", { itemId, idempotencyKey }, idempotencyKey);
    return {
      inventory: {
        id: invId,
        userId: profile.id,
        itemId,
        equipped: false,
        purchasedAt: now,
      },
      remainingGold,
    };
  }

  async toggleEquipItem(itemId: string): Promise<UserInventory[]> {
    const profile = await this.getProfile();
    if (!profile) throw new Error("Profile not initialized");
    const targetCatalogItem = STORE_CATALOG.find((i) => i.id === itemId);
    if (!targetCatalogItem) throw new Error("Item not found");

    const db = await getDatabase();
    const current = await db.getFirstAsync<Record<string, unknown>>(
      "SELECT * FROM user_inventory WHERE user_id = ? AND item_id = ?",
      [profile.id, itemId],
    );
    if (!current) throw new Error("Item not owned");
    const willEquip = Number(current.equipped) === 0;

    await db.withTransactionAsync(async () => {
      if (willEquip) {
        // Unequip other items sharing the same slot
        const sameSlotIds = STORE_CATALOG.filter(
          (i) => i.slot === targetCatalogItem.slot && i.id !== itemId,
        ).map((i) => i.id);
        for (const otherId of sameSlotIds) {
          await db.runAsync(
            "UPDATE user_inventory SET equipped = 0 WHERE user_id = ? AND item_id = ?",
            [profile.id, otherId],
          );
        }
      }
      await db.runAsync(
        "UPDATE user_inventory SET equipped = ? WHERE user_id = ? AND item_id = ?",
        [willEquip ? 1 : 0, profile.id, itemId],
      );
    });

    return this.getUserInventory();
  }

  async getNotificationPreferences(): Promise<NotificationPreferences> {
    const profile = await this.getProfile();
    if (!profile) {
      return {
        userId: "00000000-0000-4000-8000-000000000000",
        questRemindersEnabled: true,
        focusCompletionEnabled: true,
        reminderHour: 9,
        reminderMinute: 0,
        quietHoursStart: 22,
        quietHoursEnd: 7,
        hapticsEnabled: true,
        reducedMotion: false,
        themeMode: "dark",
      };
    }
    const db = await getDatabase();
    const row = await db.getFirstAsync<Record<string, unknown>>(
      "SELECT * FROM notification_preferences WHERE user_id = ?",
      [profile.id],
    );
    if (!row) {
      await db.runAsync("INSERT OR IGNORE INTO notification_preferences (user_id) VALUES (?)", [
        profile.id,
      ]);
      return this.getNotificationPreferences();
    }
    return {
      userId: String(row.user_id),
      questRemindersEnabled: Number(row.quest_reminders_enabled) === 1,
      focusCompletionEnabled: Number(row.focus_completion_enabled) === 1,
      reminderHour: Number(row.reminder_hour),
      reminderMinute: Number(row.reminder_minute),
      quietHoursStart: Number(row.quiet_hours_start),
      quietHoursEnd: Number(row.quiet_hours_end),
      hapticsEnabled: Number(row.haptics_enabled) === 1,
      reducedMotion: Number(row.reduced_motion) === 1,
      themeMode: (row.theme_mode as "dark" | "light") ?? "dark",
    };
  }

  async updateNotificationPreferences(
    prefs: Partial<NotificationPreferences>,
  ): Promise<NotificationPreferences> {
    const current = await this.getNotificationPreferences();
    const merged = { ...current, ...prefs };
    const db = await getDatabase();
    await db.runAsync(
      `UPDATE notification_preferences SET
         quest_reminders_enabled = ?, focus_completion_enabled = ?,
         reminder_hour = ?, reminder_minute = ?,
         quiet_hours_start = ?, quiet_hours_end = ?,
         haptics_enabled = ?, reduced_motion = ?, theme_mode = ?
       WHERE user_id = ?`,
      [
        merged.questRemindersEnabled ? 1 : 0,
        merged.focusCompletionEnabled ? 1 : 0,
        merged.reminderHour,
        merged.reminderMinute,
        merged.quietHoursStart,
        merged.quietHoursEnd,
        merged.hapticsEnabled ? 1 : 0,
        merged.reducedMotion ? 1 : 0,
        merged.themeMode,
        merged.userId,
      ],
    );
    return merged;
  }

  async getAnalyticsSummary(): Promise<AnalyticsSummary> {
    const profile = await this.getProfile();
    if (!profile) {
      return {
        totalQuestsCompleted: 0,
        totalTasksCompleted: 0,
        totalFocusMinutes: 0,
        completionRatePct: 0,
        weeklyCompletions: [],
        recentLedger: [],
      };
    }
    const db = await getDatabase();
    const qCounts = await db.getFirstAsync<{ completed: number; total: number }>(
      `SELECT
         SUM(CASE WHEN status = 'completed' THEN 1 ELSE 0 END) as completed,
         COUNT(*) as total
       FROM quest_instances WHERE user_id = ?`,
      [profile.id],
    );
    const tCount = await db.getFirstAsync<{ completed: number }>(
      "SELECT COUNT(*) as completed FROM tasks WHERE user_id = ? AND status = 'completed'",
      [profile.id],
    );
    const fMins = await db.getFirstAsync<{ mins: number }>(
      "SELECT COALESCE(SUM(actual_minutes), 0) as mins FROM focus_sessions WHERE user_id = ? AND status = 'completed'",
      [profile.id],
    );
    const ledgerRows = await db.getAllAsync<Record<string, unknown>>(
      "SELECT * FROM reward_ledger WHERE user_id = ? ORDER BY created_at DESC LIMIT 20",
      [profile.id],
    );

    const recentLedger: RewardLedgerEntry[] = ledgerRows.map((r) => ({
      id: String(r.id),
      userId: String(r.user_id),
      sourceType: r.source_type as RewardLedgerEntry["sourceType"],
      sourceId: String(r.source_id),
      idempotencyKey: String(r.idempotency_key),
      xpDelta: Number(r.xp_delta),
      goldDelta: Number(r.gold_delta),
      attributeDeltas: JSON.parse(String(r.attribute_deltas)),
      reason: String(r.reason),
      createdAt: String(r.created_at),
    }));

    const weeklyMap = new Map<string, { count: number; xp: number }>();
    for (const entry of recentLedger) {
      if (entry.xpDelta > 0) {
        const d = entry.createdAt.slice(0, 10);
        const cur = weeklyMap.get(d) ?? { count: 0, xp: 0 };
        weeklyMap.set(d, { count: cur.count + 1, xp: cur.xp + entry.xpDelta });
      }
    }

    const total = qCounts?.total ?? 0;
    const completed = qCounts?.completed ?? 0;

    return {
      totalQuestsCompleted: completed,
      totalTasksCompleted: tCount?.completed ?? 0,
      totalFocusMinutes: fMins?.mins ?? 0,
      completionRatePct: total > 0 ? Math.round((completed / total) * 100) : 0,
      weeklyCompletions: Array.from(weeklyMap.entries()).map(([date, val]) => ({
        date,
        count: val.count,
        xp: val.xp,
      })),
      recentLedger,
    };
  }

  async getSyncOutbox(): Promise<SyncOperation[]> {
    const profile = await this.getProfile();
    if (!profile) return [];
    const db = await getDatabase();
    const rows = await db.getAllAsync<Record<string, unknown>>(
      "SELECT * FROM sync_operations WHERE user_id = ? ORDER BY created_at DESC LIMIT 50",
      [profile.id],
    );
    return rows.map((r) => ({
      id: String(r.id),
      userId: String(r.user_id),
      operationType: String(r.operation_type),
      payloadJson: String(r.payload_json),
      idempotencyKey: String(r.idempotency_key),
      status: r.status as SyncOperation["status"],
      attempts: Number(r.attempts),
      nextRetryAt: r.next_retry_at ? String(r.next_retry_at) : null,
      lastError: r.last_error ? String(r.last_error) : null,
      createdAt: String(r.created_at),
      updatedAt: String(r.updated_at),
    }));
  }

  async exportAllData(): Promise<string> {
    const profile = await this.getProfile();
    const stats = await this.getHunterStats();
    const quests = await this.getQuestHistory(500);
    const tasks = await this.getTasks();
    const focus = await this.getFocusHistory(200);
    const inventory = await this.getUserInventory();
    const analytics = await this.getAnalyticsSummary();
    return JSON.stringify(
      {
        exportedAt: nowIso(),
        version: "1.0.0",
        profile,
        stats,
        quests,
        tasks,
        focus,
        inventory,
        rewardLedger: analytics.recentLedger,
      },
      null,
      2,
    );
  }

  async deleteAllLocalData(): Promise<void> {
    const db = await getDatabase();
    await db.execAsync(`
      DELETE FROM sync_operations;
      DELETE FROM notification_preferences;
      DELETE FROM reward_ledger;
      DELETE FROM user_inventory;
      DELETE FROM hunter_bosses;
      DELETE FROM focus_sessions;
      DELETE FROM tasks;
      DELETE FROM quest_instances;
      DELETE FROM quests;
      DELETE FROM hunter_stats;
      DELETE FROM profiles;
    `);
  }
}

export const ariseRepository: AriseRepository = new SqliteAriseRepository();
