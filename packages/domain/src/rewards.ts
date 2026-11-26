import type {
  AttributeKey,
  InventoryItem,
  QuestCategory,
  QuestDifficulty,
  TaskPriority,
} from "@arise/contracts";
import {
  CATEGORY_TO_ATTRIBUTE,
  EQUIPMENT_CAPS,
  FOCUS_RULES,
  QUEST_BASE_REWARDS,
  TASK_BASE_REWARDS,
} from "./balance";

export interface EquipmentBonusSummary {
  xpBonusPct: number;
  goldBonusPct: number;
  attributeBonuses: Record<AttributeKey, number>;
}

export function calculateEquipmentBonuses(
  equippedItems: readonly InventoryItem[],
): EquipmentBonusSummary {
  let rawXp = 0;
  let rawGold = 0;
  const attributeBonuses: Record<AttributeKey, number> = {
    strength: 0,
    vitality: 0,
    intelligence: 0,
    discipline: 0,
    sense: 0,
  };

  for (const item of equippedItems) {
    rawXp += Math.max(0, item.xpBonusPct);
    rawGold += Math.max(0, item.goldBonusPct);
    for (const [key, val] of Object.entries(item.attributeBonus)) {
      const attr = key as AttributeKey;
      if (typeof val === "number" && val > 0) {
        attributeBonuses[attr] += val;
      }
    }
  }

  return {
    xpBonusPct: Math.min(EQUIPMENT_CAPS.maxXpBonusPct, rawXp),
    goldBonusPct: Math.min(EQUIPMENT_CAPS.maxGoldBonusPct, rawGold),
    attributeBonuses,
  };
}

export interface ComputedReward {
  xp: number;
  gold: number;
  attributeChanges: Partial<Record<AttributeKey, number>>;
}

export function calculateQuestReward(
  difficulty: QuestDifficulty,
  category: QuestCategory,
  equippedItems: readonly InventoryItem[],
  targetAttribute?: AttributeKey,
): ComputedReward {
  const base = QUEST_BASE_REWARDS[difficulty];
  const bonuses = calculateEquipmentBonuses(equippedItems);
  const attr = targetAttribute ?? CATEGORY_TO_ATTRIBUTE[category];

  return {
    xp: Math.round(base.xp * (1 + bonuses.xpBonusPct)),
    gold: Math.round(base.gold * (1 + bonuses.goldBonusPct)),
    attributeChanges: { [attr]: base.attributeGain },
  };
}

export function calculateTaskReward(
  priority: TaskPriority,
  equippedItems: readonly InventoryItem[],
): ComputedReward {
  const base = TASK_BASE_REWARDS[priority];
  const bonuses = calculateEquipmentBonuses(equippedItems);

  return {
    xp: Math.round(base.xp * (1 + bonuses.xpBonusPct)),
    gold: Math.round(base.gold * (1 + bonuses.goldBonusPct)),
    attributeChanges: { discipline: base.attributeGain },
  };
}

export function calculateFocusReward(
  actualMinutes: number,
  equippedItems: readonly InventoryItem[],
): ComputedReward {
  if (actualMinutes < FOCUS_RULES.minEligibleMinutes) {
    return { xp: 0, gold: 0, attributeChanges: {} };
  }

  const baseXp = Math.min(
    FOCUS_RULES.maxXpPerSession,
    Math.floor(actualMinutes / 2) * FOCUS_RULES.xpPerTwoMinutes,
  );
  const baseGold = Math.floor(baseXp / 3);
  const senseGain =
    actualMinutes >= FOCUS_RULES.senseThresholdHighMinutes ? 2 : 1;

  const bonuses = calculateEquipmentBonuses(equippedItems);
  return {
    xp: Math.round(baseXp * (1 + bonuses.xpBonusPct)),
    gold: Math.round(baseGold * (1 + bonuses.goldBonusPct)),
    attributeChanges: { sense: senseGain },
  };
}
