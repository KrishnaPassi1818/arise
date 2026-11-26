import type { TaskPriority } from "@arise/contracts";
import { calculateTaskReward } from "@arise/domain";
import { useRouter } from "expo-router";
import { ArrowLeft, CheckCircle2, RotateCcw, Trash2 } from "lucide-react-native";
import React, { useState } from "react";
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from "react-native";
import { EmptyState, StatusChip, SystemButton, SystemPanel } from "../src/components/SystemPrimitives";
import { useAriseMutations, useStoreAndInventory, useTasks } from "../src/hooks/useAriseData";
import { useThemePalette } from "../src/state/uiStore";
import { radius, spacing } from "../src/theme/tokens";

const PRIORITIES: TaskPriority[] = ["low", "medium", "high"];

export default function TasksScreen() {
  const router = useRouter();
  const palette = useThemePalette();
  const { data: tasks = [] } = useTasks();
  const { catalog, inventory } = useStoreAndInventory();
  const { createTask, completeTask, reopenTask, archiveTask } = useAriseMutations();

  const [title, setTitle] = useState("");
  const [priority, setPriority] = useState<TaskPriority>("medium");

  const equippedIds = new Set(
    (inventory.data ?? []).filter((i) => i.equipped).map((i) => i.itemId),
  );
  const equippedItems = (catalog.data ?? []).filter((i) => equippedIds.has(i.id));

  const handleAdd = async () => {
    if (!title.trim()) return;
    await createTask.mutateAsync({
      title: title.trim(),
      notes: "",
      priority,
      category: "personal",
      estimatedMinutes: 20,
      dueDate: null,
    });
    setTitle("");
  };

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: palette.bg }}
      contentContainerStyle={styles.container}
    >
      <View style={styles.headerRow}>
        <Pressable onPress={() => router.back()} style={styles.backBtn}>
          <ArrowLeft size={20} color={palette.textPrimary} />
        </Pressable>
        <Text style={[styles.title, { color: palette.textPrimary }]}>Actionable Tasks</Text>
      </View>

      <SystemPanel palette={palette} accent style={{ gap: spacing.sm }}>
        <TextInput
          value={title}
          onChangeText={setTitle}
          placeholder="Add task (e.g., Submit assignment)"
          placeholderTextColor={palette.textMuted}
          style={[
            styles.input,
            { color: palette.textPrimary, borderColor: palette.border, backgroundColor: palette.surfaceElevated },
          ]}
        />
        <View style={styles.rowGap}>
          {PRIORITIES.map((p) => (
            <Pressable
              key={p}
              onPress={() => setPriority(p)}
              style={[
                styles.chip,
                {
                  borderColor: priority === p ? palette.accent : palette.border,
                  backgroundColor: priority === p ? palette.accentMuted : palette.surfaceElevated,
                },
              ]}
            >
              <Text
                style={{
                  color: priority === p ? palette.accent : palette.textSecondary,
                  fontSize: 11,
                  fontWeight: "700",
                  textTransform: "uppercase",
                }}
              >
                {p}
              </Text>
            </Pressable>
          ))}
        </View>
        <SystemButton label="CREATE TASK" onPress={handleAdd} palette={palette} />
      </SystemPanel>

      {tasks.length === 0 ? (
        <EmptyState
          title="No Tasks Queued"
          message="Add prioritized tasks above. Rewards are granted once per task."
          palette={palette}
        />
      ) : (
        tasks.map((task) => {
          const isDone = task.status === "completed";
          const reward = calculateTaskReward(task.priority, equippedItems);
          return (
            <SystemPanel key={task.id} palette={palette} style={{ gap: 6 }}>
              <View style={styles.rowBetween}>
                <StatusChip
                  label={task.priority}
                  color={
                    task.priority === "high"
                      ? palette.danger
                      : task.priority === "medium"
                        ? palette.warning
                        : palette.textSecondary
                  }
                  bg={palette.surfaceElevated}
                />
                <Text style={{ color: palette.gold, fontSize: 12, fontWeight: "700" }}>
                  {task.rewardClaimedAt
                    ? "Reward Claimed"
                    : `+${reward.xp} XP · +${reward.gold}G`}
                </Text>
              </View>
              <Text
                style={{
                  color: isDone ? palette.textMuted : palette.textPrimary,
                  fontSize: 15,
                  fontWeight: "700",
                  textDecorationLine: isDone ? "line-through" : "none",
                }}
              >
                {task.title}
              </Text>
              <View style={styles.rowBetween}>
                <Pressable onPress={() => archiveTask.mutate(task.id)}>
                  <Trash2 size={16} color={palette.textMuted} />
                </Pressable>
                {isDone ? (
                  <Pressable
                    onPress={() => reopenTask.mutate(task.id)}
                    style={styles.inlineBtn}
                  >
                    <RotateCcw size={14} color={palette.textSecondary} />
                    <Text style={{ color: palette.textSecondary, fontSize: 12, fontWeight: "700" }}>
                      REOPEN
                    </Text>
                  </Pressable>
                ) : (
                  <Pressable
                    onPress={() => completeTask.mutate(task.id)}
                    style={[styles.inlineBtn, { backgroundColor: palette.accentMuted, paddingHorizontal: 10, paddingVertical: 6, borderRadius: 6 }]}
                  >
                    <CheckCircle2 size={14} color={palette.accent} />
                    <Text style={{ color: palette.accent, fontSize: 12, fontWeight: "800" }}>
                      COMPLETE
                    </Text>
                  </Pressable>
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
  headerRow: { flexDirection: "row", alignItems: "center", gap: 12 },
  backBtn: { padding: 6 },
  title: { fontSize: 20, fontWeight: "800" },
  input: {
    borderWidth: 1,
    borderRadius: radius.sm,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 14,
  },
  rowGap: { flexDirection: "row", gap: 8 },
  rowBetween: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  chip: {
    flex: 1,
    borderWidth: 1,
    borderRadius: radius.sm,
    paddingVertical: 8,
    alignItems: "center",
  },
  inlineBtn: { flexDirection: "row", alignItems: "center", gap: 6 },
});
