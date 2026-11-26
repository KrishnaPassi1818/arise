import type { AttributeKey } from "@arise/contracts";
import { calculateEquipmentBonuses, getEffectiveAttributes } from "@arise/domain";
import { useRouter } from "expo-router";
import { BarChart3, ShoppingBag } from "lucide-react-native";
import React from "react";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { RankBadge, SystemPanel } from "../../src/components/SystemPrimitives";
import { useHunterStats, useProfile, useStoreAndInventory } from "../../src/hooks/useAriseData";
import { useThemePalette } from "../../src/state/uiStore";
import { RARITY_COLORS, radius, spacing } from "../../src/theme/tokens";

const ATTRIBUTE_INFO: { key: AttributeKey; label: string; desc: string }[] = [
  { key: "strength", label: "STRENGTH", desc: "Physical training & conditioning" },
  { key: "vitality", label: "VITALITY", desc: "Health consistency & recovery" },
  { key: "intelligence", label: "INTELLIGENCE", desc: "Study & problem solving" },
  { key: "discipline", label: "DISCIPLINE", desc: "Planned commitments & tasks" },
  { key: "sense", label: "SENSE", desc: "Deep-work focus sessions" },
];

export default function HunterScreen() {
  const router = useRouter();
  const palette = useThemePalette();
  const { data: profile } = useProfile();
  const { data: stats } = useHunterStats();
  const { catalog, inventory } = useStoreAndInventory();

  if (!profile || !stats) return null;

  const catalogList = catalog.data ?? [];
  const invList = inventory.data ?? [];
  const equippedIds = new Set(invList.filter((i) => i.equipped).map((i) => i.itemId));
  const equippedItems = catalogList.filter((i) => equippedIds.has(i.id));
  const bonuses = calculateEquipmentBonuses(equippedItems);
  const effective = getEffectiveAttributes(stats, equippedItems);

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: palette.bg }}
      contentContainerStyle={styles.container}
    >
      <View style={styles.rowBetween}>
        <View>
          <Text style={[styles.kicker, { color: palette.accent }]}>HUNTER PROFILE</Text>
          <Text style={[styles.title, { color: palette.textPrimary }]}>
            {profile.hunterName} · Lv.{stats.level}
          </Text>
        </View>
        <RankBadge rank={stats.rank} size="md" />
      </View>

      {/* Navigation cards to Store & Analytics */}
      <View style={styles.rowGap}>
        <Pressable
          onPress={() => router.push("/store")}
          style={[styles.navCard, { backgroundColor: palette.surface, borderColor: palette.border }]}
        >
          <ShoppingBag size={20} color={palette.gold} />
          <Text style={{ color: palette.textPrimary, fontWeight: "800", fontSize: 14 }}>
            Store & Gear
          </Text>
          <Text style={{ color: palette.gold, fontSize: 12, fontWeight: "700" }}>
            {stats.gold} Gold
          </Text>
        </Pressable>

        <Pressable
          onPress={() => router.push("/analytics")}
          style={[styles.navCard, { backgroundColor: palette.surface, borderColor: palette.border }]}
        >
          <BarChart3 size={20} color={palette.accent} />
          <Text style={{ color: palette.textPrimary, fontWeight: "800", fontSize: 14 }}>
            Analytics
          </Text>
          <Text style={{ color: palette.textSecondary, fontSize: 12 }}>
            Trends & Ledger
          </Text>
        </Pressable>
      </View>

      {/* Core Attributes */}
      <SystemPanel palette={palette} accent style={{ gap: spacing.sm }}>
        <Text style={{ color: palette.textPrimary, fontWeight: "800", fontSize: 16 }}>
          Core Attributes
        </Text>
        {ATTRIBUTE_INFO.map((attr) => {
          const baseVal = stats[attr.key];
          const bonusVal = bonuses.attributeBonuses[attr.key];
          const totalVal = effective[attr.key];
          return (
            <View key={attr.key} style={styles.attrRow}>
              <View style={{ flex: 1 }}>
                <Text style={{ color: palette.textPrimary, fontWeight: "700", fontSize: 13 }}>
                  {attr.label}
                </Text>
                <Text style={{ color: palette.textMuted, fontSize: 11 }}>{attr.desc}</Text>
              </View>
              <Text style={{ color: palette.accent, fontWeight: "800", fontSize: 16 }}>
                {totalVal}
                {bonusVal > 0 ? (
                  <Text style={{ color: palette.success, fontSize: 12 }}>
                    {" "}
                    ({baseVal}+{bonusVal})
                  </Text>
                ) : null}
              </Text>
            </View>
          );
        })}
      </SystemPanel>

      {/* Active Equipment Bonuses */}
      <SystemPanel palette={palette} style={{ gap: spacing.sm }}>
        <Text style={{ color: palette.textPrimary, fontWeight: "800", fontSize: 16 }}>
          Equipped Gear ({equippedItems.length})
        </Text>
        <Text style={{ color: palette.textSecondary, fontSize: 12 }}>
          Active Caps: +{Math.round(bonuses.xpBonusPct * 100)}% XP (max 25%) · +
          {Math.round(bonuses.goldBonusPct * 100)}% Gold (max 25%)
        </Text>
        {equippedItems.length === 0 ? (
          <Text style={{ color: palette.textMuted, fontSize: 13 }}>
            No equipment equipped. Visit the Store to acquire gear.
          </Text>
        ) : (
          equippedItems.map((item) => (
            <View
              key={item.id}
              style={{
                borderTopWidth: 1,
                borderTopColor: palette.border,
                paddingTop: 8,
                flexDirection: "row",
                justifyContent: "space-between",
              }}
            >
              <Text style={{ color: RARITY_COLORS[item.rarity], fontWeight: "700" }}>
                {item.name}
              </Text>
              <Text style={{ color: palette.textSecondary, fontSize: 12 }}>
                {item.slot.toUpperCase()}
              </Text>
            </View>
          ))
        )}
      </SystemPanel>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { padding: spacing.lg, gap: spacing.md, paddingBottom: 32 },
  rowBetween: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  rowGap: { flexDirection: "row", gap: spacing.sm },
  kicker: { fontSize: 11, fontWeight: "800", letterSpacing: 1.4 },
  title: { fontSize: 22, fontWeight: "800" },
  navCard: {
    flex: 1,
    borderWidth: 1,
    borderRadius: radius.md,
    padding: spacing.md,
    gap: 4,
  },
  attrRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingVertical: 6,
  },
});
