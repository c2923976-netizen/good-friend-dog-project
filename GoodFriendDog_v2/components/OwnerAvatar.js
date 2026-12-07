// components/OwnerAvatar.js — the owner's round avatar with initials, like iOS Contacts / Apple Account.
// "Huanxu An" → "HA" on a grey gradient circle (split + map + join, W3S2).
//
// WHERE IT APPEARS: the account card at the top of Settings, and the Account screen.
//
// KEY IDEAS FOR A BEGINNER
// - Props: name = the owner's full name, size = the circle's width in pixels (60 if not given).
// - LinearGradient (from expo-linear-gradient) is a View whose background fades from one colour to another.
// - Everything scales with `size`, so the same component works small or large.
import { StyleSheet, Text } from "react-native";
import { LinearGradient } from "expo-linear-gradient";

export default function OwnerAvatar({ name, size }) {
  // s = the size to use: the given one, or 60 by default.
  const s = size || 60;
  // Build the initials step by step (each line works on the result of the line before):
  //   (name || "?")      use "?" if there is no name
  //   .trim()            remove spaces at the start and end
  //   .split(/\s+/)      cut into words wherever there are spaces → ["Ann", "Lee"]
  //   .slice(0, 2)       keep at most the first two words
  //   .map(...)          turn each word into its first letter, in capitals → ["A", "L"]
  //   .join("")          glue them together → "AL"
  const initials = (name || "?")
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((word) => word[0].toUpperCase())
    .join("");
  // A circle: width = height = s, and borderRadius = half of s makes the square fully round.
  // The letters are 40 % of the circle's size, so they always fit.
  return (
    <LinearGradient colors={["#A5A9B3", "#858A94"]} style={[styles.circle, { width: s, height: s, borderRadius: s / 2 }]}>
      <Text style={[styles.text, { fontSize: s * 0.4 }]}>{initials || "?"}</Text>
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  circle: { alignItems: "center", justifyContent: "center" },
  text: { fontWeight: "600", color: "#FFFFFF" },
});
