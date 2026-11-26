import type {
  AttributeKey,
  BossDefinition,
  HunterRank,
  HunterRole,
  InventoryItem,
  QuestCategory,
  QuestDifficulty,
  TaskPriority,
} from "@arise/contracts";

export const GAME_BALANCE_VERSION = "1.0.0";

export const RANK_ORDER: readonly HunterRank[] = ["E", "D", "C", "B", "A", "S"];

export const QUEST_BASE_REWARDS: Record<
  QuestDifficulty,
  { xp: number; gold: number; attributeGain: number }
> = {
  small: { xp: 10, gold: 4, attributeGain: 1 },
  medium: { xp: 20, gold: 8, attributeGain: 2 },
  large: { xp: 35, gold: 14, attributeGain: 3 },
  major: { xp: 50, gold: 20, attributeGain: 4 },
};

export const TASK_BASE_REWARDS: Record<
  TaskPriority,
  { xp: number; gold: number; attributeGain: number }
> = {
  low: { xp: 8, gold: 3, attributeGain: 1 },
  medium: { xp: 15, gold: 6, attributeGain: 1 },
  high: { xp: 25, gold: 10, attributeGain: 2 },
};

export const FOCUS_RULES = {
  minEligibleMinutes: 15,
  maxXpPerSession: 45,
  xpPerTwoMinutes: 1,
  senseThresholdHighMinutes: 40,
} as const;

export const EQUIPMENT_CAPS = {
  maxXpBonusPct: 0.25,
  maxGoldBonusPct: 0.25,
} as const;

export const CATEGORY_TO_ATTRIBUTE: Record<QuestCategory, AttributeKey> = {
  fitness: "strength",
  health: "vitality",
  study: "intelligence",
  career: "discipline",
  personal: "discipline",
  custom: "discipline",
};

