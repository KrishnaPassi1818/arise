import type {
  BootstrapProfileInput,
  CreateQuestInput,
  CreateTaskInput,
  StartFocusInput,
  UpdateProfileInput,
} from "./inputs";
import type {
  BossDefinition,
  CompletionResult,
  FocusSession,
  HunterBoss,
  HunterStats,
  InventoryItem,
  NotificationPreferences,
  Profile,
  QuestInstance,
  RewardLedgerEntry,
  SyncOperation,
  Task,
  UserInventory,
} from "./schemas";

export interface AnalyticsSummary {
  totalQuestsCompleted: number;
  totalTasksCompleted: number;
  totalFocusMinutes: number;
  completionRatePct: number;
  weeklyCompletions: { date: string; count: number; xp: number }[];
  recentLedger: RewardLedgerEntry[];
}

export interface AriseRepository {
  getProfile(): Promise<Profile | null>;
  bootstrapProfile(input: BootstrapProfileInput): Promise<{
    profile: Profile;
    stats: HunterStats;
  }>;
  updateProfile(input: UpdateProfileInput): Promise<Profile>;
  getHunterStats(): Promise<HunterStats | null>;

  getDailyQuests(dateIso: string): Promise<QuestInstance[]>;
  createCustomQuest(
    input: CreateQuestInput,
    dateIso: string,
  ): Promise<QuestInstance>;
  completeQuest(
    instanceId: string,
    idempotencyKey: string,
  ): Promise<CompletionResult>;
  skipQuest(instanceId: string): Promise<QuestInstance>;
  getQuestHistory(limit?: number): Promise<QuestInstance[]>;

  getTasks(): Promise<Task[]>;
  createTask(input: CreateTaskInput): Promise<Task>;
  completeTask(taskId: string, idempotencyKey: string): Promise<CompletionResult>;
  reopenTask(taskId: string): Promise<Task>;
  archiveTask(taskId: string): Promise<void>;

  getActiveFocusSession(): Promise<FocusSession | null>;
  getFocusHistory(limit?: number): Promise<FocusSession[]>;
  startFocusSession(input: StartFocusInput): Promise<FocusSession>;
  pauseFocusSession(sessionId: string): Promise<FocusSession>;
  resumeFocusSession(sessionId: string): Promise<FocusSession>;
  finishFocusSession(
    sessionId: string,
    idempotencyKey: string,
  ): Promise<CompletionResult>;
  cancelFocusSession(sessionId: string): Promise<FocusSession>;

  getBosses(): Promise<{ definition: BossDefinition; state: HunterBoss }[]>;
  toggleBossChallenge(
    bossId: string,
    challengeId: string,
    completed: boolean,
  ): Promise<HunterBoss>;
  defeatBoss(bossId: string, idempotencyKey: string): Promise<CompletionResult>;

  getStoreCatalog(): Promise<InventoryItem[]>;
  getUserInventory(): Promise<UserInventory[]>;
  purchaseItem(
    itemId: string,
    idempotencyKey: string,
  ): Promise<{ inventory: UserInventory; remainingGold: number }>;
  toggleEquipItem(itemId: string): Promise<UserInventory[]>;

  getNotificationPreferences(): Promise<NotificationPreferences>;
  updateNotificationPreferences(
    prefs: Partial<NotificationPreferences>,
  ): Promise<NotificationPreferences>;

  getAnalyticsSummary(): Promise<AnalyticsSummary>;
  getSyncOutbox(): Promise<SyncOperation[]>;
  exportAllData(): Promise<string>;
  deleteAllLocalData(): Promise<void>;
}
