import { z } from "zod";

export const HunterRoleSchema = z.enum(["student", "general", "custom"]);
export type HunterRole = z.infer<typeof HunterRoleSchema>;

export const HunterRankSchema = z.enum(["E", "D", "C", "B", "A", "S"]);
export type HunterRank = z.infer<typeof HunterRankSchema>;

export const AttributeKeySchema = z.enum([
  "strength",
  "vitality",
  "intelligence",
  "discipline",
  "sense",
]);
export type AttributeKey = z.infer<typeof AttributeKeySchema>;

export const AttributesSchema = z.object({
  strength: z.number().int().min(1),
  vitality: z.number().int().min(1),
  intelligence: z.number().int().min(1),
  discipline: z.number().int().min(1),
  sense: z.number().int().min(1),
});
export type Attributes = z.infer<typeof AttributesSchema>;

export const QuestCategorySchema = z.enum([
  "study",
  "fitness",
  "health",
  "career",
  "personal",
  "custom",
]);
export type QuestCategory = z.infer<typeof QuestCategorySchema>;

export const QuestDifficultySchema = z.enum([
  "small",
  "medium",
  "large",
  "major",
]);
export type QuestDifficulty = z.infer<typeof QuestDifficultySchema>;

export const QuestRecurrenceSchema = z.enum(["daily", "weekly", "once"]);
export type QuestRecurrence = z.infer<typeof QuestRecurrenceSchema>;

export const QuestStatusSchema = z.enum([
  "available",
  "active",
  "completed",
  "skipped",
  "expired",
]);
export type QuestStatus = z.infer<typeof QuestStatusSchema>;

export const TaskPrioritySchema = z.enum(["low", "medium", "high"]);
export type TaskPriority = z.infer<typeof TaskPrioritySchema>;

export const TaskStatusSchema = z.enum(["todo", "completed", "archived"]);
export type TaskStatus = z.infer<typeof TaskStatusSchema>;

export const FocusStatusSchema = z.enum([
  "running",
  "paused",
  "completed",
  "cancelled",
]);
export type FocusStatus = z.infer<typeof FocusStatusSchema>;

export const BossStatusSchema = z.enum([
  "locked",
  "available",
  "in_progress",
  "defeated",
]);
export type BossStatus = z.infer<typeof BossStatusSchema>;

export const EquipmentSlotSchema = z.enum([
  "weapon",
  "armor",
  "accessory",
  "rune",
]);
export type EquipmentSlot = z.infer<typeof EquipmentSlotSchema>;

export const ItemRaritySchema = z.enum([
  "common",
  "uncommon",
  "rare",
  "epic",
  "legendary",
]);
export type ItemRarity = z.infer<typeof ItemRaritySchema>;

export const RewardSourceTypeSchema = z.enum([
  "quest",
  "task",
  "focus_session",
  "boss",
  "admin_adjustment",
]);
export type RewardSourceType = z.infer<typeof RewardSourceTypeSchema>;

export const SyncStatusSchema = z.enum([
  "pending",
  "processing",
  "synced",
  "failed",
  "needs_attention",
]);
export type SyncStatus = z.infer<typeof SyncStatusSchema>;

export const ProfileSchema = z.object({
  id: z.string().uuid(),
  authUserId: z.string().uuid().nullable(),
  hunterName: z.string().min(2).max(32),
  role: HunterRoleSchema,
  timezone: z.string().min(1),
  weekStart: z.number().int().min(0).max(6),
  restDays: z.array(z.number().int().min(0).max(6)),
  penaltiesEnabled: z.boolean(),
  dailyQuestLoad: z.number().int().min(2).max(8),
  onboardingCompleted: z.boolean(),
  createdAt: z.string(),
  updatedAt: z.string(),
});
export type Profile = z.infer<typeof ProfileSchema>;

