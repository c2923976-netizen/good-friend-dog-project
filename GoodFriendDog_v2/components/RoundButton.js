// components/RoundButton.js — a round brand button (orange gradient + shadow), squeezes when tapped.
// The child is the icon (an Ionicons icon or a short text).
//
// WHERE IT APPEARS: small icon buttons, e.g. the camera button on the dog photo or a send button.
//
// KEY IDEAS FOR A BEGINNER
// - Props: size = diameter in pixels (44 default, Apple's minimum comfortable tap size),
//   onPress = what happens on tap, accessibilityLabel = what a screen reader says (important,
//   because an icon has no words), children = the icon placed between <RoundButton> and </RoundButton>.
// - PressScale (Motion.js) makes it shrink to 88 % and vibrate when pressed.
import { StyleSheet } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { PressScale } from "./Motion";

export default function RoundButton({ size, onPress, accessibilityLabel, children }) {
  // s = the size to use (the given one, or 44).
  const s = size || 44;
  // A circle = a square (width = height = s) with borderRadius half of s.
  // The gradient goes from light orange (top-left) to dark orange (bottom-right); the icon is centred in it.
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

// An orange glow under the button. shadow* works on iPhone and web; elevation is Android's shadow.
const styles = StyleSheet.create({
  shadow: {
    shadowColor: "#E8782F",
    shadowOpacity: 0.4,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 6 },
    elevation: 5,
  },
});
