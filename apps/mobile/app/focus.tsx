import { FOCUS_RULES, calculateElapsedFocusMs } from "@arise/domain";
import { useRouter } from "expo-router";
import { ArrowLeft } from "lucide-react-native";
import React, { useEffect, useState } from "react";
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from "react-native";
import { SystemButton, SystemPanel } from "../src/components/SystemPrimitives";
import {
  useActiveFocusSession,
  useAriseMutations,
  useFocusHistory,
} from "../src/hooks/useAriseData";
import {
  cancelScheduledNotification,
  scheduleFocusCompleteNotification,
} from "../src/lib/notifications";
import { useThemePalette } from "../src/state/uiStore";
import { radius, spacing } from "../src/theme/tokens";

const PRESETS = [15, 25, 45, 60];

function formatClock(totalSeconds: number): string {
  const mins = Math.floor(totalSeconds / 60);
  const secs = totalSeconds % 60;
  return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
}

export default function FocusScreen() {
  const router = useRouter();
  const palette = useThemePalette();
  const { data: active } = useActiveFocusSession();
  const { data: history = [] } = useFocusHistory();
  const { startFocus, pauseFocus, resumeFocus, finishFocus, cancelFocus } = useAriseMutations();

  const [label, setLabel] = useState("Deep Work");
  const [targetMinutes, setTargetMinutes] = useState(25);
  const [nowMs, setNowMs] = useState(() => Date.now());
  const [notifId, setNotifId] = useState<string | null>(null);

  useEffect(() => {
    if (!active || active.status !== "running") return;
    const id = setInterval(() => setNowMs(Date.now()), 1000);
    return () => clearInterval(id);
  }, [active]);

  const elapsedMs = active
    ? calculateElapsedFocusMs(active.startedAt, active.pausedAt, active.totalPausedMs, nowMs)
    : 0;
  const elapsedSeconds = Math.floor(elapsedMs / 1000);
  const targetSeconds = (active?.targetMinutes ?? targetMinutes) * 60;
  const remainingSeconds = Math.max(0, targetSeconds - elapsedSeconds);

  const handleStart = async () => {
    await startFocus.mutateAsync({
      label: label.trim() || "Deep Work",
      targetMinutes,
      breakMinutes: 5,
      linkedTaskId: null,
      linkedQuestId: null,
    });
    const scheduled = await scheduleFocusCompleteNotification(
      targetMinutes * 60,
      label.trim() || "Deep Work",
    );
    setNotifId(scheduled);
  };

  const handleFinish = async () => {
    if (!active) return;
    await cancelScheduledNotification(notifId);
    setNotifId(null);
    await finishFocus.mutateAsync(active.id);
  };

  const handleCancel = async () => {
    if (!active) return;
    await cancelScheduledNotification(notifId);
    setNotifId(null);
    await cancelFocus.mutateAsync(active.id);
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
        <Text style={[styles.title, { color: palette.textPrimary }]}>Focus Timer</Text>
      </View>

      <SystemPanel palette={palette} accent style={styles.timerCard}>
        <Text style={{ color: palette.accent, fontSize: 11, fontWeight: "800", letterSpacing: 1.5 }}>
          {active ? active.status.toUpperCase() : "READY"}
        </Text>
        <Text style={[styles.clock, { color: palette.textPrimary }]}>
          {active ? formatClock(remainingSeconds) : formatClock(targetMinutes * 60)}
        </Text>
        <Text style={{ color: palette.textSecondary, fontSize: 12 }}>
          {active
            ? `Elapsed: ${Math.floor(elapsedSeconds / 60)}m · ${active.label}`
            : `Minimum ${FOCUS_RULES.minEligibleMinutes}m required for XP & Sense`}
        </Text>

        {!active ? (
          <View style={{ width: "100%", gap: spacing.sm, marginTop: 8 }}>
            <TextInput
              value={label}
              onChangeText={setLabel}
              placeholder="Session label"
              placeholderTextColor={palette.textMuted}
              style={[
                styles.input,
                { color: palette.textPrimary, borderColor: palette.border, backgroundColor: palette.surfaceElevated },
              ]}
            />
            <View style={styles.rowGap}>
              {PRESETS.map((m) => (
                <Pressable
                  key={m}
                  onPress={() => setTargetMinutes(m)}
                  style={[
                    styles.presetChip,
                    {
                      borderColor: targetMinutes === m ? palette.accent : palette.border,
                      backgroundColor:
                        targetMinutes === m ? palette.accentMuted : palette.surfaceElevated,
                    },
                  ]}
                >
                  <Text
                    style={{
                      color: targetMinutes === m ? palette.accent : palette.textSecondary,
                      fontWeight: "700",
                    }}
                  >
                    {m}m
                  </Text>
                </Pressable>
              ))}
            </View>
            <SystemButton label="START FOCUS SESSION" onPress={handleStart} palette={palette} />
          </View>
        ) : (
          <View style={{ width: "100%", gap: spacing.sm, marginTop: 8 }}>
            <View style={styles.rowGap}>
              {active.status === "running" ? (
                <View style={{ flex: 1 }}>
                  <SystemButton
                    label="PAUSE"
                    variant="secondary"
                    onPress={() => pauseFocus.mutate(active.id)}
                    palette={palette}
                  />
                </View>
              ) : (
                <View style={{ flex: 1 }}>
                  <SystemButton
                    label="RESUME"
                    onPress={() => resumeFocus.mutate(active.id)}
                    palette={palette}
                  />
                </View>
              )}
              <View style={{ flex: 1 }}>
                <SystemButton label="FINISH" onPress={handleFinish} palette={palette} />
              </View>
            </View>
            <SystemButton
              label="CANCEL SESSION"
              variant="danger"
              onPress={handleCancel}
              palette={palette}
            />
          </View>
        )}
      </SystemPanel>

      <Text style={{ color: palette.textPrimary, fontWeight: "800", fontSize: 16 }}>
        Recent Sessions
      </Text>
      {history.length === 0 ? (
        <Text style={{ color: palette.textMuted, fontSize: 13 }}>
          No completed focus sessions yet.
        </Text>
      ) : (
        history.map((s) => (
          <SystemPanel key={s.id} palette={palette} style={{ paddingVertical: 12 }}>
            <View style={styles.rowBetween}>
              <Text style={{ color: palette.textPrimary, fontWeight: "700" }}>{s.label}</Text>
              <Text
                style={{
                  color: s.rewardClaimed ? palette.success : palette.textMuted,
                  fontWeight: "700",
                  fontSize: 12,
                }}
              >
                {s.actualMinutes}m · {s.status.toUpperCase()}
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
  timerCard: { alignItems: "center", gap: 8, paddingVertical: 24 },
  clock: { fontSize: 52, fontWeight: "800", fontVariant: ["tabular-nums"] },
  input: {
    borderWidth: 1,
    borderRadius: radius.sm,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 14,
  },
  rowGap: { flexDirection: "row", gap: 8 },
  rowBetween: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  presetChip: {
    flex: 1,
    borderWidth: 1,
    borderRadius: radius.sm,
    paddingVertical: 10,
    alignItems: "center",
  },
});
