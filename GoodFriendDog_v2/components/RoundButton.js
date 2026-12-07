// components/RoundButton.js — a round icon button, iOS style (like the round buttons in Contacts or Camera).
// The child is the icon (an Ionicons icon or a short text).
//
// WHERE IT APPEARS: small icon buttons, e.g. the friend page's Message / Plan a walk buttons.
// iOS STYLE: a flat circle in the app's light tint colour (no gradient, no glow); it dims while pressed.
//
// KEY IDEAS FOR A BEGINNER
// - Props: size = diameter in pixels (44 default, Apple's minimum comfortable tap size),
//   onPress = what happens on tap, accessibilityLabel = what a screen reader says (important,
//   because an icon has no words), children = the icon placed between <RoundButton> and </RoundButton>.
// - A circle = a square (width = height = size) with borderRadius half of the size.
import { Pressable } from "react-native";
import { theme } from "../theme";
import { buzz } from "./Haptics";

export default function RoundButton({ size, onPress, accessibilityLabel, children }) {
  // s = the size to use (the given one, or 44).
  const s = size || 44;
  return (
    <Pressable
      onPress={() => {
        buzz("light");
        onPress();
      }}
      accessibilityLabel={accessibilityLabel}
      accessibilityRole="button"
      style={({ pressed }) => ({
        width: s,
        height: s,
        borderRadius: s / 2,
        backgroundColor: theme.tintLight,
        alignItems: "center",
        justifyContent: "center",
        opacity: pressed ? 0.6 : 1,
      })}
    >
      {children}
    </Pressable>
  );
}
