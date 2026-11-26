import { describe, expect, test } from "bun:test";
import type { HunterStats } from "@arise/contracts";
import {
  BOSS_CATALOG,
  STORE_CATALOG,
  applyRewardsToStats,
  calculateElapsedFocusMs,
  calculateEquipmentBonuses,
  calculateFocusReward,
  calculateLevelFromTotalXp,
  calculateQuestReward,
  calculateTaskReward,
  evaluateBossEligibility,
  getLocalDateString,
  updateStreakOnActivity,
  xpRequiredForLevel,
} from "./index";

const baseStats: HunterStats = {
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
  updatedAt: "2026-11-25T00:00:00.000Z",
};

describe("XP curve and level boundaries", () => {
  test("xpRequiredForLevel follows 100 + (L-1)*25", () => {
    expect(xpRequiredForLevel(1)).toBe(100);
    expect(xpRequiredForLevel(2)).toBe(125);
    expect(xpRequiredForLevel(10)).toBe(325);
  });

  test("calculateLevelFromTotalXp handles exact thresholds and multi-level jumps", () => {
    expect(calculateLevelFromTotalXp(0).level).toBe(1);
    expect(calculateLevelFromTotalXp(99).level).toBe(1);
    expect(calculateLevelFromTotalXp(100).level).toBe(2);
    expect(calculateLevelFromTotalXp(100).currentLevelXp).toBe(0);
    expect(calculateLevelFromTotalXp(225).level).toBe(3);
  });

  test("applyRewardsToStats never allows negative XP, Gold, or attributes", () => {
    const res = applyRewardsToStats(
      baseStats,
      -50,
      -100,
      { strength: -3, intelligence: 2 },
      "2026-11-25T10:00:00.000Z",
    );
    expect(res.nextStats.totalXp).toBe(0);
    expect(res.nextStats.gold).toBe(0);
    expect(res.nextStats.strength).toBe(1);
    expect(res.nextStats.intelligence).toBe(3);
  });
});

describe("Equipment caps and reward calculation", () => {
  test("equipment bonuses cap at 25% XP and 25% Gold", () => {
    const bonuses = calculateEquipmentBonuses(STORE_CATALOG);
    expect(bonuses.xpBonusPct).toBe(0.25);
    expect(bonuses.goldBonusPct).toBe(0.25);
  });

  test("quest and task rewards apply attribute mapping and capped bonuses", () => {
    const questReward = calculateQuestReward("medium", "study", []);
    expect(questReward.xp).toBe(20);
    expect(questReward.gold).toBe(8);
    expect(questReward.attributeChanges.intelligence).toBe(2);

    const taskReward = calculateTaskReward("high", [STORE_CATALOG[0]!]);
    expect(taskReward.xp).toBe(26); // round(25 * 1.05)
    expect(taskReward.attributeChanges.discipline).toBe(2);
  });

  test("focus reward requires at least 15 minutes", () => {
    expect(calculateFocusReward(14, []).xp).toBe(0);
    expect(calculateFocusReward(15, []).xp).toBe(7);
    expect(calculateFocusReward(45, []).attributeChanges.sense).toBe(2);
    expect(calculateFocusReward(180, []).xp).toBe(45);
  });
});

describe("Boss eligibility and rank gates", () => {
  test("Iron Sentinel blocks ineligible Hunter and unlocks when all criteria met", () => {
    const boss = BOSS_CATALOG[0]!;
    const blocked = evaluateBossEligibility(boss, baseStats, [], {});
    expect(blocked.eligible).toBe(false);
    expect(blocked.missingReasons.length).toBeGreaterThan(2);

    const readyStats: HunterStats = {
      ...baseStats,
      level: 3,
      strength: 4,
      vitality: 4,
      discipline: 4,
      longestStreak: 3,
    };
    const unlocked = evaluateBossEligibility(boss, readyStats, [], {
      c1: true,
      c2: true,
      c3: true,
    });
    expect(unlocked.eligible).toBe(true);
    expect(unlocked.missingReasons).toHaveLength(0);
  });
});

describe("Streaks, rest days, and timestamp focus timer", () => {
  test("rest days preserve streak without penalty", () => {
    // 2026-11-28 is Saturday, 2026-11-29 is Sunday (restDay=0), 2026-11-30 is Monday
    const satStats: HunterStats = {
      ...baseStats,
      currentStreak: 4,
      longestStreak: 4,
      lastActiveDate: "2026-11-28",
    };
    const mondayResult = updateStreakOnActivity(satStats, "2026-11-30", [0], true);
    expect(mondayResult.currentStreak).toBe(5);
    expect(mondayResult.longestStreak).toBe(5);
  });

  test("missed non-rest day resets streak when penalties enabled, preserves when disabled", () => {
    const friStats: HunterStats = {
      ...baseStats,
      currentStreak: 4,
      longestStreak: 4,
      lastActiveDate: "2026-11-27", // Friday; Saturday 2026-11-28 missed
    };
    const penalized = updateStreakOnActivity(friStats, "2026-11-29", [0], true);
    expect(penalized.currentStreak).toBe(1);
    expect(penalized.longestStreak).toBe(4);

    const forgiven = updateStreakOnActivity(friStats, "2026-11-29", [0], false);
    expect(forgiven.currentStreak).toBe(5);
  });

  test("timestamp-based focus elapsed calculation handles pauses accurately", () => {
    const start = "2026-11-25T10:00:00.000Z";
    const now = Date.parse("2026-11-25T10:30:00.000Z"); // 30m later
    const elapsed = calculateElapsedFocusMs(start, null, 5 * 60_000, now);
    expect(elapsed).toBe(25 * 60_000);
  });

  test("getLocalDateString respects IANA timezone", () => {
    // 2026-11-25T20:00:00Z is already 2026-11-26 in Asia/Kolkata (+05:30)
    const utcDate = new Date("2026-11-25T20:00:00.000Z");
    expect(getLocalDateString(utcDate, "UTC")).toBe("2026-11-25");
    expect(getLocalDateString(utcDate, "Asia/Kolkata")).toBe("2026-11-26");
  });
});
