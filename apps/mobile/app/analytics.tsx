import { useRouter } from "expo-router";
import { ArrowLeft } from "lucide-react-native";
import React from "react";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { ProgressBar, SystemPanel } from "../src/components/SystemPrimitives";
import { useAnalytics, useHunterStats } from "../src/hooks/useAriseData";
import { useThemePalette } from "../src/state/uiStore";
import { spacing } from "../src/theme/tokens";

export default function AnalyticsScreen() {
  const router = useRouter();
  const palette = useThemePalette();
  const { data: analytics } = useAnalytics();
  const { data: stats } = useHunterStats();

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: palette.bg }}
      contentContainerStyle={styles.container}
    >
      <View style={styles.headerRow}>
        <Pressable onPress={() => router.back()} style={styles.backBtn}>
          <ArrowLeft size={20} color={palette.textPrimary} />
        </Pressable>
        <Text style={[styles.title, { color: palette.textPrimary }]}>
          Hunter Analytics
        </Text>
      </View>

      <View style={styles.grid}>
        <SystemPanel palette={palette} style={styles.metricCard}>
          <Text style={{ color: palette.textSecondary, fontSize: 11, fontWeight: "700" }}>
            QUESTS DONE
          </Text>
          <Text style={{ color: palette.accent, fontSize: 24, fontWeight: "800" }}>
            {analytics?.totalQuestsCompleted ?? 0}
          </Text>
        </SystemPanel>
        <SystemPanel palette={palette} style={styles.metricCard}>
          <Text style={{ color: palette.textSecondary, fontSize: 11, fontWeight: "700" }}>
            FOCUS MINUTES
          </Text>
          <Text style={{ color: palette.accent, fontSize: 24, fontWeight: "800" }}>
            {analytics?.totalFocusMinutes ?? 0}m
          </Text>
        </SystemPanel>
      </View>

      <SystemPanel palette={palette} style={{ gap: 8 }}>
        <View style={styles.rowBetween}>
          <Text style={{ color: palette.textPrimary, fontWeight: "700" }}>
            Quest Completion Rate
          </Text>
          <Text style={{ color: palette.success, fontWeight: "800" }}>
            {analytics?.completionRatePct ?? 0}%
          </Text>
        </View>
        <ProgressBar
          ratio={(analytics?.completionRatePct ?? 0) / 100}
          palette={palette}
          color={palette.success}
        />
        <Text style={{ color: palette.textSecondary, fontSize: 12 }}>
          Best Streak: {stats?.longestStreak ?? 0} days · Tasks Completed:{" "}
          {analytics?.totalTasksCompleted ?? 0}
        </Text>
      </SystemPanel>

      <Text style={{ color: palette.textPrimary, fontWeight: "800", fontSize: 16 }}>
        Reward Ledger (Append-Only)
      </Text>
      {(analytics?.recentLedger ?? []).length === 0 ? (
        <Text style={{ color: palette.textMuted, fontSize: 13 }}>
          No reward transactions recorded yet.
        </Text>
      ) : (
        analytics?.recentLedger.map((entry) => (
          <SystemPanel key={entry.id} palette={palette} style={{ paddingVertical: 10 }}>
            <View style={styles.rowBetween}>
              <Text style={{ color: palette.textPrimary, fontWeight: "700", flex: 1 }}>
                {entry.reason}
              </Text>
              <Text style={{ color: palette.accent, fontWeight: "800", fontSize: 12 }}>
                {entry.xpDelta > 0 ? `+${entry.xpDelta} XP ` : ""}
                {entry.goldDelta !== 0
                  ? `${entry.goldDelta > 0 ? "+" : ""}${entry.goldDelta}G`
                  : ""}
              </Text>
            </View>
          </SystemPanel>
        ))
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { padding: spacing.lg, gap: spacing.md, paddingBottom: 32 },
  headerRow: { flexDirection: "row", alignItems: "center", gap: 12 },
  backBtn: { padding: 6 },
  title: { fontSize: 20, fontWeight: "800" },
  grid: { flexDirection: "row", gap: spacing.sm },
  metricCard: { flex: 1, gap: 4 },
  rowBetween: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
});
