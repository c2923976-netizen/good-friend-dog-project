// components/OwnerAvatar.js — the owner's round avatar with initials, like iOS Contacts / Apple Account.
// "Huanxu An" → "HA" on a grey gradient circle (split + map + join, W3S2).
import { StyleSheet, Text } from "react-native";
import { LinearGradient } from "expo-linear-gradient";

export default function OwnerAvatar({ name, size }) {
  const s = size || 60;
  const initials = (name || "?")
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((word) => word[0].toUpperCase())
    .join("");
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
