// components/PillButton.js — the brand button from the canvas design:
// orange gradient, soft shadow, and a half-transparent cartoon dog that peeks out when pressed.
// kind: "primary" (orange), "danger" (red), "light" (white), "outlineDark" (glass on black)
//
// WHERE IT APPEARS: almost every big button in the app ("Save & Sync", "Mark as found", "Scan"...).
// One shared component means every button looks and feels the same, and a change here changes them all.
//
// KEY IDEAS FOR A BEGINNER
// - Props: title = the button text, onPress = what happens on tap, kind = which colour style (see LOOK).
// - It is built from smaller pieces: PressScale (shrinks + vibrates on touch, Motion.js),
//   LinearGradient (the colour fade) and GhostDog (the dog drawing, Brand.js).
// - Animated.Value `peek` (0 = resting, 1 = pressed) drives the little dog's position, tilt and opacity.
import { useRef } from "react";
import { Animated, StyleSheet, Text, View } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { PressScale } from "./Motion";
import { GhostDog } from "./Brand";

// The four colour styles. For each: colors = the 3 gradient colours, text = text colour,
// shadow = shadow colour, ghost = the peeking dog's colour, ghostOpacity = how visible the dog is at rest.
// Keeping them in one object means the component just looks up LOOK[kind] instead of many if/else.
const LOOK = {
  primary: { colors: ["#FFE0B8", "#FFB56B", "#F2893B"], text: "#3A1F0B", shadow: "#E8782F", ghost: "#FFFFFF", ghostOpacity: 0.55 },
  danger: { colors: ["#FF6B5E", "#E5263A", "#B80018"], text: "#FFFFFF", shadow: "#D70015", ghost: "#FFFFFF", ghostOpacity: 0.3 },
  light: { colors: ["#FFFFFF", "#FFF4E6", "#FFE0B8"], text: "#3A1F0B", shadow: "#000000", ghost: "#F2893B", ghostOpacity: 0.25 },
  outlineDark: { colors: ["rgba(255,255,255,0.16)", "rgba(255,255,255,0.08)", "rgba(255,255,255,0.12)"], text: "#FFFFFF", shadow: "#000000", ghost: "#FFFFFF", ghostOpacity: 0.2 },
};

export default function PillButton({ title, onPress, kind }) {
  // The chosen style, or the orange "primary" one if kind is missing or unknown.
  const look = LOOK[kind] || LOOK.primary;
  // useRef keeps the same animated number across redraws (a new one each time would reset the animation).
  const peek = useRef(new Animated.Value(0)).current; // 0 = resting, 1 = pressed

  // Spring `peek` to 0 or 1. Low friction (4) = a playful bounce.
  function move(value) {
    Animated.spring(peek, { toValue: value, friction: 4, tension: 120, useNativeDriver: false }).start();
  }
  // From the one 0..1 number we get four values for the dog (resting → pressed):
  //   ghostY: 14 px down (half hidden below the edge) → 2 px (pops up)
  //   ghostX: 0 → 8 px to the left
  //   ghostTurn: tilted -10° → +6°
  //   ghostOpacity: its resting visibility → 0.3 more (Math.min keeps it at most 1 = fully visible)
  const ghostY = peek.interpolate({ inputRange: [0, 1], outputRange: [14, 2] });
  const ghostX = peek.interpolate({ inputRange: [0, 1], outputRange: [0, -8] });
  const ghostTurn = peek.interpolate({ inputRange: [0, 1], outputRange: ["-10deg", "6deg"] });
  const ghostOpacity = peek.interpolate({ inputRange: [0, 1], outputRange: [look.ghostOpacity, Math.min(1, look.ghostOpacity + 0.3)] });

  // PressScale handles the tap: finger down → move(1) (dog peeks), finger up → move(0) (dog hides).
  // Inside: the gradient pill, the dog (drawn first, so it sits behind the text) and the title.
  // `kind === "outlineDark" ? styles.glassBorder : null` adds a thin border only for the glass style.
  return (
    <PressScale
      onPress={onPress}
      accessibilityLabel={title}
      haptic={kind === "danger" ? "heavy" : "medium"} // main buttons: a firmer tap
      onPressIn={() => move(1)}
      onPressOut={() => move(0)}
      style={[styles.shadow, { shadowColor: look.shadow }]}
    >
      <LinearGradient
        colors={look.colors}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={[styles.button, kind === "outlineDark" ? styles.glassBorder : null]}
      >
        {/* The peeking dog, behind the text */}
        <Animated.View
          pointerEvents="none"
          style={[styles.ghost, { opacity: ghostOpacity, transform: [{ translateY: ghostY }, { translateX: ghostX }, { rotate: ghostTurn }] }]}
        >
          <GhostDog width={58} color={look.ghost} />
        </Animated.View>
        <View style={styles.inner}>
          <Text style={[styles.text, { color: look.text }]}>{title}</Text>
        </View>
      </LinearGradient>
    </PressScale>
  );
}

// The looks (StyleSheet.create works like CSS). borderRadius 999 = "as round as possible" → a pill shape.
const styles = StyleSheet.create({
  // Outer box with the coloured shadow (its colour is added per kind in the JSX above).
  shadow: {
    borderRadius: 999,
    shadowOpacity: 0.35,
    shadowRadius: 14,
    shadowOffset: { width: 0, height: 8 },
    elevation: 6,
  },
  // overflow "hidden" cuts the dog off at the pill's edge, so it looks like it peeks out from inside.
  button: { height: 52, borderRadius: 999, overflow: "hidden", justifyContent: "center" },
  glassBorder: { borderWidth: 1, borderColor: "rgba(255,255,255,0.25)" },
  ghost: { position: "absolute", right: 14, bottom: -8 },
  inner: { alignItems: "center", justifyContent: "center", paddingHorizontal: 20 },
  text: { fontSize: 17, fontWeight: "bold" },
});
