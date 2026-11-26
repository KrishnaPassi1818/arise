import { useRouter } from "expo-router";
import { ArrowLeft } from "lucide-react-native";
import React from "react";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { StatusChip, SystemButton, SystemPanel } from "../src/components/SystemPrimitives";
import {
  useAriseMutations,
  useHunterStats,
  useStoreAndInventory,
} from "../src/hooks/useAriseData";
import { useThemePalette } from "../src/state/uiStore";
import { RARITY_COLORS, spacing } from "../src/theme/tokens";

export default function StoreScreen() {
  const router = useRouter();
  const palette = useThemePalette();
  const { data: stats } = useHunterStats();
  const { catalog, inventory } = useStoreAndInventory();
  const { purchaseItem, toggleEquipItem } = useAriseMutations();

  const invByItemId = new Map((inventory.data ?? []).map((i) => [i.itemId, i]));
  const gold = stats?.gold ?? 0;

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: palette.bg }}
      contentContainerStyle={styles.container}
    >
      <View style={styles.rowBetween}>
        <View style={styles.headerLeft}>
          <Pressable onPress={() => router.back()} style={styles.backBtn}>
            <ArrowLeft size={20} color={palette.textPrimary} />
          </Pressable>
          <Text style={[styles.title, { color: palette.textPrimary }]}>System Store</Text>
        </View>
        <Text style={{ color: palette.gold, fontWeight: "800", fontSize: 16 }}>
          {gold} GOLD
        </Text>
      </View>

      <Text style={{ color: palette.textSecondary, fontSize: 12 }}>
        Equipment bonuses are capped globally at +25% XP and +25% Gold.
      </Text>

      {(catalog.data ?? []).map((item) => {
        const owned = invByItemId.get(item.id);
        const canAfford = gold >= item.priceGold;
        const rarityColor = RARITY_COLORS[item.rarity];
        const attrText = Object.entries(item.attributeBonus)
          .map(([k, v]) => `+${v} ${k.toUpperCase()}`)
          .join(" · ");

        return (
          <SystemPanel key={item.id} palette={palette} style={{ gap: 8 }}>
            <View style={styles.rowBetween}>
              <StatusChip
                label={`${item.rarity} · ${item.slot}`}
                color={rarityColor}
                bg={`${rarityColor}22`}
              />
              <Text style={{ color: palette.gold, fontWeight: "800" }}>
                {owned ? (owned.equipped ? "EQUIPPED" : "OWNED") : `${item.priceGold} GOLD`}
              </Text>
            </View>
            <Text style={{ color: palette.textPrimary, fontSize: 17, fontWeight: "800" }}>
              {item.name}
            </Text>
            <Text style={{ color: palette.textSecondary, fontSize: 13 }}>
              {item.description}
            </Text>
            <Text style={{ color: palette.accent, fontSize: 12, fontWeight: "700" }}>
              +{Math.round(item.xpBonusPct * 100)}% XP · +{Math.round(item.goldBonusPct * 100)}% Gold
              {attrText ? ` · ${attrText}` : ""}
            </Text>

            {owned ? (
              <SystemButton
                label={owned.equipped ? "UNEQUIP" : "EQUIP"}
                variant={owned.equipped ? "secondary" : "primary"}
                onPress={() => toggleEquipItem.mutate(item.id)}
                palette={palette}
              />
            ) : (
              <SystemButton
                label={canAfford ? `PURCHASE (${item.priceGold}G)` : "INSUFFICIENT GOLD"}
                disabled={!canAfford || purchaseItem.isPending}
                onPress={() => purchaseItem.mutate(item.id)}
                palette={palette}
              />
            )}
          </SystemPanel>
        );
      })}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { padding: spacing.lg, gap: spacing.md, paddingBottom: 32 },
  rowBetween: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  headerLeft: { flexDirection: "row", alignItems: "center", gap: 10 },
  backBtn: { padding: 6 },
  title: { fontSize: 20, fontWeight: "800" },
});
