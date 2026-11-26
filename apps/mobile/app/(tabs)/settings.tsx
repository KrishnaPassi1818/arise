import { useQueryClient } from "@tanstack/react-query";
import { useRouter } from "expo-router";
import React, { useState } from "react";
import { Alert, ScrollView, Share, StyleSheet, Switch, Text, View } from "react-native";
import { SystemButton, SystemPanel } from "../../src/components/SystemPrimitives";
import { ariseRepository } from "../../src/db/sqliteRepository";
import {
  useAriseMutations,
  useNotificationPrefs,
  useProfile,
  useSyncOutbox,
} from "../../src/hooks/useAriseData";
import { requestNotificationPermission } from "../../src/lib/notifications";
import { useThemePalette, useUiStore } from "../../src/state/uiStore";
import { runSyncOutbox } from "../../src/sync/syncEngine";
import { spacing } from "../../src/theme/tokens";

export default function SettingsScreen() {
  const router = useRouter();
  const qc = useQueryClient();
  const palette = useThemePalette();
  const { data: profile } = useProfile();
  const { data: prefs } = useNotificationPrefs();
  const { data: outbox = [] } = useSyncOutbox();
  const { updateProfile, updatePrefs } = useAriseMutations();
  const isOfflineSimulated = useUiStore((s) => s.isOfflineSimulated);
  const setOfflineSimulated = useUiStore((s) => s.setOfflineSimulated);
  const showBanner = useUiStore((s) => s.showSystemBanner);
  const [syncing, setSyncing] = useState(false);

  if (!profile || !prefs) return null;

  const pendingOps = outbox.filter((o) => o.status !== "synced").length;

  const handleExport = async () => {
    const json = await ariseRepository.exportAllData();
    await Share.share({
      title: "ARISE Hunter Data Export",
      message: json,
    });
  };

  const handleSyncNow = async () => {
    setSyncing(true);
    try {
      const res = await runSyncOutbox(isOfflineSimulated);
      await qc.invalidateQueries();
      if (res.skippedReason) {
        showBanner(`Sync skipped: ${res.skippedReason}`);
      } else {
        showBanner(`Synced ${res.synced} operations (${res.failed} failed).`);
      }
    } finally {
      setSyncing(false);
    }
  };

  const handleDeleteAll = () => {
    Alert.alert(
      "Delete All Local Data",
      "This permanently removes your local Hunter profile, quests, tasks, and history.",
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Delete",
          style: "destructive",
          onPress: async () => {
            await ariseRepository.deleteAllLocalData();
            await qc.invalidateQueries();
            router.replace("/onboarding");
          },
        },
      ],
    );
  };

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: palette.bg }}
      contentContainerStyle={styles.container}
    >
      <Text style={[styles.kicker, { color: palette.accent }]}>SYSTEM CONFIGURATION</Text>
      <Text style={[styles.title, { color: palette.textPrimary }]}>Settings & Data</Text>

      <SystemPanel palette={palette} style={{ gap: spacing.md }}>
        <Text style={[styles.sectionTitle, { color: palette.textPrimary }]}>
          Appearance & Accessibility
        </Text>
        <View style={styles.switchRow}>
          <Text style={{ color: palette.textPrimary, fontWeight: "600" }}>Dark Theme</Text>
          <Switch
            value={prefs.themeMode === "dark"}
            onValueChange={(v) => updatePrefs.mutate({ themeMode: v ? "dark" : "light" })}
          />
        </View>
        <View style={styles.switchRow}>
          <Text style={{ color: palette.textPrimary, fontWeight: "600" }}>Haptic Feedback</Text>
          <Switch
            value={prefs.hapticsEnabled}
            onValueChange={(v) => updatePrefs.mutate({ hapticsEnabled: v })}
          />
        </View>
        <View style={styles.switchRow}>
          <Text style={{ color: palette.textPrimary, fontWeight: "600" }}>Reduced Motion</Text>
          <Switch
            value={prefs.reducedMotion}
            onValueChange={(v) => updatePrefs.mutate({ reducedMotion: v })}
          />
        </View>
      </SystemPanel>

      <SystemPanel palette={palette} style={{ gap: spacing.md }}>
        <Text style={[styles.sectionTitle, { color: palette.textPrimary }]}>
          Progression & Notifications
        </Text>
        <View style={styles.switchRow}>
          <Text style={{ color: palette.textPrimary, fontWeight: "600" }}>
            Streak Reset Penalties
          </Text>
          <Switch
            value={profile.penaltiesEnabled}
            onValueChange={(v) => updateProfile.mutate({ penaltiesEnabled: v })}
          />
        </View>
        <View style={styles.switchRow}>
          <Text style={{ color: palette.textPrimary, fontWeight: "600" }}>
            Focus Completion Alerts
          </Text>
          <Switch
            value={prefs.focusCompletionEnabled}
            onValueChange={async (v) => {
              if (v) await requestNotificationPermission();
              updatePrefs.mutate({ focusCompletionEnabled: v });
            }}
          />
        </View>
      </SystemPanel>

      <SystemPanel palette={palette} style={{ gap: spacing.sm }}>
        <Text style={[styles.sectionTitle, { color: palette.textPrimary }]}>
          Offline & Sync Outbox
        </Text>
        <Text style={{ color: palette.textSecondary, fontSize: 13 }}>
          Pending outbox operations: {pendingOps} (Total queued: {outbox.length})
        </Text>
        <View style={styles.switchRow}>
          <Text style={{ color: palette.textPrimary, fontWeight: "600" }}>
            Simulate Airplane Mode
          </Text>
          <Switch value={isOfflineSimulated} onValueChange={setOfflineSimulated} />
        </View>
        <SystemButton
          label={syncing ? "SYNCING..." : "RETRY SYNC NOW"}
          variant="secondary"
          onPress={handleSyncNow}
          disabled={syncing}
          palette={palette}
        />
      </SystemPanel>

      <SystemPanel palette={palette} style={{ gap: spacing.sm }}>
        <Text style={[styles.sectionTitle, { color: palette.textPrimary }]}>
          Data Ownership
        </Text>
        <SystemButton
          label="EXPORT PERSONAL DATA (JSON)"
          variant="secondary"
          onPress={handleExport}
          palette={palette}
        />
        <SystemButton
          label="DELETE ALL LOCAL DATA"
          variant="danger"
          onPress={handleDeleteAll}
          palette={palette}
        />
      </SystemPanel>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { padding: spacing.lg, gap: spacing.md, paddingBottom: 32 },
  kicker: { fontSize: 11, fontWeight: "800", letterSpacing: 1.4 },
  title: { fontSize: 22, fontWeight: "800" },
  sectionTitle: { fontSize: 16, fontWeight: "800" },
  switchRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
});
