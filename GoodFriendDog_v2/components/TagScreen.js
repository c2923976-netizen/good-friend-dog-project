// components/TagScreen.js — the tag's screen as the dog's owner and passers-by see it.
// Team review (Dec 2026): people don't read text on a tag and dogs can't, so each mode is a colour:
//   green = Friend · blue = Identity · red = Lost · yellow = Check-in.
// Only Lost shows words ("I AM LOST, PLEASE TAKE ME HOME"), so a passer-by knows what to do.
// The colour blinks like the LED: speed = milliseconds per blink, 0 = steady (Animated loop).
import { useEffect, useRef } from "react";
import { Animated, StyleSheet, Text, View } from "react-native";

// Each mode's colour (same order as TAG_MODES in data/mock.js), from the team's TAG design (GoodFriendDog-TAG-English.pdf)
export const TAG_COLOURS = { friend: "#5E9450", identity: "#6672C0", lost: "#D2604F", checkin: "#E0812F" };
const BLINK = { friend: 0, identity: 2400, lost: 500, checkin: 900 };

export default function TagScreen({ mode, height }) {
  const glow = useRef(new Animated.Value(1)).current;
  useEffect(() => {
    glow.setValue(1);
    const speed = BLINK[mode];
    if (!speed) return;
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(glow, { toValue: 0.45, duration: speed / 2, useNativeDriver: false }),
        Animated.timing(glow, { toValue: 1, duration: speed / 2, useNativeDriver: false }),
      ])
    );
    loop.start();
    return () => loop.stop();
  }, [mode]);

  const colour = TAG_COLOURS[mode] || TAG_COLOURS.identity;
  // A dark screen with a soft tint of the colour (hex + alpha) and one glowing light, not a solid block
  return (
    <View
      style={[styles.screen, { height: height || 56, backgroundColor: colour + "1F", borderColor: colour + "55" }]}
      accessibilityLabel={"Tag colour: " + mode}
    >
      <Animated.View style={[styles.light, { backgroundColor: colour, shadowColor: colour, opacity: glow }]} />
      {mode === "lost" ? <Text style={[styles.lostText, { color: "#FF8A80" }]}>I AM LOST, PLEASE TAKE ME HOME</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flexDirection: "row",
    gap: 10,
    borderRadius: 12,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 12,
  },
  light: {
    width: 16,
    height: 16,
    borderRadius: 8,
    shadowOpacity: 0.9,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 0 },
  },
  lostText: { fontSize: 14, fontWeight: "bold", letterSpacing: 0.3 },
});
