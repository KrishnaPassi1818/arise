import * as Notifications from "expo-notifications";
import { Platform } from "react-native";

export async function requestNotificationPermission(): Promise<boolean> {
  if (Platform.OS === "web") return false;
  try {
    const existing = await Notifications.getPermissionsAsync();
    if (existing.granted) return true;
    const requested = await Notifications.requestPermissionsAsync();
    return requested.granted;
  } catch {
    return false;
  }
}

export async function scheduleFocusCompleteNotification(
  secondsFromNow: number,
  label: string,
): Promise<string | null> {
  if (Platform.OS === "web" || secondsFromNow <= 0) return null;
  try {
    const perm = await Notifications.getPermissionsAsync();
    if (!perm.granted) return null;
    return await Notifications.scheduleNotificationAsync({
      content: {
        title: "ARISE — Focus Session Complete",
        body: `Deep work block "${label}" is ready to finish.`,
      },
      trigger: {
        type: Notifications.SchedulableTriggerInputTypes.TIME_INTERVAL,
        seconds: Math.max(1, Math.round(secondsFromNow)),
      },
    });
  } catch {
    return null;
  }
}

export async function cancelScheduledNotification(id: string | null): Promise<void> {
  if (!id || Platform.OS === "web") return;
  try {
    await Notifications.cancelScheduledNotificationAsync(id);
  } catch {
    // Ignore
  }
}