export const HunterStatsSchema = z.object({
  userId: z.string().uuid(),
  level: z.number().int().min(1),
  totalXp: z.number().int().min(0),
  gold: z.number().int().min(0),
  rank: HunterRankSchema,
  strength: z.number().int().min(1),
  vitality: z.number().int().min(1),
  intelligence: z.number().int().min(1),
  discipline: z.number().int().min(1),
  sense: z.number().int().min(1),
  currentStreak: z.number().int().min(0),
  longestStreak: z.number().int().min(0),
  lastActiveDate: z.string().nullable(),
  updatedAt: z.string(),
});
export type HunterStats = z.infer<typeof HunterStatsSchema>;

export const QuestSchema = z.object({
  id: z.string().uuid(),
  userId: z.string().uuid().nullable(),
  title: z.string().min(2).max(120),
  description: z.string().max(400),
  category: QuestCategorySchema,
  difficulty: QuestDifficultySchema,
  recurrence: QuestRecurrenceSchema,
  estimatedMinutes: z.number().int().min(5).max(360),
  targetAttribute: AttributeKeySchema,
  isTemplate: z.boolean(),
  isActive: z.boolean(),
  createdAt: z.string(),
  updatedAt: z.string(),
});
export type Quest = z.infer<typeof QuestSchema>;

export const QuestInstanceSchema = z.object({
  id: z.string().uuid(),
  userId: z.string().uuid(),
  questId: z.string().uuid(),
  title: z.string(),
  description: z.string(),
  category: QuestCategorySchema,
  difficulty: QuestDifficultySchema,
  estimatedMinutes: z.number().int(),
  targetAttribute: AttributeKeySchema,
  scheduledDate: z.string(),
  status: QuestStatusSchema,
  completedAt: z.string().nullable(),
  createdAt: z.string(),
  updatedAt: z.string(),
});
export type QuestInstance = z.infer<typeof QuestInstanceSchema>;

export const TaskSchema = z.object({
  id: z.string().uuid(),
  userId: z.string().uuid(),
  title: z.string().min(1).max(140),
  notes: z.string().max(500),
  priority: TaskPrioritySchema,
  category: QuestCategorySchema,
  estimatedMinutes: z.number().int().min(5).max(360),
  dueDate: z.string().nullable(),
  status: TaskStatusSchema,
  rewardClaimedAt: z.string().nullable(),
  completedAt: z.string().nullable(),
  createdAt: z.string(),
  updatedAt: z.string(),
  deletedAt: z.string().nullable(),
});
export type Task = z.infer<typeof TaskSchema>;

export const FocusSessionSchema = z.object({
  id: z.string().uuid(),
  userId: z.string().uuid(),
  label: z.string().max(120),
  targetMinutes: z.number().int().min(5).max(180),
  breakMinutes: z.number().int().min(0).max(60),
  status: FocusStatusSchema,
  startedAt: z.string(),
  pausedAt: z.string().nullable(),
  totalPausedMs: z.number().int().min(0),
  endedAt: z.string().nullable(),
  actualMinutes: z.number().int().min(0),
  linkedTaskId: z.string().uuid().nullable(),
  linkedQuestId: z.string().uuid().nullable(),
  rewardClaimed: z.boolean(),
  createdAt: z.string(),
  updatedAt: z.string(),
});
export type FocusSession = z.infer<typeof FocusSessionSchema>;

export const BossChallengeItemSchema = z.object({
  id: z.string(),
  label: z.string(),
  completed: z.boolean(),
});
export type BossChallengeItem = z.infer<typeof BossChallengeItemSchema>;

export const BossDefinitionSchema = z.object({
  id: z.string().uuid(),
  slug: z.string(),
  name: z.string(),
  title: z.string(),
  description: z.string(),
  rankGate: HunterRankSchema,
  nextRank: HunterRankSchema,
  minLevel: z.number().int().min(1),
  requiredAttributes: z.object({
    strength: z.number().int().optional(),
    vitality: z.number().int().optional(),
    intelligence: z.number().int().optional(),
    discipline: z.number().int().optional(),
    sense: z.number().int().optional(),
  }),
  minStreakDays: z.number().int().min(0),
  challenges: z.array(z.object({ id: z.string(), label: z.string() })),
  xpReward: z.number().int().min(0),
  goldReward: z.number().int().min(0),
  sortOrder: z.number().int(),
});
export type BossDefinition = z.infer<typeof BossDefinitionSchema>;

