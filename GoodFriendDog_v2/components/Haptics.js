// components/Haptics.js — short vibrations (the iPhone's Taptic Engine) for button presses and big moments.
// Uses expo-haptics. It works in the iPhone / Android app (Expo Go or an installed build);
// on the website browsers block it, so there it simply does nothing.
//
// WHERE IT IS USED: not a screen element. Other files call buzz("light") etc., for example every
// PressScale button, PillButton, a tag scan, a finished puzzle, and each mode in TagModePicker.
//
// KEY IDEAS FOR A BEGINNER
// - This file has no component, only a helper function. `export function` lets other files import it:
//   import { buzz } from "./Haptics";
// - Keeping all vibrations here means the rest of the app does not need to know about expo-haptics.
// Platform tells us where the app is running: "ios", "android" or "web".
import { Platform } from "react-native";
// `* as Haptics` = import everything the package offers, grouped under the name Haptics.
import * as Haptics from "expo-haptics";

// true on a real phone, false in the browser. Worked out once when the app starts.
const onPhone = Platform.OS === "ios" || Platform.OS === "android";

// Make one short vibration. Input: kind (a word, see below). Output: nothing (just the vibration).
// kind: "light" (any button), "medium" (main buttons), "heavy",
//       "success" (friend found, saved), "warning" (Lost mode), "error" (save failed), "select" (picker)
export function buzz(kind) {
  // On the web: stop here, do nothing.
  if (!onPhone) return;
  // try / catch: if something goes wrong inside "try", the app does not crash; we land in "catch" instead.
  // Each kind maps to one of expo-haptics' three styles: notification (success/warning/error),
  // selection (a tiny tick) or impact (a tap of a chosen strength). Anything else = a light tap.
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
