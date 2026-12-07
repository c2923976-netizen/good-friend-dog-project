// components/Haptics.js — short vibrations (the iPhone's Taptic Engine) for button presses and big moments.
// Uses expo-haptics. It works in the iPhone / Android app (Expo Go or an installed build);
// on the website browsers block it, so there it simply does nothing.
import { Platform } from "react-native";
import * as Haptics from "expo-haptics";

const onPhone = Platform.OS === "ios" || Platform.OS === "android";

// kind: "light" (any button), "medium" (main buttons), "heavy",
//       "success" (friend found, saved), "warning" (Lost mode), "error" (save failed), "select" (picker)
export function buzz(kind) {
  if (!onPhone) return;
  try {
    if (kind === "success") Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    else if (kind === "warning") Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
    else if (kind === "error") Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
    else if (kind === "select") Haptics.selectionAsync();
    else if (kind === "heavy") Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy);
    else if (kind === "medium") Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    else Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
  } catch (e) {
    // no vibration motor: ignore
  }
}
