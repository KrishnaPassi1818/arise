import type { HunterStats } from "@arise/contracts";
import { QUEST_TEMPLATES, STORE_CATALOG } from "./balance";
import { applyRewardsToStats } from "./progression";
import { calculateFocusReward, calculateQuestReward } from "./rewards";
import { addDaysToIsoDate, isRestDay, updateStreakOnActivity } from "./streaks";

function simulateDays(days: number, role: "student" | "general"): void {
  let stats: HunterStats = {
    userId: "00000000-0000-4000-8000-000000000001",
    level: 1,
    totalXp: 0,
    gold: 0,
    rank: "E",
    strength: 1,
    vitality: 1,
    intelligence: 1,
    discipline: 1,
    sense: 1,
    currentStreak: 0,
    longestStreak: 0,
    lastActiveDate: null,
    updatedAt: "2026-01-01T00:00:00.000Z",
  };

  const equipped = [STORE_CATALOG[0]!];
  const restDays = [0]; // Sunday
  let currentDate = "2026-01-01";
  const templates = QUEST_TEMPLATES.filter(
    (t) => t.role === role || t.role === "all",
  );

  for (let d = 1; d <= days; d++) {
    if (!isRestDay(currentDate, restDays)) {
      for (const tpl of templates) {
        const r = calculateQuestReward(
          tpl.difficulty,
          tpl.category,
          equipped,
          tpl.targetAttribute,
        );
        stats = applyRewardsToStats(
          stats,
          r.xp,
          r.gold,
          r.attributeChanges,
          `${currentDate}T18:00:00.000Z`,
        ).nextStats;
      }

      const focus = calculateFocusReward(30, equipped);
      stats = applyRewardsToStats(
        stats,
        focus.xp,
        focus.gold,
        focus.attributeChanges,
        `${currentDate}T20:00:00.000Z`,
      ).nextStats;

      const streak = updateStreakOnActivity(stats, currentDate, restDays, true);
      stats = { ...stats, ...streak };
    }
    currentDate = addDaysToIsoDate(currentDate, 1);
  }

  console.log(
    `[${role.toUpperCase()} | ${days}d] Level ${stats.level} | XP ${stats.totalXp} | Gold ${stats.gold} | Streak ${stats.longestStreak} | STR:${stats.strength} VIT:${stats.vitality} INT:${stats.intelligence} DIS:${stats.discipline} SEN:${stats.sense}`,
  );
}

for (const horizon of [30, 90, 180, 365]) {
  simulateDays(horizon, "student");
  simulateDays(horizon, "general");
}
