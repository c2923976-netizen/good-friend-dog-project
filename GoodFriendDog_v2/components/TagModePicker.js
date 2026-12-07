// components/TagModePicker.js — the tag's four modes, from the team's design (GoodFriendDog-TAG-English.pdf):
// a cream strip with an icon per mode on top and a "TAG" bar underneath, one colour per mode.
// The bar is cut into 5 equal parts: the chosen mode takes 2 ("TAG" + its name in a white pill), the others 1.
// Modes before the chosen one show "TAG", modes after it show their name.
//
// It moves like the iPhone app switcher: swipe the bar left / right and the parts slide with your finger
// (rubber band at the ends), a small click at every mode you pass; let go and it springs to the nearest mode,
// or flies on to the next one if you flick. Tapping an icon or a part also works.
// One Animated.Value (pos, 0..3 = which mode is open) drives every part; PanResponder reads the finger.
// Data down (selected), event up (onSelect) (W5S2, E3).
import { useEffect, useRef, useState } from "react";
import { Animated, PanResponder, Pressable, StyleSheet, Text, View } from "react-native";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { TAG_COLOURS } from "./TagScreen";
import { buzz } from "./Haptics";

const MODES = [
  { id: "friend", label: "Friend", icon: "account-multiple" },
  { id: "identity", label: "Identity", icon: "card-account-details" },
  { id: "lost", label: "Lost", icon: "map-marker-question" },
  { id: "checkin", label: "Check-in", icon: "calendar-check" },
];
const LAST = MODES.length - 1;
const OVERLAP = 12; // each part reaches this far under its neighbour, so the round ends overlap like the design
const SPRING = { friction: 7, tension: 70, useNativeDriver: false }; // a soft iOS-like spring

