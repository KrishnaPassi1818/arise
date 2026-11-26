import { evaluateBossEligibility } from "@arise/domain";
import { CheckSquare, Lock, ShieldAlert, Square, Trophy } from "lucide-react-native";
import React from "react";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import {
  RankBadge,
  StatusChip,
  SystemButton,
  SystemPanel,
} from "../../src/components/SystemPrimitives";
import {
  useAriseMutations,
  useBosses,
  useHunterStats,
  useStoreAndInventory,
} from "../../src/hooks/useAriseData";
import { useThemePalette } from "../../src/state/uiStore";
import { spacing } from "../../src/theme/tokens";

export default function BossArenaScreen() {
  const palette = useThemePalette();
  const { data: stats } = useHunterStats();
  const { data: bosses = [] } = useBosses();
  const { catalog, inventory } = useStoreAndInventory();
  const { toggleBossChallenge, defeatBoss } = useAriseMutations();

  if (!stats) return null;

  const equippedIds = new Set(
    (inventory.data ?? []).filter((i) => i.equipped).map((i) => i.itemId),
  );
  const equippedItems = (catalog.data ?? []).filter((i) => equippedIds.has(i.id));

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: palette.bg }}
      contentContainerStyle={styles.container}
    >
      <View style={styles.headerRow}>
        <View>
          <Text style={[styles.kicker, { color: palette.accent }]}>RANK PROGRESSION</Text>
          <Text style={[styles.title, { color: palette.textPrimary }]}>Boss Arena</Text>
        </View>
        <RankBadge rank={stats.rank} size="md" />
      </View>

      <Text style={{ color: palette.textSecondary, fontSize: 13 }}>
        Rank advancement requires meeting level, attribute, and real-world challenge gates.
      </Text>

      {bosses.map(({ definition, state }) => {
        const isDefeated = state.status === "defeated";
        const eligibility = evaluateBossEligibility(
          definition,
          stats,
          equippedItems,
          state.checklistProgress,
        );

        return (
          <SystemPanel
            key={definition.id}
            palette={palette}
            accent={eligibility.eligible && !isDefeated}
            style={{ gap: spacing.sm }}
          >
            <View style={styles.rowBetween}>
              <Text style={{ color: palette.accent, fontSize: 11, fontWeight: "800" }}>
                GATE {definition.rankGate} → {definition.nextRank} · MIN LV.{definition.minLevel}
              </Text>
              {isDefeated ? (
                <StatusChip label="Defeated" color={palette.success} bg={palette.successMuted} />
              ) : eligibility.eligible ? (
                <StatusChip label="Ready" color={palette.accent} bg={palette.accentMuted} />
              ) : (
                <StatusChip label="Locked" color={palette.textMuted} bg={palette.surfaceElevated} />
              )}
            </View>

            <View style={styles.rowGap}>
              {isDefeated ? (
                <Trophy size={20} color={palette.gold} />
              ) : eligibility.eligible ? (
                <ShieldAlert size={20} color={palette.accent} />
              ) : (
                <Lock size={20} color={palette.textMuted} />
              )}
              <View style={{ flex: 1 }}>
                <Text style={{ color: palette.textPrimary, fontSize: 17, fontWeight: "800" }}>
                  {definition.name}
                </Text>
                <Text style={{ color: palette.textSecondary, fontSize: 12 }}>
                  {definition.title}
                </Text>
              </View>
            </View>

            <Text style={{ color: palette.textSecondary, fontSize: 13 }}>
              {definition.description}
            </Text>

            <Text style={{ color: palette.gold, fontSize: 12, fontWeight: "700" }}>
              Reward: +{definition.xpReward} XP · +{definition.goldReward} Gold · Rank {definition.nextRank}
            </Text>

            <View style={{ gap: 6, marginTop: 4 }}>
              {definition.challenges.map((ch) => {
                const checked = state.checklistProgress[ch.id] === true;
                return (
                  <Pressable
                    key={ch.id}
                    disabled={isDefeated}
                    onPress={() =>
                      toggleBossChallenge.mutate({
                        bossId: definition.id,
                        challengeId: ch.id,
                        completed: !checked,
                      })
                    }
                    style={styles.checkRow}
                  >
                    {checked || isDefeated ? (
                      <CheckSquare size={18} color={palette.success} />
                    ) : (
                      <Square size={18} color={palette.textMuted} />
                    )}
                    <Text
                      style={{
                        color: checked || isDefeated ? palette.textPrimary : palette.textSecondary,
                        fontSize: 13,
                        flex: 1,
                      }}
                    >
                      {ch.label}
                    </Text>
                  </Pressable>
                );
              })}
            </View>

            {!isDefeated && !eligibility.eligible ? (
              <View
                style={{
                  backgroundColor: palette.surfaceElevated,
                  padding: 10,
                  borderRadius: 6,
                  gap: 2,
                }}
              >
                <Text style={{ color: palette.warning, fontSize: 11, fontWeight: "800" }}>
                  MISSING PREREQUISITES
                </Text>
                {eligibility.missingReasons.map((reason) => (
                  <Text key={reason} style={{ color: palette.textSecondary, fontSize: 12 }}>
                    • {reason}
                  </Text>
                ))}
              </View>
            ) : null}

            {!isDefeated ? (
              <SystemButton
                label={eligibility.eligible ? "CHALLENGE & DEFEAT BOSS" : "REQUIREMENTS LOCKED"}
                disabled={!eligibility.eligible || defeatBoss.isPending}
                onPress={() => defeatBoss.mutate(definition.id)}
                palette={palette}
              />
            ) : null}
          </SystemPanel>
        );
      })}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { padding: spacing.lg, gap: spacing.md, paddingBottom: 32 },
  headerRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  kicker: { fontSize: 11, fontWeight: "800", letterSpacing: 1.4 },
  title: { fontSize: 22, fontWeight: "800" },
  rowBetween: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  rowGap: { flexDirection: "row", alignItems: "center", gap: 10 },
  checkRow: { flexDirection: "row", alignItems: "center", gap: 10, paddingVertical: 4 },
});
