import {
  calculateLevelFromTotalXp,
  calculateQuestReward,
  evaluateBossEligibility,
  isRestDay,
} from "@arise/domain";
import { useRouter } from "expo-router";
import { CheckCircle2, Flame, Play, Plus, ShoppingBag, Timer } from "lucide-react-native";
import React from "react";
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import {
  EmptyState,
  ProgressBar,
  RankBadge,
  StatusChip,
  SystemButton,
  SystemPanel,
} from "../../src/components/SystemPrimitives";
import {
  useActiveFocusSession,
  useAriseMutations,
  useBosses,
  useDailyQuests,
  useHunterStats,
  useProfile,
  useStoreAndInventory,
  useTodayDateIso,
} from "../../src/hooks/useAriseData";
import { useThemePalette, useUiStore } from "../../src/state/uiStore";
import { radius, spacing } from "../../src/theme/tokens";

export default function SystemDashboardScreen() {
  const router = useRouter();
  const palette = useThemePalette();
  const isOffline = useUiStore((s) => s.isOfflineSimulated);
  const { data: profile, isLoading: loadingProfile } = useProfile();
  const { data: stats } = useHunterStats();
  const { data: quests = [] } = useDailyQuests();
  const { data: activeFocus } = useActiveFocusSession();
  const { data: bosses = [] } = useBosses();
  const { catalog, inventory } = useStoreAndInventory();
  const { completeQuest } = useAriseMutations();
  const todayIso = useTodayDateIso();

  if (loadingProfile || !profile || !stats) {
    return (
      <View style={[styles.center, { backgroundColor: palette.bg }]}>
        <ActivityIndicator color={palette.accent} size="large" />
      </View>
    );
  }

  const xpProgress = calculateLevelFromTotalXp(stats.totalXp);
  const completedCount = quests.filter((q) => q.status === "completed").length;
  const restDayToday = isRestDay(todayIso, profile.restDays);

  const equippedIds = new Set(
    (inventory.data ?? []).filter((i) => i.equipped).map((i) => i.itemId),
  );
  const equippedItems = (catalog.data ?? []).filter((i) => equippedIds.has(i.id));

  const nextBossEntry = bosses.find((b) => b.state.status !== "defeated");
  const nextBossEligibility = nextBossEntry
    ? evaluateBossEligibility(
        nextBossEntry.definition,
        stats,
        equippedItems,
        nextBossEntry.state.checklistProgress,
      )
    : null;

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: palette.bg }}
      contentContainerStyle={styles.container}
    >
      <View style={styles.headerRow}>
        <View>
          <Text style={[styles.kicker, { color: palette.accent }]}>SYSTEM STATUS</Text>
          <Text style={[styles.hunterName, { color: palette.textPrimary }]}>
            {profile.hunterName}
          </Text>
          <Text style={{ color: palette.textSecondary, fontSize: 12 }}>
            {profile.role.toUpperCase()} · {profile.timezone}
          </Text>
        </View>
        <View style={{ alignItems: "flex-end", gap: 6 }}>
          <RankBadge rank={stats.rank} size="md" />
          {isOffline ? (
            <StatusChip label="Offline Mode" color={palette.warning} bg={palette.warningMuted} />
          ) : null}
        </View>
      </View>

      {/* Level, XP & Gold */}
      <SystemPanel palette={palette} accent style={styles.panelGap}>
        <View style={styles.rowBetween}>
          <Text style={[styles.levelText, { color: palette.textPrimary }]}>
            Level {stats.level}
          </Text>
          <Text style={{ color: palette.gold, fontWeight: "800", fontSize: 15 }}>
            {stats.gold} GOLD
          </Text>
        </View>
        <ProgressBar ratio={xpProgress.progressRatio} palette={palette} height={10} />
        <View style={styles.rowBetween}>
          <Text style={{ color: palette.textSecondary, fontSize: 12 }}>
            {xpProgress.currentLevelXp} / {xpProgress.xpToNextLevel} XP to Level {stats.level + 1}
          </Text>
          <View style={styles.streakRow}>
            <Flame size={14} color={palette.warning} />
            <Text style={{ color: palette.textPrimary, fontWeight: "700", fontSize: 12 }}>
              {stats.currentStreak}d streak
            </Text>
          </View>
        </View>
      </SystemPanel>

      {/* Quick Actions */}
      <View style={styles.quickGrid}>
        <Pressable
          onPress={() => router.push("/focus")}
          style={[
            styles.quickBtn,
            { backgroundColor: palette.surface, borderColor: palette.border },
          ]}
        >
          <Timer size={18} color={palette.accent} />
          <Text style={[styles.quickLabel, { color: palette.textPrimary }]}>
            {activeFocus ? "Active Focus" : "Focus Timer"}
          </Text>
        </Pressable>
        <Pressable
          onPress={() => router.push("/tasks")}
          style={[
            styles.quickBtn,
            { backgroundColor: palette.surface, borderColor: palette.border },
          ]}
        >
          <Plus size={18} color={palette.accent} />
          <Text style={[styles.quickLabel, { color: palette.textPrimary }]}>Tasks</Text>
        </Pressable>
        <Pressable
          onPress={() => router.push("/store")}
          style={[
            styles.quickBtn,
            { backgroundColor: palette.surface, borderColor: palette.border },
          ]}
        >
          <ShoppingBag size={18} color={palette.gold} />
          <Text style={[styles.quickLabel, { color: palette.textPrimary }]}>Store</Text>
        </Pressable>
      </View>

      {/* Active Focus Banner */}
      {activeFocus ? (
        <SystemPanel palette={palette} accent>
          <View style={styles.rowBetween}>
            <View>
              <Text style={{ color: palette.accent, fontWeight: "800", fontSize: 11 }}>
                ACTIVE FOCUS SESSION
              </Text>
              <Text style={{ color: palette.textPrimary, fontWeight: "700", fontSize: 15 }}>
                {activeFocus.label} ({activeFocus.targetMinutes}m)
              </Text>
            </View>
            <Pressable
              onPress={() => router.push("/focus")}
              style={[styles.resumeChip, { backgroundColor: palette.accent }]}
            >
              <Play size={14} color="#05080F" />
              <Text style={{ color: "#05080F", fontWeight: "800", fontSize: 12 }}>OPEN</Text>
            </Pressable>
          </View>
        </SystemPanel>
      ) : null}

      {/* Today's Quests */}
      <View style={styles.sectionHeader}>
        <Text style={[styles.sectionTitle, { color: palette.textPrimary }]}>
          Today's Quests ({completedCount}/{quests.length})
        </Text>
        {restDayToday ? (
          <StatusChip label="Rest Day" color={palette.success} bg={palette.successMuted} />
        ) : null}
      </View>

      {quests.length === 0 ? (
        <EmptyState
          title="No Quests Today"
          message="Create a custom quest in the Quests tab to begin earning XP."
          palette={palette}
        />
      ) : (
        quests.slice(0, 4).map((q) => {
          const isDone = q.status === "completed";
          const isSkipped = q.status === "skipped";
          const preview = calculateQuestReward(
            q.difficulty,
            q.category,
            equippedItems,
            q.targetAttribute,
          );
          return (
            <SystemPanel key={q.id} palette={palette} style={styles.questCard}>
              <View style={styles.rowBetween}>
                <View style={{ flex: 1, paddingRight: 10 }}>
                  <Text
                    style={{
                      color: isDone ? palette.textMuted : palette.textPrimary,
                      fontWeight: "700",
                      fontSize: 15,
                      textDecorationLine: isDone ? "line-through" : "none",
                    }}
                  >
                    {q.title}
                  </Text>
                  <Text style={{ color: palette.textSecondary, fontSize: 12, marginTop: 2 }}>
                    {q.category.toUpperCase()} · +{preview.xp} XP · +{preview.gold}G ·{" "}
                    {q.targetAttribute.toUpperCase()}
                  </Text>
                </View>
                {isDone ? (
                  <CheckCircle2 size={22} color={palette.success} />
                ) : isSkipped ? (
                  <StatusChip label="Skipped" color={palette.textMuted} bg={palette.surfaceElevated} />
                ) : (
                  <Pressable
                    onPress={() => completeQuest.mutate(q.id)}
                    style={[styles.completeBtn, { backgroundColor: palette.accentMuted, borderColor: palette.accentBorder }]}
                  >
                    <Text style={{ color: palette.accent, fontWeight: "800", fontSize: 12 }}>
                      COMPLETE
                    </Text>
                  </Pressable>
                )}
              </View>
            </SystemPanel>
          );
        })
      )}

      {/* Next Boss Gate */}
      {nextBossEntry ? (
        <SystemPanel palette={palette} style={styles.panelGap}>
          <View style={styles.rowBetween}>
            <Text style={{ color: palette.accent, fontSize: 11, fontWeight: "800" }}>
              NEXT RANK GATE ({nextBossEntry.definition.rankGate} → {nextBossEntry.definition.nextRank})
            </Text>
            <StatusChip
              label={nextBossEligibility?.eligible ? "Ready" : "Locked"}
              color={nextBossEligibility?.eligible ? palette.success : palette.textSecondary}
              bg={nextBossEligibility?.eligible ? palette.successMuted : palette.surfaceElevated}
            />
          </View>
          <Text style={{ color: palette.textPrimary, fontWeight: "800", fontSize: 16 }}>
            {nextBossEntry.definition.name}
          </Text>
          <Text style={{ color: palette.textSecondary, fontSize: 12 }}>
            {nextBossEligibility?.eligible
              ? "All prerequisites met. Enter the Boss Arena to claim your rank-up."
              : nextBossEligibility?.missingReasons[0] ?? "View requirements in Arena."}
          </Text>
          <SystemButton
            label="OPEN BOSS ARENA"
            variant="secondary"
            onPress={() => router.push("/(tabs)/arena")}
            palette={palette}
          />
        </SystemPanel>
      ) : null}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  center: { flex: 1, justifyContent: "center", alignItems: "center" },
  container: { padding: spacing.lg, gap: spacing.md, paddingBottom: 32 },
  headerRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "flex-start" },
  kicker: { fontSize: 11, fontWeight: "800", letterSpacing: 1.4 },
  hunterName: { fontSize: 24, fontWeight: "800", marginTop: 2 },
  panelGap: { gap: spacing.sm },
  rowBetween: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  levelText: { fontSize: 20, fontWeight: "800" },
  streakRow: { flexDirection: "row", alignItems: "center", gap: 4 },
  quickGrid: { flexDirection: "row", gap: spacing.sm },
  quickBtn: {
    flex: 1,
    borderWidth: 1,
    borderRadius: radius.md,
    paddingVertical: 12,
    alignItems: "center",
    gap: 6,
  },
  quickLabel: { fontSize: 12, fontWeight: "700" },
  resumeChip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: radius.sm,
  },
  sectionHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginTop: 4,
  },
  sectionTitle: { fontSize: 16, fontWeight: "800" },
  questCard: { paddingVertical: 12, paddingHorizontal: 14 },
  completeBtn: {
    borderWidth: 1,
    borderRadius: radius.sm,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
});
