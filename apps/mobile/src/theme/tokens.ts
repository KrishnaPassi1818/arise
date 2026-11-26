import type { HunterRank, ItemRarity } from "@arise/contracts";

export const darkPalette = {
  bg: "#07090F",
  surface: "#0E131F",
  surfaceElevated: "#151C2C",
  border: "#1F2A40",
  borderAccent: "#2A4A7F",
  textPrimary: "#F0F4FC",
  textSecondary: "#94A3B8",
  textMuted: "#64748B",
  accent: "#38BDF8",
  accentMuted: "rgba(56, 189, 248, 0.14)",
  accentBorder: "rgba(56, 189, 248, 0.4)",
  success: "#34D399",
  successMuted: "rgba(52, 211, 153, 0.14)",
  warning: "#FBBF24",
  warningMuted: "rgba(251, 191, 36, 0.14)",
  danger: "#F87171",
  dangerMuted: "rgba(248, 113, 113, 0.14)",
  gold: "#F59E0B",
};

export const lightPalette = {
  bg: "#F3F6FB",
  surface: "#FFFFFF",
  surfaceElevated: "#EBF1F8",
  border: "#D4DFEE",
  borderAccent: "#7DD3FC",
  textPrimary: "#0F172A",
  textSecondary: "#475569",
  textMuted: "#64748B",
  accent: "#0284C7",
  accentMuted: "rgba(2, 132, 199, 0.1)",
  accentBorder: "rgba(2, 132, 199, 0.35)",
  success: "#059669",
  successMuted: "rgba(5, 150, 105, 0.1)",
  warning: "#D97706",
  warningMuted: "rgba(217, 119, 6, 0.1)",
  danger: "#DC2626",
  dangerMuted: "rgba(220, 38, 38, 0.1)",
  gold: "#D97706",
};

export type ThemePalette = typeof darkPalette;

export const RANK_COLORS: Record<HunterRank, string> = {
  E: "#94A3B8",
  D: "#34D399",
  C: "#38BDF8",
  B: "#818CF8",
  A: "#F59E0B",
  S: "#F43F5E",
};

export const RARITY_COLORS: Record<ItemRarity, string> = {
  common: "#94A3B8",
  uncommon: "#34D399",
  rare: "#38BDF8",
  epic: "#A78BFA",
  legendary: "#F59E0B",
};

export const spacing = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 24,
  xxl: 32,
} as const;

export const radius = {
  sm: 6,
  md: 10,
  lg: 14,
} as const;
