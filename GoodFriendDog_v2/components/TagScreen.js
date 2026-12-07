// components/TagScreen.js — the tag's screen as the dog's owner and passers-by see it.
// Team review (Dec 2026): people don't read text on a tag and dogs can't, so each mode is a colour:
//   green = Friend · blue = Identity · red = Lost · yellow = Check-in.
// Only Lost shows words ("I AM LOST, PLEASE TAKE ME HOME"), so a passer-by knows what to do.
// The colour blinks like the LED: speed = milliseconds per blink, 0 = steady (Animated loop).
//
// WHERE IT APPEARS: a preview of the tag on My Dog, the Tag demo screen and the Dog result screen.
//
// KEY IDEAS FOR A BEGINNER
// - Props: mode = "friend" | "identity" | "lost" | "checkin", height = optional height in pixels (56 default).
// - Animated.Value `glow` is the light's opacity (1 = full). An endless Animated.loop fades it down and up.
// - useEffect with [mode]: when the mode changes, the old loop is stopped (cleanup) and a new one starts
//   at the new speed.
// - Besides the component, this file also exports TAG_COLOURS, so TagModePicker and other files use
//   exactly the same colours.
import { useEffect, useRef } from "react";
import { Animated, StyleSheet, Text, View } from "react-native";

// Each mode's colour (same order as TAG_MODES in data/mock.js), from the team's TAG design (GoodFriendDog-TAG-English.pdf)
// (the comment above still says green/blue/red/yellow; the design changed them to sage, lavender, coral and apricot)
export const TAG_COLOURS = { friend: "#5E9450", identity: "#6672C0", lost: "#D2604F", checkin: "#E0812F" };
// Milliseconds for one blink per mode. Friend = 0 = steady light; Lost blinks fastest to get attention.
const BLINK = { friend: 0, identity: 2400, lost: 500, checkin: 900 };

export default function TagScreen({ mode, height }) {
  // useRef keeps one animated number for the life of the component.
  const glow = useRef(new Animated.Value(1)).current;
  useEffect(() => {
    // Start fully lit (also resets the light when the mode changes mid-blink).
    glow.setValue(1);
    const speed = BLINK[mode];
    // No speed (Friend): steady light, no loop needed.
    if (!speed) return;
    // Fade to 45 % in half the time, back to 100 % in the other half, forever.
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(glow, { toValue: 0.45, duration: speed / 2, useNativeDriver: false }),
        Animated.timing(glow, { toValue: 1, duration: speed / 2, useNativeDriver: false }),
      ])
    );
    loop.start();
    // Cleanup: stop this loop when the mode changes or the screen closes.
    return () => loop.stop();
  }, [mode]);

  // This mode's colour; Identity's blue if the mode is unknown.
  const colour = TAG_COLOURS[mode] || TAG_COLOURS.identity;
  // A dark screen with a soft tint of the colour (hex + alpha) and one glowing light, not a solid block
  // (colour + "1F" turns "#5E9450" into "#5E94501F": the last two hex digits are the opacity, 1F ≈ 12 %;
  //  "55" ≈ 33 % for the border.)
  // `mode === "lost" ? <Text>...</Text> : null` = the words appear only in Lost mode.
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

// The looks (StyleSheet.create works like CSS). screen = the tag's display; light = the round glowing dot.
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
