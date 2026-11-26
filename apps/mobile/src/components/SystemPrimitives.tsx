import React from "react";
import {
  Pressable,
  StyleSheet,
  Text,
  View,
  type StyleProp,
  type ViewStyle,
} from "react-native";
import type { HunterRank } from "@arise/contracts";
import { RANK_COLORS, radius, spacing, type ThemePalette } from "../theme/tokens";

export function SystemPanel({
  children,
  palette,
  accent = false,
  style,
}: {
  children: React.ReactNode;
  palette: ThemePalette;
  accent?: boolean;
  style?: StyleProp<ViewStyle>;
}) {
  return (
    <View
      style={[
        styles.panel,
        {
          backgroundColor: palette.surface,
          borderColor: accent ? palette.accentBorder : palette.border,
        },
        style,
      ]}
    >
      {children}
    </View>
  );
}

export function SystemButton({
  label,
  onPress,
  palette,
  variant = "primary",
  disabled = false,
  accessibilityLabel,
}: {
  label: string;
  onPress: () => void;
  palette: ThemePalette;
  variant?: "primary" | "secondary" | "danger" | "ghost";
  disabled?: boolean;
  accessibilityLabel?: string;
}) {
  const bg =
    variant === "primary"
      ? palette.accent
      : variant === "danger"
        ? palette.dangerMuted
        : variant === "secondary"
          ? palette.surfaceElevated
          : "transparent";

  const borderColor =
    variant === "primary"
      ? palette.accent
      : variant === "danger"
        ? palette.danger
        : palette.border;

  const textColor =
    variant === "primary"
      ? "#05080F"
      : variant === "danger"
        ? palette.danger
        : palette.textPrimary;

  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? label}
      style={({ pressed }) => [
        styles.button,
        {
          backgroundColor: bg,
          borderColor,
          opacity: disabled ? 0.45 : pressed ? 0.8 : 1,
        },
      ]}
    >
      <Text style={[styles.buttonText, { color: textColor }]}>{label}</Text>
    </Pressable>
  );
}

export function ProgressBar({
  ratio,
  palette,
  color,
  height = 8,
}: {
  ratio: number;
  palette: ThemePalette;
  color?: string;
  height?: number;
}) {
  const pct = Math.max(0, Math.min(1, ratio)) * 100;
  return (
    <View
      style={[
        styles.track,
        { backgroundColor: palette.surfaceElevated, height, borderRadius: height / 2 },
      ]}
    >
      <View
        style={{
          width: `${pct}%`,
          height: "100%",
          backgroundColor: color ?? palette.accent,
          borderRadius: height / 2,
        }}
      />
    </View>
  );
}

export function RankBadge({
  rank,
  size = "md",
}: {
  rank: HunterRank;
  size?: "sm" | "md" | "lg";
}) {
  const color = RANK_COLORS[rank];
  const padH = size === "lg" ? 14 : size === "sm" ? 8 : 10;
  const padV = size === "lg" ? 6 : size === "sm" ? 2 : 4;
  const fontSize = size === "lg" ? 18 : size === "sm" ? 11 : 13;

  return (
    <View
      style={{
        borderWidth: 1,
        borderColor: color,
        backgroundColor: `${color}22`,
        paddingHorizontal: padH,
        paddingVertical: padV,
        borderRadius: radius.sm,
        alignSelf: "flex-start",
      }}
    >
      <Text style={{ color, fontWeight: "800", fontSize, letterSpacing: 1 }}>
        {rank}-RANK
      </Text>
    </View>
  );
}

export function StatusChip({
  label,
  color,
  bg,
}: {
  label: string;
  color: string;
  bg: string;
}) {
  return (
    <View
      style={{
        backgroundColor: bg,
        paddingHorizontal: 8,
        paddingVertical: 3,
        borderRadius: radius.sm,
        alignSelf: "flex-start",
      }}
    >
      <Text style={{ color, fontSize: 11, fontWeight: "700", letterSpacing: 0.5 }}>
        {label.toUpperCase()}
      </Text>
    </View>
  );
}

export function EmptyState({
  title,
  message,
  palette,
}: {
  title: string;
  message: string;
  palette: ThemePalette;
}) {
  return (
    <SystemPanel palette={palette} style={{ alignItems: "center", padding: spacing.xl }}>
      <Text style={{ color: palette.textPrimary, fontSize: 16, fontWeight: "700", marginBottom: 6 }}>
        {title}
      </Text>
      <Text style={{ color: palette.textSecondary, fontSize: 13, textAlign: "center" }}>
        {message}
      </Text>
    </SystemPanel>
  );
}

const styles = StyleSheet.create({
  panel: {
    borderWidth: 1,
    borderRadius: radius.md,
    padding: spacing.lg,
  },
  button: {
    borderWidth: 1,
    borderRadius: radius.sm,
    paddingVertical: 12,
    paddingHorizontal: 16,
    minHeight: 46,
    alignItems: "center",
    justifyContent: "center",
  },
  buttonText: {
    fontSize: 14,
    fontWeight: "700",
    letterSpacing: 0.5,
  },
  track: {
    width: "100%",
    overflow: "hidden",
  },
});
