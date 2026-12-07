// components/PillButton.js — the brand button from the canvas design:
// orange gradient, soft shadow, and a half-transparent cartoon dog that peeks out when pressed.
// kind: "primary" (orange), "danger" (red), "light" (white), "outlineDark" (glass on black)
import { useRef } from "react";
import { Animated, StyleSheet, Text, View } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { PressScale } from "./Motion";
import { GhostDog } from "./Brand";

const LOOK = {
  primary: { colors: ["#FFE0B8", "#FFB56B", "#F2893B"], text: "#3A1F0B", shadow: "#E8782F", ghost: "#FFFFFF", ghostOpacity: 0.55 },
  danger: { colors: ["#FF6B5E", "#E5263A", "#B80018"], text: "#FFFFFF", shadow: "#D70015", ghost: "#FFFFFF", ghostOpacity: 0.3 },
  light: { colors: ["#FFFFFF", "#FFF4E6", "#FFE0B8"], text: "#3A1F0B", shadow: "#000000", ghost: "#F2893B", ghostOpacity: 0.25 },
  outlineDark: { colors: ["rgba(255,255,255,0.16)", "rgba(255,255,255,0.08)", "rgba(255,255,255,0.12)"], text: "#FFFFFF", shadow: "#000000", ghost: "#FFFFFF", ghostOpacity: 0.2 },
};

export default function PillButton({ title, onPress, kind }) {
  const look = LOOK[kind] || LOOK.primary;
  const peek = useRef(new Animated.Value(0)).current; // 0 = resting, 1 = pressed

  function move(value) {
    Animated.spring(peek, { toValue: value, friction: 4, tension: 120, useNativeDriver: false }).start();
  }
  const ghostY = peek.interpolate({ inputRange: [0, 1], outputRange: [14, 2] });
  const ghostX = peek.interpolate({ inputRange: [0, 1], outputRange: [0, -8] });
  const ghostTurn = peek.interpolate({ inputRange: [0, 1], outputRange: ["-10deg", "6deg"] });
  const ghostOpacity = peek.interpolate({ inputRange: [0, 1], outputRange: [look.ghostOpacity, Math.min(1, look.ghostOpacity + 0.3)] });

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

const styles = StyleSheet.create({
  shadow: {
    borderRadius: 999,
    shadowOpacity: 0.35,
    shadowRadius: 14,
    shadowOffset: { width: 0, height: 8 },
    elevation: 6,
  },
  button: { height: 52, borderRadius: 999, overflow: "hidden", justifyContent: "center" },
  glassBorder: { borderWidth: 1, borderColor: "rgba(255,255,255,0.25)" },
  ghost: { position: "absolute", right: 14, bottom: -8 },
  inner: { alignItems: "center", justifyContent: "center", paddingHorizontal: 20 },
  text: { fontSize: 17, fontWeight: "bold" },
});
