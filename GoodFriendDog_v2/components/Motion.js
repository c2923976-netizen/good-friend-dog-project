// components/Motion.js — small animations used everywhere (React Native Animated)
//   PressScale  anything you can tap: squeezes while the finger is down, springs back
//   BlinkLed    the tag's LED: blinks at the speed of the mode (0 = steady light)
//   PopIn       a child that pops in with a little bounce when it appears
//   Confetti    a burst of falling dog-themed confetti (for "Best friends!")
//   PulseRings  rings that grow and fade, like a radar (scan screen)
import { useEffect, useRef } from "react";
import { Animated, Easing, Pressable, View } from "react-native";
import { buzz } from "./Haptics";

// haptic: the vibration when the finger touches it ("light" by default, "none" for no vibration)
// outerStyle: size / place of the touch area itself (e.g. a grid cell); style: the part that squeezes
export function PressScale({ children, style, outerStyle, onPress, accessibilityLabel, scaleTo, onPressIn, onPressOut, haptic }) {
  const scale = useRef(new Animated.Value(1)).current;
  function to(value) {
    Animated.spring(scale, { toValue: value, friction: 5, tension: 160, useNativeDriver: false }).start();
  }
  return (
    <Pressable
      style={outerStyle}
      onPress={onPress}
      accessibilityLabel={accessibilityLabel}
      onPressIn={() => {
        to(scaleTo || 0.95);
        if (haptic !== "none") buzz(haptic || "light");
        if (onPressIn) onPressIn();
      }}
      onPressOut={() => { to(1); if (onPressOut) onPressOut(); }}
    >
      <Animated.View style={[style, { transform: [{ scale: scale }] }]}>{children}</Animated.View>
    </Pressable>
  );
}

export function BlinkLed({ color, speed, size }) {
  const o = useRef(new Animated.Value(1)).current;
  useEffect(() => {
    o.setValue(1);
    if (!speed) return; // steady light
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(o, { toValue: 0.15, duration: speed / 2, useNativeDriver: false }),
        Animated.timing(o, { toValue: 1, duration: speed / 2, useNativeDriver: false }),
      ])
    );
    loop.start();
    return () => loop.stop();
  }, [speed, color]);
  const s = size || 12;
  return (
    <Animated.View
      style={{
        width: s,
        height: s,
        borderRadius: s / 2,
        backgroundColor: color,
        opacity: o,
        shadowColor: color,
        shadowOpacity: 0.9,
        shadowRadius: 8,
        shadowOffset: { width: 0, height: 0 },
      }}
    />
  );
}

export function PopIn({ children, delay, style }) {
  const v = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    Animated.spring(v, { toValue: 1, friction: 5, tension: 90, delay: delay || 0, useNativeDriver: false }).start();
  }, []);
  const scale = v.interpolate({ inputRange: [0, 1], outputRange: [0.4, 1] });
  return <Animated.View style={[style, { opacity: v, transform: [{ scale: scale }] }]}>{children}</Animated.View>;
}

const CONFETTI = ["🐾", "🧩", "🦴", "🎾", "❤️", "🐾", "🧩", "⭐", "🐾", "🦴", "🎉", "🐾"];

function Piece({ symbol, index }) {
  const fall = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    Animated.timing(fall, {
      toValue: 1,
      duration: 1400 + (index % 4) * 250,
      delay: (index % 5) * 60,
      easing: Easing.out(Easing.quad),
      useNativeDriver: false,
    }).start();
  }, []);
  const x = ((index * 37) % 100) - 50; // spread left and right
  const translateY = fall.interpolate({ inputRange: [0, 1], outputRange: [-20, 140 + (index % 3) * 30] });
  const translateX = fall.interpolate({ inputRange: [0, 1], outputRange: [0, x * 2.2] });
  const rotate = fall.interpolate({ inputRange: [0, 1], outputRange: ["0deg", (index % 2 ? 260 : -260) + "deg"] });
  const opacity = fall.interpolate({ inputRange: [0, 0.75, 1], outputRange: [1, 1, 0] });
  return (
    <Animated.Text
      style={{ position: "absolute", left: "50%", top: 0, fontSize: 18, opacity: opacity, transform: [{ translateX }, { translateY }, { rotate }] }}
    >
      {symbol}
    </Animated.Text>
  );
}

export function Confetti() {
  return (
    <View pointerEvents="none" style={{ position: "absolute", left: 0, right: 0, top: 0, height: 1, overflow: "visible" }}>
      {CONFETTI.map((symbol, i) => (
        <Piece key={i} symbol={symbol} index={i} />
      ))}
    </View>
  );
}

function Ring({ color, size, delay, fast }) {
  const v = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    const loop = Animated.loop(
      Animated.timing(v, { toValue: 1, duration: fast ? 1000 : 2400, delay: delay, easing: Easing.out(Easing.quad), useNativeDriver: false })
    );
    v.setValue(0);
    loop.start();
    return () => loop.stop();
  }, [fast]);
  const scale = v.interpolate({ inputRange: [0, 1], outputRange: [0.55, 1.35] });
  const opacity = v.interpolate({ inputRange: [0, 1], outputRange: [0.8, 0] });
  return (
    <Animated.View
      style={{
        position: "absolute",
        width: size,
        height: size,
        borderRadius: size / 2,
        borderWidth: 2,
        borderColor: color,
        opacity: opacity,
        transform: [{ scale: scale }],
      }}
    />
  );
}

export function PulseRings({ color, size, fast }) {
  return (
    <View style={{ width: size, height: size, alignItems: "center", justifyContent: "center" }}>
      <Ring color={color} size={size} delay={0} fast={fast} />
      <Ring color={color} size={size} delay={800} fast={fast} />
      <Ring color={color} size={size} delay={1600} fast={fast} />
    </View>
  );
}
