import type { AttributeKey, HunterRank, HunterStats } from "@arise/contracts";
import { RANK_ORDER } from "./balance";

export function xpRequiredForLevel(level: number): number {
  const safeLevel = Math.max(1, Math.floor(level));
  return 100 + (safeLevel - 1) * 25;
}

export interface LevelProgress {
  level: number;
  currentLevelXp: number;
  xpToNextLevel: number;
  progressRatio: number;
}

export function calculateLevelFromTotalXp(totalXp: number): LevelProgress {
  let remaining = Math.max(0, Math.floor(totalXp));
  let level = 1;

  while (true) {
    const needed = xpRequiredForLevel(level);
    if (remaining < needed) {
      return {
        level,
        currentLevelXp: remaining,
        xpToNextLevel: needed,
        progressRatio: needed > 0 ? remaining / needed : 0,
      };
    }
    remaining -= needed;
    level += 1;
  }
}

export function applyRewardsToStats(
  stats: HunterStats,
  xpDelta: number,
  goldDelta: number,
  attributeDeltas: Partial<Record<AttributeKey, number>>,
  nowIso: string,
): {
  nextStats: HunterStats;
  levelUp: boolean;
  levelsGained: number;
} {
  const safeXp = Math.max(0, stats.totalXp + Math.max(0, Math.floor(xpDelta)));
  const safeGold = Math.max(0, stats.gold + Math.floor(goldDelta));
  const nextProgress = calculateLevelFromTotalXp(safeXp);
  const levelsGained = Math.max(0, nextProgress.level - stats.level);

  const nextStats: HunterStats = {
    ...stats,
    totalXp: safeXp,
    level: nextProgress.level,
    gold: safeGold,
    strength: stats.strength + Math.max(0, attributeDeltas.strength ?? 0),
    vitality: stats.vitality + Math.max(0, attributeDeltas.vitality ?? 0),
    intelligence:
      stats.intelligence + Math.max(0, attributeDeltas.intelligence ?? 0),
    discipline:
      stats.discipline + Math.max(0, attributeDeltas.discipline ?? 0),
    sense: stats.sense + Math.max(0, attributeDeltas.sense ?? 0),
    updatedAt: nowIso,
  };

  return {
    nextStats,
    levelUp: levelsGained > 0,
    levelsGained,
  };
}

export function getNextRank(rank: HunterRank): HunterRank | null {
  const idx = RANK_ORDER.indexOf(rank);
  if (idx < 0 || idx >= RANK_ORDER.length - 1) return null;
  return RANK_ORDER[idx + 1] ?? null;
}

export function getRankIndex(rank: HunterRank): number {
  return RANK_ORDER.indexOf(rank);
}
