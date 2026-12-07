// components/PillButton.js — the app's main button, iOS style (like the big buttons in Apple's own apps).
// kind: "primary" (filled orange), "danger" (filled red), "light" (tinted: light orange with orange text),
//       "outlineDark" (grey, for black screens)
//
// WHERE IT APPEARS: almost every big button in the app ("Save & Sync", "Mark as found", "Scan"...).
// One shared component means every button looks and feels the same, and a change here changes them all.
//
// iOS STYLE (Dec 2026, team request): a solid rounded rectangle (corner radius 14, 50 pt tall), the text
// 17 pt semibold, no gradient, no coloured glow. While the finger is on it, it dims a little (iOS highlight)
// and the phone gives a small tap (haptic).
//
// KEY IDEAS FOR A BEGINNER
// - Props: title = the button text, onPress = what happens on tap, kind = which colour style (see LOOK).
// - LOOK is a small table: for each kind, the background and text colour. The component just looks up
//   LOOK[kind] instead of many if/else.
// - Pressable's style can be a function of { pressed }: we lower the opacity while it is pressed.
import { Pressable, StyleSheet, Text } from "react-native";
import { theme } from "../theme";
import { buzz } from "./Haptics";

// The four colour styles: bg = background colour, text = text colour.
const LOOK = {
  primary: { bg: theme.tint, text: "#FFFFFF" },
  danger: { bg: theme.danger, text: "#FFFFFF" },
  light: { bg: theme.tintLight, text: "#C25A16" },
  outlineDark: { bg: "#2C2C2E", text: "#FFFFFF" },
};

export default function PillButton({ title, onPress, kind }) {
  // The chosen style, or the orange "primary" one if kind is missing or unknown.
  const look = LOOK[kind] || LOOK.primary;
  // Tap → a haptic (firmer for a red "danger" button), then the parent's onPress.
  // `pressed ? 0.7 : 1` = 70 % visible while the finger is down (the iOS highlight).
  return (
    <Pressable
      onPress={() => {
        buzz(kind === "danger" ? "heavy" : "medium");
        if (onPress) onPress();
      }}
      accessibilityLabel={title}
      accessibilityRole="button"
      style={({ pressed }) => [styles.button, { backgroundColor: look.bg, opacity: pressed ? 0.7 : 1 }]}
    >
      <Text style={[styles.text, { color: look.text }]}>{title}</Text>
    </Pressable>
  );
}

// The looks (StyleSheet.create works like CSS).
const styles = StyleSheet.create({
  button: { height: 50, borderRadius: 14, alignItems: "center", justifyContent: "center", paddingHorizontal: 20 },
  text: { fontSize: 17, fontWeight: "600" },
});
