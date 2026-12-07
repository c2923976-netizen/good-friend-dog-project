// components/RoundButton.js — a round brand button (orange gradient + shadow), squeezes when tapped.
// The child is the icon (an Ionicons icon or a short text).
import { StyleSheet } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { PressScale } from "./Motion";

export default function RoundButton({ size, onPress, accessibilityLabel, children }) {
  const s = size || 44;
  return (
    <PressScale onPress={onPress} accessibilityLabel={accessibilityLabel} scaleTo={0.88} style={[styles.shadow, { borderRadius: s / 2 }]}>
      <LinearGradient
        colors={["#FFE0B8", "#FFB56B", "#F2893B"]}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={{ width: s, height: s, borderRadius: s / 2, alignItems: "center", justifyContent: "center" }}
      >
        {children}
      </LinearGradient>
    </PressScale>
  );
}

const styles = StyleSheet.create({
  shadow: {
    shadowColor: "#E8782F",
    shadowOpacity: 0.4,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 6 },
    elevation: 5,
  },
});
