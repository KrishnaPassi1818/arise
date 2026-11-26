import type { HunterRole } from "@arise/contracts";
import { useRouter } from "expo-router";
import React, { useState } from "react";
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  View,
} from "react-native";
import { SystemButton, SystemPanel } from "../src/components/SystemPrimitives";
import { useAriseMutations } from "../src/hooks/useAriseData";
import { useThemePalette } from "../src/state/uiStore";
import { radius, spacing } from "../src/theme/tokens";

const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

export default function OnboardingScreen() {
  const router = useRouter();
  const palette = useThemePalette();
  const { bootstrapProfile } = useAriseMutations();

  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [hunterName, setHunterName] = useState("");
  const [role, setRole] = useState<HunterRole>("student");
  const [timezone, setTimezone] = useState(
    Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC",
  );
  const [restDays, setRestDays] = useState<number[]>([0]);
  const [penaltiesEnabled, setPenaltiesEnabled] = useState(true);
  const [dailyQuestLoad, setDailyQuestLoad] = useState(4);
  const [error, setError] = useState<string | null>(null);

  const toggleRestDay = (day: number) => {
    setRestDays((prev) =>
      prev.includes(day) ? prev.filter((d) => d !== day) : [...prev, day],
    );
  };

  const handleActivate = async () => {
    const trimmed = hunterName.trim();
    if (trimmed.length < 2) {
      setError("Hunter name must be at least 2 characters.");
      return;
    }
    setError(null);
    try {
      await bootstrapProfile.mutateAsync({
        hunterName: trimmed,
        role,
        timezone,
        weekStart: 1,
        restDays,
        penaltiesEnabled,
        dailyQuestLoad,
      });
      router.replace("/(tabs)");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to initialize Hunter.");
    }
  };

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: palette.bg }}
      contentContainerStyle={styles.container}
    >
      <Text style={[styles.kicker, { color: palette.accent }]}>
        SYSTEM INITIALIZATION · STEP {step}/3
      </Text>
      <Text style={[styles.title, { color: palette.textPrimary }]}>
        ARISE Progression System
      </Text>

      {step === 1 && (
        <SystemPanel palette={palette} accent style={styles.card}>
          <Text style={[styles.sectionTitle, { color: palette.textPrimary }]}>
            Welcome, Hunter
          </Text>
          <Text style={[styles.body, { color: palette.textSecondary }]}>
            ARISE turns daily study, training, and deep work into deterministic progression.
            {"\n\n"}• Offline-first: complete quests & focus sessions anywhere.
            {"\n"}• Fair rewards: transparent XP, Gold, and 5 core attributes.
            {"\n"}• Non-destructive: missed days never erase earned XP or Gold.
          </Text>
          <SystemButton
            label="INITIALIZE IDENTITY"
            onPress={() => setStep(2)}
            palette={palette}
          />
        </SystemPanel>
      )}

      {step === 2 && (
        <SystemPanel palette={palette} style={styles.card}>
          <Text style={[styles.sectionTitle, { color: palette.textPrimary }]}>
            Hunter Identity & Profile
          </Text>

          <Text style={[styles.label, { color: palette.textSecondary }]}>Hunter Name</Text>
          <TextInput
            value={hunterName}
            onChangeText={setHunterName}
            placeholder="Enter callsign (e.g., Jinwoo)"
            placeholderTextColor={palette.textMuted}
            style={[
              styles.input,
              {
                color: palette.textPrimary,
                backgroundColor: palette.surfaceElevated,
                borderColor: palette.border,
              },
            ]}
          />

          <Text style={[styles.label, { color: palette.textSecondary }]}>Life Profile</Text>
          <View style={styles.rowGap}>
            {(["student", "general", "custom"] as const).map((r) => {
              const selected = role === r;
              return (
                <Pressable
                  key={r}
                  onPress={() => setRole(r)}
                  style={[
                    styles.roleChip,
                    {
                      borderColor: selected ? palette.accent : palette.border,
                      backgroundColor: selected
                        ? palette.accentMuted
                        : palette.surfaceElevated,
                    },
                  ]}
                >
                  <Text
                    style={{
                      color: selected ? palette.accent : palette.textPrimary,
                      fontWeight: "700",
                      textTransform: "uppercase",
                      fontSize: 12,
                    }}
                  >
                    {r}
                  </Text>
                </Pressable>
              );
            })}
          </View>

          <View style={styles.navRow}>
            <SystemButton
              label="BACK"
              variant="secondary"
              onPress={() => setStep(1)}
              palette={palette}
            />
            <SystemButton
              label="NEXT: SCHEDULE"
              onPress={() => {
                if (hunterName.trim().length < 2) {
                  setError("Hunter name must be at least 2 characters.");
                  return;
                }
                setError(null);
                setStep(3);
              }}
              palette={palette}
            />
          </View>
        </SystemPanel>
      )}

      {step === 3 && (
        <SystemPanel palette={palette} style={styles.card}>
          <Text style={[styles.sectionTitle, { color: palette.textPrimary }]}>
            Timezone, Rest Days & Rules
          </Text>

          <Text style={[styles.label, { color: palette.textSecondary }]}>
            IANA Timezone (Daily Reset)
          </Text>
          <TextInput
            value={timezone}
            onChangeText={setTimezone}
            style={[
              styles.input,
              {
                color: palette.textPrimary,
                backgroundColor: palette.surfaceElevated,
                borderColor: palette.border,
              },
            ]}
          />

          <Text style={[styles.label, { color: palette.textSecondary }]}>
            Rest Days (Streaks preserved automatically)
          </Text>
          <View style={styles.weekRow}>
            {WEEKDAYS.map((dayName, idx) => {
              const active = restDays.includes(idx);
              return (
                <Pressable
                  key={dayName}
                  onPress={() => toggleRestDay(idx)}
                  style={[
                    styles.dayChip,
                    {
                      borderColor: active ? palette.success : palette.border,
                      backgroundColor: active
                        ? palette.successMuted
                        : palette.surfaceElevated,
                    },
                  ]}
                >
                  <Text
                    style={{
                      color: active ? palette.success : palette.textSecondary,
                      fontSize: 11,
                      fontWeight: "700",
                    }}
                  >
                    {dayName}
                  </Text>
                </Pressable>
              );
            })}
          </View>

          <View style={styles.switchRow}>
            <View style={{ flex: 1, paddingRight: 12 }}>
              <Text style={{ color: palette.textPrimary, fontWeight: "700" }}>
                Daily Quest Load: {dailyQuestLoad}
              </Text>
              <Text style={{ color: palette.textSecondary, fontSize: 12 }}>
                Number of daily quests generated each morning.
              </Text>
            </View>
            <View style={styles.rowGap}>
              <Pressable
                onPress={() => setDailyQuestLoad((v) => Math.max(2, v - 1))}
                style={[styles.stepBtn, { borderColor: palette.border }]}
              >
                <Text style={{ color: palette.textPrimary, fontWeight: "800" }}>-</Text>
              </Pressable>
              <Pressable
                onPress={() => setDailyQuestLoad((v) => Math.min(8, v + 1))}
                style={[styles.stepBtn, { borderColor: palette.border }]}
              >
                <Text style={{ color: palette.textPrimary, fontWeight: "800" }}>+</Text>
              </Pressable>
            </View>
          </View>

          <View style={styles.switchRow}>
            <View style={{ flex: 1, paddingRight: 12 }}>
              <Text style={{ color: palette.textPrimary, fontWeight: "700" }}>
                Streak Reset Penalties
              </Text>
              <Text style={{ color: palette.textSecondary, fontSize: 12 }}>
                Missed non-rest days reset streak (never deducts XP or Gold).
              </Text>
            </View>
            <Switch value={penaltiesEnabled} onValueChange={setPenaltiesEnabled} />
          </View>

          <View style={styles.navRow}>
            <SystemButton
              label="BACK"
              variant="secondary"
              onPress={() => setStep(2)}
              palette={palette}
            />
            <SystemButton
              label={bootstrapProfile.isPending ? "ACTIVATING..." : "ACCEPT & ARISE"}
              onPress={handleActivate}
              disabled={bootstrapProfile.isPending}
              palette={palette}
            />
          </View>
        </SystemPanel>
      )}

      {error ? (
        <Text style={{ color: palette.danger, marginTop: 12, fontWeight: "600" }}>
          {error}
        </Text>
      ) : null}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { padding: spacing.xl, gap: spacing.lg },
  kicker: { fontSize: 12, fontWeight: "800", letterSpacing: 1.5 },
  title: { fontSize: 26, fontWeight: "800", marginBottom: spacing.sm },
  card: { gap: spacing.md },
  sectionTitle: { fontSize: 18, fontWeight: "800" },
  body: { fontSize: 14, lineHeight: 22 },
  label: { fontSize: 12, fontWeight: "700", textTransform: "uppercase", letterSpacing: 0.5 },
  input: {
    borderWidth: 1,
    borderRadius: radius.sm,
    paddingHorizontal: 12,
    paddingVertical: 11,
    fontSize: 15,
  },
  rowGap: { flexDirection: "row", gap: 8 },
  roleChip: {
    flex: 1,
    borderWidth: 1,
    borderRadius: radius.sm,
    paddingVertical: 12,
    alignItems: "center",
  },
  weekRow: { flexDirection: "row", flexWrap: "wrap", gap: 6 },
  dayChip: {
    borderWidth: 1,
    borderRadius: radius.sm,
    paddingHorizontal: 10,
    paddingVertical: 8,
  },
  switchRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingVertical: 4,
  },
  stepBtn: {
    borderWidth: 1,
    borderRadius: radius.sm,
    width: 34,
    height: 34,
    alignItems: "center",
    justifyContent: "center",
  },
  navRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    gap: 12,
    marginTop: 8,
  },
});
