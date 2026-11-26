import type { QuestCategory, QuestDifficulty } from "@arise/contracts";
import { calculateQuestReward } from "@arise/domain";
import { useRouter } from "expo-router";
import { CheckCircle2, Plus, SkipForward } from "lucide-react-native";
import React, { useState } from "react";
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from "react-native";
import {
  EmptyState,
  StatusChip,
  SystemButton,
  SystemPanel,
} from "../../src/components/SystemPrimitives";
import {
  useAriseMutations,
  useDailyQuests,
  useStoreAndInventory,
  useTodayDateIso,
} from "../../src/hooks/useAriseData";
import { useThemePalette } from "../../src/state/uiStore";
import { radius, spacing } from "../../src/theme/tokens";

const CATEGORIES: QuestCategory[] = ["study", "fitness", "health", "career", "personal", "custom"];
const DIFFICULTIES: QuestDifficulty[] = ["small", "medium", "large", "major"];

export default function QuestsScreen() {
  const router = useRouter();
  const palette = useThemePalette();
  const todayIso = useTodayDateIso();
  const { data: quests = [] } = useDailyQuests();
  const { catalog, inventory } = useStoreAndInventory();
  const { createQuest, completeQuest, skipQuest } = useAriseMutations();

  const [showCreate, setShowCreate] = useState(false);
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [category, setCategory] = useState<QuestCategory>("study");
  const [difficulty, setDifficulty] = useState<QuestDifficulty>("medium");

  const equippedIds = new Set(
    (inventory.data ?? []).filter((i) => i.equipped).map((i) => i.itemId),
  );
  const equippedItems = (catalog.data ?? []).filter((i) => equippedIds.has(i.id));

  const handleCreate = async () => {
    if (title.trim().length < 2) return;
    await createQuest.mutateAsync({
      input: {
        title: title.trim(),
        description: description.trim(),
        category,
        difficulty,
        recurrence: "once",
        estimatedMinutes: 25,
      },
      dateIso: todayIso,
    });
    setTitle("");
    setDescription("");
    setShowCreate(false);
  };

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: palette.bg }}
      contentContainerStyle={styles.container}
    >
      <View style={styles.headerRow}>
        <View>
          <Text style={[styles.kicker, { color: palette.accent }]}>QUEST ENGINE</Text>
          <Text style={[styles.title, { color: palette.textPrimary }]}>
            Daily & Custom Quests
          </Text>
        </View>
        <View style={styles.rowGap}>
          <Pressable
            onPress={() => router.push("/tasks")}
            style={[styles.pillBtn, { borderColor: palette.border, backgroundColor: palette.surface }]}
          >
            <Text style={{ color: palette.textPrimary, fontWeight: "700", fontSize: 12 }}>
              TASKS
            </Text>
          </Pressable>
          <Pressable
            onPress={() => setShowCreate((v) => !v)}
            style={[styles.pillBtn, { borderColor: palette.accent, backgroundColor: palette.accentMuted }]}
          >
            <Plus size={14} color={palette.accent} />
            <Text style={{ color: palette.accent, fontWeight: "800", fontSize: 12 }}>
              NEW
            </Text>
          </Pressable>
        </View>
      </View>

      {showCreate ? (
        <SystemPanel palette={palette} accent style={{ gap: spacing.sm }}>
          <Text style={{ color: palette.textPrimary, fontWeight: "800", fontSize: 15 }}>
            Create Custom Quest
          </Text>
          <TextInput
            value={title}
            onChangeText={setTitle}
            placeholder="Quest title (e.g., Complete 2 mock exams)"
            placeholderTextColor={palette.textMuted}
            style={[
              styles.input,
              { color: palette.textPrimary, borderColor: palette.border, backgroundColor: palette.surfaceElevated },
            ]}
          />
          <TextInput
            value={description}
            onChangeText={setDescription}
            placeholder="Completion condition (optional)"
            placeholderTextColor={palette.textMuted}
            style={[
              styles.input,
              { color: palette.textPrimary, borderColor: palette.border, backgroundColor: palette.surfaceElevated },
            ]}
          />
          <Text style={{ color: palette.textSecondary, fontSize: 11, fontWeight: "700" }}>
            CATEGORY
          </Text>
          <View style={styles.chipWrap}>
            {CATEGORIES.map((c) => (
              <Pressable
                key={c}
                onPress={() => setCategory(c)}
                style={[
                  styles.chip,
                  {
                    borderColor: category === c ? palette.accent : palette.border,
                    backgroundColor: category === c ? palette.accentMuted : palette.surfaceElevated,
                  },
                ]}
              >
                <Text
                  style={{
                    color: category === c ? palette.accent : palette.textSecondary,
                    fontSize: 11,
                    fontWeight: "700",
                    textTransform: "uppercase",
                  }}
                >
                  {c}
                </Text>
              </Pressable>
            ))}
          </View>
          <Text style={{ color: palette.textSecondary, fontSize: 11, fontWeight: "700" }}>
            DIFFICULTY
          </Text>
          <View style={styles.chipWrap}>
            {DIFFICULTIES.map((d) => (
              <Pressable
                key={d}
                onPress={() => setDifficulty(d)}
                style={[
                  styles.chip,
                  {
                    borderColor: difficulty === d ? palette.accent : palette.border,
                    backgroundColor: difficulty === d ? palette.accentMuted : palette.surfaceElevated,
                  },
                ]}
              >
                <Text
                  style={{
                    color: difficulty === d ? palette.accent : palette.textSecondary,
                    fontSize: 11,
                    fontWeight: "700",
                    textTransform: "uppercase",
                  }}
                >
                  {d}
                </Text>
              </Pressable>
            ))}
          </View>
          <SystemButton label="ADD QUEST" onPress={handleCreate} palette={palette} />
        </SystemPanel>
      ) : null}

      {quests.length === 0 ? (
        <EmptyState
          title="No Active Quests"
          message="Tap NEW to create a custom quest for today."
          palette={palette}
        />
      ) : (
        quests.map((q) => {
          const isDone = q.status === "completed";
          const isSkipped = q.status === "skipped";
          const reward = calculateQuestReward(
            q.difficulty,
            q.category,
            equippedItems,
            q.targetAttribute,
          );
          return (
            <SystemPanel key={q.id} palette={palette} style={{ gap: 8 }}>
              <View style={styles.rowBetween}>
                <StatusChip
                  label={`${q.category} · ${q.difficulty}`}
                  color={palette.accent}
                  bg={palette.accentMuted}
                />
                <Text style={{ color: palette.gold, fontWeight: "700", fontSize: 12 }}>
                  +{reward.xp} XP · +{reward.gold}G
                </Text>
              </View>
              <Text
                style={{
                  color: isDone ? palette.textMuted : palette.textPrimary,
                  fontWeight: "800",
                  fontSize: 16,
                  textDecorationLine: isDone ? "line-through" : "none",
                }}
              >
                {q.title}
              </Text>
              {q.description ? (
                <Text style={{ color: palette.textSecondary, fontSize: 13 }}>
                  {q.description}
                </Text>
              ) : null}
              <View style={[styles.rowBetween, { marginTop: 4 }]}>
                <Text style={{ color: palette.textMuted, fontSize: 12 }}>
                  {q.estimatedMinutes}m · +{reward.attributeChanges[q.targetAttribute] ?? 1}{" "}
                  {q.targetAttribute.toUpperCase()}
                </Text>
                {isDone ? (
                  <View style={styles.rowGap}>
                    <CheckCircle2 size={16} color={palette.success} />
                    <Text style={{ color: palette.success, fontWeight: "700", fontSize: 12 }}>
                      COMPLETED
                    </Text>
                  </View>
                ) : isSkipped ? (
                  <Text style={{ color: palette.textMuted, fontWeight: "700", fontSize: 12 }}>
                    SKIPPED
                  </Text>
                ) : (
                  <View style={styles.rowGap}>
                    <Pressable
                      onPress={() => skipQuest.mutate(q.id)}
                      style={[styles.actionBtn, { borderColor: palette.border }]}
                    >
                      <SkipForward size={14} color={palette.textSecondary} />
                    </Pressable>
                    <Pressable
                      onPress={() => completeQuest.mutate(q.id)}
                      style={[
                        styles.actionBtn,
                        { backgroundColor: palette.accent, borderColor: palette.accent },
                      ]}
                    >
                      <Text style={{ color: "#05080F", fontWeight: "800", fontSize: 12 }}>
                        COMPLETE
                      </Text>
                    </Pressable>
                  </View>
                )}
              </View>
            </SystemPanel>
          );
        })
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { padding: spacing.lg, gap: spacing.md, paddingBottom: 32 },
  headerRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  kicker: { fontSize: 11, fontWeight: "800", letterSpacing: 1.4 },
  title: { fontSize: 22, fontWeight: "800" },
  rowGap: { flexDirection: "row", gap: 8, alignItems: "center" },
  rowBetween: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  pillBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    borderWidth: 1,
    borderRadius: radius.sm,
    paddingHorizontal: 10,
    paddingVertical: 8,
  },
  input: {
    borderWidth: 1,
    borderRadius: radius.sm,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 14,
  },
  chipWrap: { flexDirection: "row", flexWrap: "wrap", gap: 6 },
  chip: {
    borderWidth: 1,
    borderRadius: radius.sm,
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  actionBtn: {
    borderWidth: 1,
    borderRadius: radius.sm,
    paddingHorizontal: 12,
    paddingVertical: 7,
  },
});
