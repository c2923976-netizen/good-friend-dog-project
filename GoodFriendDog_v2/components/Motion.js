// components/Motion.js — small animations used everywhere (React Native Animated)
//   PressScale  anything you can tap: squeezes while the finger is down, springs back
//   BlinkLed    the tag's LED: blinks at the speed of the mode (0 = steady light)
//   PopIn       a child that pops in with a little bounce when it appears
//   Confetti    a burst of falling dog-themed confetti (for "Best friends!")
//   PulseRings  rings that grow and fade, like a radar (scan screen)
//
// KEY IDEAS FOR A BEGINNER (they repeat in every helper below)
// - Animated.Value: a number that can change smoothly over time. We plug it into a style
//   (opacity, scale, position...) using an Animated.View / Animated.Text, and the view follows it.
// - useRef(new Animated.Value(x)).current: keeps ONE animated number for the whole life of the
//   component. Without useRef, each redraw would create a new one starting from x again.
// - Animated.spring = move with a bounce; Animated.timing = move over a fixed time (duration in ms);
//   Animated.sequence = one after another; Animated.loop = repeat forever. Call .start() to run it.
// - interpolate: translate the animated number into another range, e.g. 0..1 → 0.4..1 for a size,
//   or 0..1 → "0deg".."260deg" for a rotation.
// - useNativeDriver: false everywhere, so the animations also run in the web browser.
// - useEffect(fn, [...]): run fn after drawing; the list says WHEN to run it again ([] = only once).
//   If fn returns a function, that "cleanup" runs before the next run or when the component goes away
//   (we use it to stop endless loops, so they do not keep running in the background).
import { useEffect, useRef } from "react";
import { Animated, Easing, Pressable, View } from "react-native";
import { buzz } from "./Haptics";

// PressScale: wrap anything in it to make it a button that shrinks a little while pressed.
// Used by almost every button in the app (PillButton, RoundButton, FurCard, ...).
// Props: children = what is inside, onPress = what to do on tap, scaleTo = how small it gets (0.95 default),
// onPressIn / onPressOut = optional extra callbacks when the finger goes down / up.
// haptic: the vibration when the finger touches it ("light" by default, "none" for no vibration)
// outerStyle: size / place of the touch area itself (e.g. a grid cell); style: the part that squeezes
export function PressScale({ children, style, outerStyle, onPress, accessibilityLabel, scaleTo, onPressIn, onPressOut, haptic }) {
  // 1 = normal size.
  const scale = useRef(new Animated.Value(1)).current;
  // Small helper: spring the size to `value`. High tension (160) = a quick, snappy move.
  function to(value) {
    Animated.spring(scale, { toValue: value, friction: 5, tension: 160, useNativeDriver: false }).start();
  }
  // Pressable gives us the touch events: onPressIn (finger down) → shrink + vibrate,
  // onPressOut (finger up) → grow back to 1, onPress (a full tap) → the parent's action.
  // `if (onPressIn) onPressIn();` = call the extra callback only if the parent gave one.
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

// BlinkLed: a small glowing dot that fades in and out, like the LED on the tag.
// Props: color, speed = milliseconds for one blink (0 or missing = no blinking), size = diameter (12 default).
export function BlinkLed({ color, speed, size }) {
  // o = opacity (1 = fully visible).
  const o = useRef(new Animated.Value(1)).current;
  // Runs again whenever speed or color changes, so the blinking restarts for the new mode.
  useEffect(() => {
    // Start fully lit.
    o.setValue(1);
    if (!speed) return; // steady light
    // Fade to 15 % in half the time, back to 100 % in the other half, and repeat forever.
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(o, { toValue: 0.15, duration: speed / 2, useNativeDriver: false }),
        Animated.timing(o, { toValue: 1, duration: speed / 2, useNativeDriver: false }),
      ])
    );
    loop.start();
    // Cleanup: stop the old loop before a new one starts (or when the LED disappears).
    return () => loop.stop();
  }, [speed, color]);
  const s = size || 12;
  // A round dot (borderRadius = half its size). The shadow in the same colour gives the "glow".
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

