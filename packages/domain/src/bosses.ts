import type {
  AttributeKey,
  BossDefinition,
  HunterStats,
  InventoryItem,
} from "@arise/contracts";
import { getRankIndex } from "./progression";
import { calculateEquipmentBonuses } from "./rewards";

export interface BossEligibilityResult {
  eligible: boolean;
  missingReasons: string[];
  allChallengesChecked: boolean;
}

export function getEffectiveAttributes(
  stats: HunterStats,
  equippedItems: readonly InventoryItem[],
): Record<AttributeKey, number> {
  const bonuses = calculateEquipmentBonuses(equippedItems);
  return {
    strength: stats.strength + bonuses.attributeBonuses.strength,
    vitality: stats.vitality + bonuses.attributeBonuses.vitality,
    intelligence: stats.intelligence + bonuses.attributeBonuses.intelligence,
    discipline: stats.discipline + bonuses.attributeBonuses.discipline,
    sense: stats.sense + bonuses.attributeBonuses.sense,
  };
}

export function evaluateBossEligibility(
  boss: BossDefinition,
  stats: HunterStats,
  equippedItems: readonly InventoryItem[],
  checklistProgress: Record<string, boolean>,
): BossEligibilityResult {
  const missingReasons: string[] = [];

  if (getRankIndex(stats.rank) < getRankIndex(boss.rankGate)) {
    missingReasons.push(`Requires Rank ${boss.rankGate}`);
  }

  if (stats.level < boss.minLevel) {
    missingReasons.push(`Requires Level ${boss.minLevel} (currently ${stats.level})`);
  }

  if (stats.longestStreak < boss.minStreakDays && stats.currentStreak < boss.minStreakDays) {
    missingReasons.push(
      `Requires ${boss.minStreakDays}-day streak (best: ${stats.longestStreak})`,
    );
  }

  const effective = getEffectiveAttributes(stats, equippedItems);
  for (const [attrKey, requiredVal] of Object.entries(boss.requiredAttributes)) {
    if (typeof requiredVal === "number") {
      const currentVal = effective[attrKey as AttributeKey];
      if (currentVal < requiredVal) {
        missingReasons.push(
          `Requires ${attrKey.toUpperCase()} ${requiredVal} (currently ${currentVal})`,
        );
      }
    }
  }

  const allChallengesChecked = boss.challenges.every(
    (c) => checklistProgress[c.id] === true,
  );
  if (!allChallengesChecked) {
    missingReasons.push("Complete all real-world challenge items");
  }

  return {
    eligible: missingReasons.length === 0,
    missingReasons,
    allChallengesChecked,
  };
}