export default function TagModePicker({ selected, onSelect, dimOthers }) {
  const sel = Math.max(0, MODES.findIndex((m) => m.id === selected));
  const [width, setWidth] = useState(0);
  const [live, setLive] = useState(sel); // the mode open right now (follows the finger while dragging)
  const [lets, setLets] = useState(0); // counts finger releases, so the bar settles even if the mode did not change
  const pos = useRef(new Animated.Value(sel)).current;
  const lift = useRef(new Animated.Value(0)).current; // 1 while the finger holds the bar (it shrinks a little)

  // refs: the PanResponder is made once, so it reads the latest values from here
  const now = useRef({ unit: 1, sel: sel, start: sel, value: sel, live: sel, onSelect: onSelect });
  now.current.unit = width / 5 || 1;
  now.current.sel = sel;
  now.current.onSelect = onSelect;

  // Keep track of where the bar is; a click (haptic) each time a new mode opens
  useEffect(() => {
    const id = pos.addListener(({ value }) => {
      now.current.value = value;
      const open = Math.max(0, Math.min(LAST, Math.round(value)));
      if (open !== now.current.live) {
        now.current.live = open;
        setLive(open);
        buzz("select");
      }
    });
    return () => pos.removeListener(id);
  }, []);

  // Settle on the chosen mode (after a tap, a swipe, or when the app changes the mode)
  useEffect(() => {
    Animated.spring(pos, { toValue: sel, ...SPRING }).start();
  }, [sel, lets]);

  const pan = useRef(
    PanResponder.create({
      // only a sideways move takes over (a tap still goes to the buttons, an up/down move scrolls the page)
      onMoveShouldSetPanResponder: (e, g) => Math.abs(g.dx) > 6 && Math.abs(g.dx) > Math.abs(g.dy),
      onPanResponderTerminationRequest: () => false,
      onPanResponderGrant: () => {
        pos.stopAnimation();
        now.current.start = now.current.value;
        Animated.spring(lift, { toValue: 1, ...SPRING }).start();
      },
      onPanResponderMove: (e, g) => {
        // finger left → the bar opens further right (like pushing cards away); past the ends it resists
        let p = now.current.start - g.dx / now.current.unit;
        if (p < 0) p = p * 0.3;
        if (p > LAST) p = LAST + (p - LAST) * 0.3;
        pos.setValue(p);
      },
      onPanResponderRelease: (e, g) => {
        // a flick carries on: add where the speed would take it, then pick the nearest mode
        const flick = (-g.vx * 180) / now.current.unit;
        const target = Math.max(0, Math.min(LAST, Math.round(now.current.value + flick)));
        Animated.spring(lift, { toValue: 0, ...SPRING }).start();
        Animated.spring(pos, { toValue: target, velocity: (-g.vx * 1000) / now.current.unit / 4, ...SPRING }).start();
        if (target !== now.current.sel) now.current.onSelect(MODES[target].id);
        setLets((n) => n + 1); // if the app refused the mode (a lost dog stays Lost), spring back
      },
      onPanResponderTerminate: () => {
        Animated.spring(lift, { toValue: 0, ...SPRING }).start();
        setLets((n) => n + 1);
      },
    })
  ).current;

  const unit = width / 5;
  const scale = lift.interpolate({ inputRange: [0, 1], outputRange: [1, 0.96] });

  return (
    <View style={styles.strip} onLayout={(e) => setWidth(e.nativeEvent.layout.width - 14)}>
      {/* the icons: fixed, one per part; the open one is a little bigger */}
      <View style={styles.icons}>
        {MODES.map((m, i) => {
          const grow = pos.interpolate({ inputRange: [i - 1, i, i + 1], outputRange: [1, 1.15, 1], extrapolate: "clamp" });
          return (
            <Pressable key={m.id} onPress={() => onSelect(m.id)} accessibilityLabel={"Set the tag to " + m.label} style={{ width: unit, opacity: dimOthers && i !== sel ? 0.4 : 1 }}>
              <Animated.View style={[styles.icon, { backgroundColor: TAG_COLOURS[m.id], transform: [{ scale: grow }] }]}>
                <MaterialCommunityIcons name={m.icon} size={20} color="#FFFFFF" />
              </Animated.View>
            </Pressable>
          );
        })}
      </View>

      {/* the bar: each part's place and size follow pos (also between two modes, while the finger moves) */}
      <Animated.View style={[styles.bar, { transform: [{ scale: scale }] }]} {...pan.panHandlers}>
        {width > 0
          ? MODES.map((m, i) => {
              // where part i starts and how wide it is when mode k is open (k = 0..3)
              const ks = [0, 1, 2, 3];
              const xs = ks.map((k) => (i <= k ? i : i + 1) * unit - (i > 0 ? OVERLAP : 0));
              const ws = ks.map((k) => (i === k ? 2 : 1) * unit + (i > 0 ? OVERLAP : 0));
              const left = pos.interpolate({ inputRange: ks, outputRange: xs });
              const w = pos.interpolate({ inputRange: ks, outputRange: ws, extrapolate: "clamp" });
              // on top: the open part; the further from it, the lower
              const z = 10 - Math.abs(i - live) * 2 + (i < live ? 1 : 0);
              return (
                <Animated.View key={m.id} style={[styles.part, { left: left, width: w, zIndex: z, backgroundColor: TAG_COLOURS[m.id], opacity: dimOthers && i !== sel ? 0.45 : 1 }]}>
                  <Pressable onPress={() => onSelect(m.id)} accessibilityLabel={"Set the tag to " + m.label} style={[styles.partInside, { paddingLeft: (i > 0 ? OVERLAP : 0) + (i <= live ? 8 : 3) }]}>
                    {i <= live ? <Text style={styles.tag}>TAG</Text> : null}
                    {i >= live ? (
                      <View style={[styles.pill, i === live ? styles.pillChosen : styles.pillAfter]}>
                        <Text style={[styles.pillText, { color: TAG_COLOURS[m.id] }]} numberOfLines={1}>{m.label}</Text>
                      </View>
                    ) : null}
                  </Pressable>
                </Animated.View>
              );
            })
          : null}
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  // the app's warm cream (like the tip card), with its soft orange edge
  // userSelect none: on the web a mouse swipe must not select the "TAG" words
  strip: { backgroundColor: "#FFF4E6", borderWidth: 1, borderColor: "#FFE0B8", borderRadius: 22, padding: 6, paddingTop: 8, gap: 6, userSelect: "none" },
  icons: { flexDirection: "row", paddingLeft: 4 },
  icon: { width: 32, height: 32, borderRadius: 9, alignItems: "center", justifyContent: "center" },
  bar: { height: 42 },
  part: { position: "absolute", top: 0, bottom: 0, borderRadius: 16, overflow: "hidden" },
  partInside: { flex: 1, flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingRight: 4 },
  tag: { fontSize: 13, fontWeight: "bold", color: "rgba(255,255,255,0.92)", letterSpacing: 0.3 },
  pill: { height: 28, borderRadius: 8, backgroundColor: "#FFFFFF", alignItems: "center", justifyContent: "center" },
  pillAfter: { flex: 1 }, // a mode after the open one: the pill fills its part
  pillChosen: { width: "62%", marginLeft: 4 }, // the open mode: "TAG" on the left, the pill on the right
  pillText: { fontSize: 11, fontWeight: "bold" },
});