export const BOSS_CATALOG: readonly BossDefinition[] = [
  {
    id: "10000000-0000-4000-8000-000000000001",
    slug: "iron-sentinel",
    name: "Iron Sentinel",
    title: "Gatekeeper of the First Awakening",
    description:
      "A towering obsidian-armored construct that tests basic physical and mental consistency.",
    rankGate: "E",
    nextRank: "D",
    minLevel: 3,
    requiredAttributes: { strength: 4, vitality: 4, discipline: 4 },
    minStreakDays: 3,
    challenges: [
      { id: "c1", label: "Complete 3 consecutive days of quests" },
      { id: "c2", label: "Finish 2 valid deep-work focus sessions" },
      { id: "c3", label: "Complete at least 1 Fitness or Health quest" },
    ],
    xpReward: 75,
    goldReward: 40,
    sortOrder: 1,
  },
  {
    id: "10000000-0000-4000-8000-000000000002",
    slug: "archive-warden",
    name: "Archive Warden",
    title: "Keeper of Quiet Mastery",
    description:
      "A silent scholar-automaton guarding the threshold of structured focus and learning.",
    rankGate: "D",
    nextRank: "C",
    minLevel: 7,
    requiredAttributes: { intelligence: 8, sense: 7, discipline: 8 },
    minStreakDays: 5,
    challenges: [
      { id: "c1", label: "Maintain a 5-day active streak" },
      { id: "c2", label: "Accumulate 120 minutes of focused deep work" },
      { id: "c3", label: "Complete 3 Study or Career quests" },
    ],
    xpReward: 140,
    goldReward: 75,
    sortOrder: 2,
  },
  {
    id: "10000000-0000-4000-8000-000000000003",
    slug: "crimson-stalker",
    name: "Crimson Stalker",
    title: "Hunter of Relentless Habits",
    description:
      "An agile shadow beast that punishes hesitation and rewards decisive execution.",
    rankGate: "C",
    nextRank: "B",
    minLevel: 12,
    requiredAttributes: { strength: 12, vitality: 12, discipline: 14 },
    minStreakDays: 7,
    challenges: [
      { id: "c1", label: "Reach a 7-day unbroken streak" },
      { id: "c2", label: "Complete 5 High-Priority tasks" },
      { id: "c3", label: "Log 300 total focus minutes" },
    ],
    xpReward: 220,
    goldReward: 120,
    sortOrder: 3,
  },
  {
    id: "10000000-0000-4000-8000-000000000004",
    slug: "obsidian-sovereign",
    name: "Obsidian Sovereign",
    title: "Commander of the High Gate",
    description:
      "An armored sovereign demanding balanced mastery across body, mind, and focus.",
    rankGate: "B",
    nextRank: "A",
    minLevel: 18,
    requiredAttributes: {
      strength: 16,
      vitality: 16,
      intelligence: 16,
      discipline: 16,
      sense: 16,
    },
    minStreakDays: 14,
    challenges: [
      { id: "c1", label: "Sustain a 14-day progression streak" },
      { id: "c2", label: "Complete 10 Large or Major quests" },
      { id: "c3", label: "Accumulate 600 minutes of deep focus" },
    ],
    xpReward: 340,
    goldReward: 180,
    sortOrder: 4,
  },
  {
    id: "10000000-0000-4000-8000-000000000005",
    slug: "astral-monarch",
    name: "Astral Monarch",
    title: "Architect of S-Rank Ascension",
    description:
      "A celestial sentinel whose trial separates dedicated practitioners from elites.",
    rankGate: "A",
    nextRank: "S",
    minLevel: 25,
    requiredAttributes: {
      strength: 24,
      vitality: 24,
      intelligence: 24,
      discipline: 24,
      sense: 24,
    },
    minStreakDays: 21,
    challenges: [
      { id: "c1", label: "Achieve a 21-day streak" },
      { id: "c2", label: "Log 1,500 total focus minutes" },
      { id: "c3", label: "Complete 20 quests across 3+ categories" },
    ],
    xpReward: 500,
    goldReward: 300,
    sortOrder: 5,
  },
  {
    id: "10000000-0000-4000-8000-000000000006",
    slug: "apex-shadow",
    name: "Apex Shadow",
    title: "Final Trial of Self-Mastery",
    description:
      "The ultimate mirror of your discipline. Defeating it certifies true S-Rank mastery.",
    rankGate: "S",
    nextRank: "S",
    minLevel: 32,
    requiredAttributes: {
      strength: 35,
      vitality: 35,
      intelligence: 35,
      discipline: 35,
      sense: 35,
    },
    minStreakDays: 30,
    challenges: [
      { id: "c1", label: "Achieve a 30-day unbroken streak" },
      { id: "c2", label: "Log 2,500 total focus minutes" },
      { id: "c3", label: "Complete 50 actionable tasks" },
    ],
    xpReward: 800,
    goldReward: 500,
    sortOrder: 6,
  },
];

