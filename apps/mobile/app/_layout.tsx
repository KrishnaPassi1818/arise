import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Stack, useRouter, useSegments } from "expo-router";
import { StatusBar } from "expo-status-bar";
import React, { useEffect } from "react";
import { AppState, Pressable, StyleSheet, Text, View } from "react-native";
import { SafeAreaProvider, SafeAreaView } from "react-native-safe-area-context";
import { useNotificationPrefs, useProfile } from "../src/hooks/useAriseData";
import { useThemePalette, useUiStore } from "../src/state/uiStore";
import { runSyncOutbox } from "../src/sync/syncEngine";

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: 1,
      staleTime: 10_000,
    },
  },
});

function AppShell() {
  const router = useRouter();
  const segments = useSegments();
  const { data: profile, isLoading } = useProfile();
  const { data: prefs } = useNotificationPrefs();
  const palette = useThemePalette();
  const setThemeMode = useUiStore((s) => s.setThemeMode);
  const banner = useUiStore((s) => s.lastSystemBanner);
  const clearBanner = useUiStore((s) => s.clearSystemBanner);
  const isOfflineSimulated = useUiStore((s) => s.isOfflineSimulated);

  useEffect(() => {
    if (prefs?.themeMode) {
      setThemeMode(prefs.themeMode);
    }
  }, [prefs?.themeMode, setThemeMode]);

  useEffect(() => {
    if (isLoading) return;
    const inOnboarding = segments[0] === "onboarding";
    if (!profile && !inOnboarding) {
      router.replace("/onboarding");
    } else if (profile && inOnboarding) {
      router.replace("/(tabs)");
    }
  }, [profile, isLoading, segments, router]);

  useEffect(() => {
    const sub = AppState.addEventListener("change", (state) => {
      if (state === "active") {
        void runSyncOutbox(isOfflineSimulated);
      }
    });
    return () => sub.remove();
  }, [isOfflineSimulated]);

  useEffect(() => {
    if (!banner) return;
    const timer = setTimeout(clearBanner, 3200);
    return () => clearTimeout(timer);
  }, [banner, clearBanner]);

  return (
    <SafeAreaView style={[styles.root, { backgroundColor: palette.bg }]} edges={["top"]}>
      <StatusBar style={palette.bg === "#07090F" ? "light" : "dark"} />
      {banner ? (
        <Pressable
          onPress={clearBanner}
          style={[
            styles.banner,
            { backgroundColor: palette.surfaceElevated, borderColor: palette.accent },
          ]}
        >
          <Text style={[styles.bannerText, { color: palette.accent }]}>{banner}</Text>
        </Pressable>
      ) : null}
      <Stack
        screenOptions={{
          headerShown: false,
          contentStyle: { backgroundColor: palette.bg },
        }}
      >
        <Stack.Screen name="(tabs)" />
        <Stack.Screen name="onboarding" />
        <Stack.Screen name="tasks" options={{ presentation: "modal" }} />
        <Stack.Screen name="focus" options={{ presentation: "modal" }} />
        <Stack.Screen name="store" options={{ presentation: "modal" }} />
        <Stack.Screen name="analytics" options={{ presentation: "modal" }} />
      </Stack>
    </SafeAreaView>
  );
}

class RootErrorBoundary extends React.Component<
  { children: React.ReactNode },
  { hasError: boolean; message: string }
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, message: "" };
  }

  static getDerivedStateFromError(error: Error) {
    return { hasError: true, message: error.message };
  }

  render() {
    if (this.state.hasError) {
      return (
        <View style={[styles.root, styles.errorWrap, { backgroundColor: "#07090F" }]}>
          <Text style={{ color: "#38BDF8", fontSize: 18, fontWeight: "800", marginBottom: 8 }}>
            SYSTEM RECOVERY
          </Text>
          <Text style={{ color: "#94A3B8", textAlign: "center", marginBottom: 16 }}>
            {this.state.message || "An unexpected error occurred."}
          </Text>
          <Pressable
            onPress={() => this.setState({ hasError: false, message: "" })}
            style={{
              backgroundColor: "#38BDF8",
              paddingHorizontal: 18,
              paddingVertical: 10,
              borderRadius: 8,
            }}
          >
            <Text style={{ color: "#05080F", fontWeight: "700" }}>REINITIALIZE</Text>
          </Pressable>
        </View>
      );
    }
    return this.props.children;
  }
}

export default function RootLayout() {
  return (
    <RootErrorBoundary>
      <SafeAreaProvider>
        <QueryClientProvider client={queryClient}>
          <AppShell />
        </QueryClientProvider>
      </SafeAreaProvider>
    </RootErrorBoundary>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  errorWrap: { justifyContent: "center", alignItems: "center", padding: 24 },
  banner: {
    marginHorizontal: 16,
    marginTop: 8,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 8,
    borderWidth: 1,
  },
  bannerText: {
    fontSize: 13,
    fontWeight: "700",
    textAlign: "center",
    letterSpacing: 0.4,
  },
});