export const HunterBossSchema = z.object({
  id: z.string().uuid(),
  userId: z.string().uuid(),
  bossId: z.string().uuid(),
  status: BossStatusSchema,
  checklistProgress: z.record(z.string(), z.boolean()),
  defeatedAt: z.string().nullable(),
  updatedAt: z.string(),
});
export type HunterBoss = z.infer<typeof HunterBossSchema>;

export const InventoryItemSchema = z.object({
  id: z.string().uuid(),
  slug: z.string(),
  name: z.string(),
  description: z.string(),
  slot: EquipmentSlotSchema,
  rarity: ItemRaritySchema,
  priceGold: z.number().int().min(0),
  xpBonusPct: z.number().min(0).max(0.25),
  goldBonusPct: z.number().min(0).max(0.25),
  attributeBonus: z.record(AttributeKeySchema, z.number().int()),
});
export type InventoryItem = z.infer<typeof InventoryItemSchema>;

export const UserInventorySchema = z.object({
  id: z.string().uuid(),
  userId: z.string().uuid(),
  itemId: z.string().uuid(),
  equipped: z.boolean(),
  purchasedAt: z.string(),
});
export type UserInventory = z.infer<typeof UserInventorySchema>;

export const RewardLedgerEntrySchema = z.object({
  id: z.string().uuid(),
  userId: z.string().uuid(),
  sourceType: RewardSourceTypeSchema,
  sourceId: z.string(),
  idempotencyKey: z.string(),
  xpDelta: z.number().int(),
  goldDelta: z.number().int(),
  attributeDeltas: z.record(AttributeKeySchema, z.number().int()),
  reason: z.string(),
  createdAt: z.string(),
});
export type RewardLedgerEntry = z.infer<typeof RewardLedgerEntrySchema>;

export const NotificationPreferencesSchema = z.object({
  userId: z.string().uuid(),
  questRemindersEnabled: z.boolean(),
  focusCompletionEnabled: z.boolean(),
  reminderHour: z.number().int().min(0).max(23),
  reminderMinute: z.number().int().min(0).max(59),
  quietHoursStart: z.number().int().min(0).max(23),
  quietHoursEnd: z.number().int().min(0).max(23),
  hapticsEnabled: z.boolean(),
  reducedMotion: z.boolean(),
  themeMode: z.enum(["dark", "light"]),
});
export type NotificationPreferences = z.infer<
  typeof NotificationPreferencesSchema
>;

export const SyncOperationSchema = z.object({
  id: z.string().uuid(),
  userId: z.string().uuid(),
  operationType: z.string(),
  payloadJson: z.string(),
  idempotencyKey: z.string(),
  status: SyncStatusSchema,
  attempts: z.number().int().min(0),
  nextRetryAt: z.string().nullable(),
  lastError: z.string().nullable(),
  createdAt: z.string(),
  updatedAt: z.string(),
});
export type SyncOperation = z.infer<typeof SyncOperationSchema>;

export const CompletionResultSchema = z.object({
  eventId: z.string(),
  status: z.enum(["accepted", "already_processed"]),
  xpAwarded: z.number().int().min(0),
  goldAwarded: z.number().int().min(0),
  attributeChanges: z.record(AttributeKeySchema, z.number().int()),
  levelUp: z.boolean(),
  newLevel: z.number().int().min(1),
  newRank: HunterRankSchema,
  ledgerEntryId: z.string(),
});
export type CompletionResult = z.infer<typeof CompletionResultSchema>;
