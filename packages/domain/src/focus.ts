import { FOCUS_RULES } from "./balance";

export function calculateElapsedFocusMs(
  startedAtIso: string,
  pausedAtIso: string | null,
  totalPausedMs: number,
  nowMs: number,
): number {
  const startedMs = Date.parse(startedAtIso);
  if (Number.isNaN(startedMs)) return 0;
  const effectiveEndMs = pausedAtIso ? Date.parse(pausedAtIso) : nowMs;
  const rawElapsed = Math.max(0, effectiveEndMs - startedMs - Math.max(0, totalPausedMs));
  return rawElapsed;
}

export function isFocusSessionValidForReward(actualMinutes: number): boolean {
  return actualMinutes >= FOCUS_RULES.minEligibleMinutes;
}