// PopIn: wrap something in it and it grows from small + invisible to full size with a bounce
// when it first appears. Props: children, delay (ms to wait first, handy to pop items one by one), style.
export function PopIn({ children, delay, style }) {
  // v goes 0 → 1 once. It is used both as the opacity and (through interpolate) as the size.
  const v = useRef(new Animated.Value(0)).current;
  // [] = only once, when the item first appears.
  useEffect(() => {
    Animated.spring(v, { toValue: 1, friction: 5, tension: 90, delay: delay || 0, useNativeDriver: false }).start();
  }, []);
  // Start at 40 % size, end at 100 %.
  const scale = v.interpolate({ inputRange: [0, 1], outputRange: [0.4, 1] });
  return <Animated.View style={[style, { opacity: v, transform: [{ scale: scale }] }]}>{children}</Animated.View>;
}

// The 12 emoji that fall in the confetti burst (one Piece each).
const CONFETTI = ["🐾", "🧩", "🦴", "🎾", "❤️", "🐾", "🧩", "⭐", "🐾", "🦴", "🎉", "🐾"];

// Piece: ONE falling emoji. Only used inside Confetti (not exported).
// Props: symbol = the emoji, index = its number in the list. The index is used to give every piece
// a slightly different direction, speed and spin, without needing random numbers.
// (% is "remainder": index % 4 cycles 0,1,2,3,0,1,... so the pieces get 4 different speeds.)
function Piece({ symbol, index }) {
  // fall goes 0 → 1 once: the whole journey of this piece.
  const fall = useRef(new Animated.Value(0)).current;
  // Easing.out(Easing.quad) = start fast, slow down at the end (like being thrown).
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
  // From the same 0..1 journey we get: down movement, sideways movement, a spin (even pieces turn one way,
  // odd ones the other), and the opacity (fully visible for 75 % of the way, then fading out).
  const translateY = fall.interpolate({ inputRange: [0, 1], outputRange: [-20, 140 + (index % 3) * 30] });
  const translateX = fall.interpolate({ inputRange: [0, 1], outputRange: [0, x * 2.2] });
  const rotate = fall.interpolate({ inputRange: [0, 1], outputRange: ["0deg", (index % 2 ? 260 : -260) + "deg"] });
  const opacity = fall.interpolate({ inputRange: [0, 0.75, 1], outputRange: [1, 1, 0] });
  // { translateX } is short for { translateX: translateX } (same name for key and variable).
  return (
    <Animated.Text
      style={{ position: "absolute", left: "50%", top: 0, fontSize: 18, opacity: opacity, transform: [{ translateX }, { translateY }, { rotate }] }}
    >
      {symbol}
    </Animated.Text>
  );
}

// Confetti: drop it on a screen (e.g. when a puzzle is finished: "Best friends!") and it bursts once.
// A 1-pixel-high strip at the top with overflow "visible", so the pieces can fall below it.
// pointerEvents "none" = it never blocks taps on the buttons underneath.
// CONFETTI.map(...) makes one <Piece> per emoji; key={i} is the unique name React needs for list items.
export function Confetti() {
  return (
    <View pointerEvents="none" style={{ position: "absolute", left: 0, right: 0, top: 0, height: 1, overflow: "visible" }}>
      {CONFETTI.map((symbol, i) => (
        <Piece key={i} symbol={symbol} index={i} />
      ))}
    </View>
  );
}

// Ring: ONE circle outline that grows and fades, over and over. Only used inside PulseRings.
// Props: color, size, delay (ms before it starts), fast (true = 1 s per pulse, false = 2.4 s).
function Ring({ color, size, delay, fast }) {
  const v = useRef(new Animated.Value(0)).current;
  // Re-runs when `fast` changes: reset to 0, start a new endless loop, and (cleanup) stop the old one.
  useEffect(() => {
    const loop = Animated.loop(
      Animated.timing(v, { toValue: 1, duration: fast ? 1000 : 2400, delay: delay, easing: Easing.out(Easing.quad), useNativeDriver: false })
    );
    v.setValue(0);
    loop.start();
    return () => loop.stop();
  }, [fast]);
  // Grows from 55 % to 135 % of its size while fading from 80 % visible to invisible.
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

// PulseRings: three Rings on top of each other, started 0.8 s apart, so there is always one
// growing out — the "radar" look on the scan screen. Props: color, size, fast (pulse quicker while scanning).
export function PulseRings({ color, size, fast }) {
  return (
    <View style={{ width: size, height: size, alignItems: "center", justifyContent: "center" }}>
      <Ring color={color} size={size} delay={0} fast={fast} />
      <Ring color={color} size={size} delay={800} fast={fast} />
      <Ring color={color} size={size} delay={1600} fast={fast} />
    </View>
  );
}
