import * as Haptics from "expo-haptics";
import { Platform } from "react-native";

export async function triggerSystemHaptic(
  type: "light" | "success" | "warning",
  enabled: boolean,
): Promise<void> {
  if (!enabled || Platform.OS === "web") return;
  try {
    if (type === "light") {
      await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    } else if (type === "success") {
      await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    } else {
      await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
    }
  } catch {
    // Ignore haptic failures on unsupported devices
  }
}
