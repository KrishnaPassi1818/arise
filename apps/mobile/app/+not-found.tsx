import { Link, Stack } from "expo-router";
import React from "react";
import { StyleSheet, Text, View } from "react-native";
import { useThemePalette } from "../src/state/uiStore";

export default function NotFoundScreen() {
  const palette = useThemePalette();
  return (
    <>
      <Stack.Screen options={{ title: "Route Not Found" }} />
      <View style={[styles.container, { backgroundColor: palette.bg }]}>
        <Text style={[styles.title, { color: palette.textPrimary }]}>
          System Route Not Found
        </Text>
        <Link href="/(tabs)" style={[styles.link, { color: palette.accent }]}>
          Return to System Dashboard
        </Link>
      </View>
    </>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, alignItems: "center", justifyContent: "center", padding: 24 },
  title: { fontSize: 18, fontWeight: "800" },
  link: { marginTop: 16, fontSize: 14, fontWeight: "700" },
});