export const STORE_CATALOG: readonly InventoryItem[] = [
  {
    id: "20000000-0000-4000-8000-000000000001",
    slug: "cobalt-stylus",
    name: "Cobalt Stylus",
    description: "Precision instrument for deep study and deliberate problem solving.",
    slot: "weapon",
    rarity: "common",
    priceGold: 35,
    xpBonusPct: 0.05,
    goldBonusPct: 0,
    attributeBonus: { intelligence: 1 },
  },
  {
    id: "20000000-0000-4000-8000-000000000002",
    slug: "vanguard-edge",
    name: "Vanguard Edge",
    description: "Balanced training blade that sharpens daily execution.",
    slot: "weapon",
    rarity: "rare",
    priceGold: 120,
    xpBonusPct: 0.1,
    goldBonusPct: 0.05,
    attributeBonus: { strength: 2, discipline: 1 },
  },
  {
    id: "20000000-0000-4000-8000-000000000003",
    slug: "carbon-weave-vest",
    name: "Carbon Weave Vest",
    description: "Lightweight protective gear built for sustained physical recovery.",
    slot: "armor",
    rarity: "uncommon",
    priceGold: 65,
    xpBonusPct: 0.04,
    goldBonusPct: 0.04,
    attributeBonus: { vitality: 2 },
  },
  {
    id: "20000000-0000-4000-8000-000000000004",
    slug: "chronometer-band",
    name: "Chronometer Band",
    description: "Minimalist wrist chronometer tuned for uninterrupted focus blocks.",
    slot: "accessory",
    rarity: "uncommon",
    priceGold: 80,
    xpBonusPct: 0.06,
    goldBonusPct: 0.04,
    attributeBonus: { sense: 2 },
  },
  {
    id: "20000000-0000-4000-8000-000000000005",
    slug: "obsidian-sigil",
    name: "Obsidian Sigil",
    description: "An engraved focus rune that amplifies reward efficiency.",
    slot: "rune",
    rarity: "epic",
    priceGold: 190,
    xpBonusPct: 0.1,
    goldBonusPct: 0.12,
    attributeBonus: { discipline: 2, sense: 2 },
  },
  {
    id: "20000000-0000-4000-8000-000000000006",
    slug: "sovereign-mantle",
    name: "Sovereign Mantle",
    description: "Ceremonial cloak awarded to Hunters approaching S-Rank mastery.",
    slot: "armor",
    rarity: "legendary",
    priceGold: 320,
    xpBonusPct: 0.12,
    goldBonusPct: 0.12,
    attributeBonus: { vitality: 3, discipline: 3 },
  },
];

export interface QuestTemplate {
  id: string;
  role: HunterRole | "all";
  title: string;
  description: string;
  category: QuestCategory;
  difficulty: QuestDifficulty;
  estimatedMinutes: number;
  targetAttribute: AttributeKey;
}

export const QUEST_TEMPLATES: readonly QuestTemplate[] = [
  {
    id: "30000000-0000-4000-8000-000000000001",
    role: "student",
    title: "Deep Study Block",
    description: "Complete 45 minutes of distraction-free study or problem solving.",
    category: "study",
    difficulty: "large",
    estimatedMinutes: 45,
    targetAttribute: "intelligence",
  },
  {
    id: "30000000-0000-4000-8000-000000000002",
    role: "student",
    title: "Active Recall Review",
    description: "Review notes and test yourself on key concepts from today's material.",
    category: "study",
    difficulty: "medium",
    estimatedMinutes: 25,
    targetAttribute: "intelligence",
  },
  {
    id: "30000000-0000-4000-8000-000000000003",
    role: "all",
    title: "Physical Conditioning",
    description: "Complete a structured workout, run, or mobility session.",
    category: "fitness",
    difficulty: "medium",
    estimatedMinutes: 30,
    targetAttribute: "strength",
  },
  {
    id: "30000000-0000-4000-8000-000000000004",
    role: "all",
    title: "Hydration & Recovery",
    description: "Hit your daily hydration target and take a deliberate screen break.",
    category: "health",
    difficulty: "small",
    estimatedMinutes: 15,
    targetAttribute: "vitality",
  },
  {
    id: "30000000-0000-4000-8000-000000000005",
    role: "general",
    title: "High-Leverage Career Work",
    description: "Ship one meaningful deliverable or skill-building block.",
    category: "career",
    difficulty: "large",
    estimatedMinutes: 50,
    targetAttribute: "discipline",
  },
  {
    id: "30000000-0000-4000-8000-000000000006",
    role: "all",
    title: "Evening Plan & Reset",
    description: "Review completed work and set top 3 priorities for tomorrow.",
    category: "personal",
    difficulty: "small",
    estimatedMinutes: 10,
    targetAttribute: "discipline",
  },
  {
    id: "30000000-0000-4000-8000-000000000007",
    role: "custom",
    title: "Core Craft Practice",
    description: "Dedicate focused effort toward your primary personal objective.",
    category: "custom",
    difficulty: "medium",
    estimatedMinutes: 30,
    targetAttribute: "sense",
  },
];
