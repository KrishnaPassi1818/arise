import type { HunterStats } from "@arise/contracts";

export function getLocalDateString(date: Date, timezone: string): string {
  try {
    return new Intl.DateTimeFormat("en-CA", {
      timeZone: timezone,
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
    }).format(date);
  } catch {
    return date.toISOString().slice(0, 10);
  }
}

export function getWeekdayForDate(dateIso: string): number {
  const [y, m, d] = dateIso.split("-").map(Number);
  const utcDate = new Date(Date.UTC(y ?? 2026, (m ?? 1) - 1, d ?? 1));
  return utcDate.getUTCDay();
}

export function isRestDay(dateIso: string, restDays: readonly number[]): boolean {
  const weekday = getWeekdayForDate(dateIso);
  return restDays.includes(weekday);
}

export function addDaysToIsoDate(dateIso: string, days: number): string {
  const [y, m, d] = dateIso.split("-").map(Number);
  const utcDate = new Date(Date.UTC(y ?? 2026, (m ?? 1) - 1, (d ?? 1) + days));
  return utcDate.toISOString().slice(0, 10);
}

/**
 * Evaluates streak updates on activity completion.
 * Non-destructive: never reduces XP, Gold, or attributes.
 */
export function updateStreakOnActivity(
  stats: HunterStats,
  activityDateIso: string,
  restDays: readonly number[],
  penaltiesEnabled: boolean,
): { currentStreak: number; longestStreak: number; lastActiveDate: string } {
  if (stats.lastActiveDate === activityDateIso) {
    return {
      currentStreak: stats.currentStreak,
      longestStreak: stats.longestStreak,
      lastActiveDate: activityDateIso,
    };
  }

  if (!stats.lastActiveDate) {
    const nextCurrent = 1;
    return {
      currentStreak: nextCurrent,
      longestStreak: Math.max(stats.longestStreak, nextCurrent),
      lastActiveDate: activityDateIso,
    };
  }

  // Walk days between lastActiveDate + 1 and activityDateIso - 1.
  // If any intermediate day was NOT a rest day and penalties are enabled, streak resets to 1.
  let gapHasNonRestDay = false;
  let cursor = addDaysToIsoDate(stats.lastActiveDate, 1);
  let guard = 0;
  while (cursor < activityDateIso && guard < 400) {
    if (!isRestDay(cursor, restDays)) {
      gapHasNonRestDay = true;
      break;
    }
    cursor = addDaysToIsoDate(cursor, 1);
    guard += 1;
  }

  const nextCurrent =
    gapHasNonRestDay && penaltiesEnabled ? 1 : stats.currentStreak + 1;

  return {
    currentStreak: nextCurrent,
    longestStreak: Math.max(stats.longestStreak, nextCurrent),
    lastActiveDate: activityDateIso,
  };
}
