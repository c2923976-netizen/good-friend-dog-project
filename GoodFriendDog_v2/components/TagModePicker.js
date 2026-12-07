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
//
// WHERE IT APPEARS: on the My Dog screen, inside the white "tag" card. The owner uses it to choose
// what the dog's smart tag does: Friend, Identity, Lost or Check-in.
//
// KEY IDEAS FOR A BEGINNER
// - A "component" is a function that returns what to draw on screen (written in JSX, the HTML-like tags).
// - "Props" are the inputs a parent screen gives to a component, like arguments to a function.
//   This one gets three props:
//     selected  = the id of the mode that is chosen now (e.g. "friend")
//     onSelect  = a function we call when the user picks another mode ("event up" to the parent)
//     dimOthers = true/false; when true the other modes look faded (used while the dog is lost)
//   The component never changes the mode by itself: it only asks the parent via onSelect,
//   and the parent sends back a new `selected`. This is "data down, events up".
// - "State" (useState) is a value the component remembers between draws; changing it redraws the screen.
// - "Refs" (useRef) are boxes that also survive between draws, but changing them does NOT redraw.
//   We use them for animation values and for data the swipe code must read at any moment.
// - Animated.Value is a special number that can glide smoothly from one value to another.
//   Here `pos` is that number: 0 = Friend open, 1 = Identity, 2 = Lost, 3 = Check-in,
//   and 1.5 means "half-way between Identity and Lost" (while the finger is dragging).
//   "interpolate" turns that one number into other numbers (a position, a width, a size),
//   so every part of the bar moves together just by changing `pos`.
// - PanResponder is React Native's tool for following a finger (a "pan" = a drag gesture).
//   It gives us callbacks: when the drag starts, each time the finger moves, and when it lets go.
import { useEffect, useRef, useState } from "react";
import { Animated, PanResponder, Pressable, StyleSheet, Text, View } from "react-native";
// Ready-made icon set (the little pictures above each part).
import { MaterialCommunityIcons } from "@expo/vector-icons";
// The colour of each mode (green, blue...), shared with the tag screen so they always match.
import { TAG_COLOURS } from "./TagScreen";
// buzz() makes the phone vibrate a tiny "click" (does nothing on the web).
import { buzz } from "./Haptics";

// The four modes, in order from left to right. Their position in this list (0..3) is the number `pos` uses.
// id = the name the rest of the app uses, label = the text shown, icon = the icon's name in the icon set.
const MODES = [
  { id: "friend", label: "Friend", icon: "account-multiple" },
  { id: "identity", label: "Identity", icon: "card-account-details" },
  { id: "lost", label: "Lost", icon: "map-marker-question" },
  { id: "checkin", label: "Check-in", icon: "calendar-check" },
];
// The index of the last mode (3). Used to stop the bar going past the right end.
const LAST = MODES.length - 1;
const OVERLAP = 12; // each part reaches this far under its neighbour, so the round ends overlap like the design
// Settings for every spring animation below. friction = how fast it calms down, tension = how strongly it pulls.
// useNativeDriver: false = run the animation in JavaScript, which is needed so it also works on the web.
const SPRING = { friction: 7, tension: 70, useNativeDriver: false }; // a soft iOS-like spring

// The component itself. `{ selected, onSelect, dimOthers }` unpacks ("destructures") the props object.
// It returns the whole strip: a row of icons on top and the swipeable "TAG" bar underneath.
export default function TagModePicker({ selected, onSelect, dimOthers }) {
  // sel = the NUMBER (0..3) of the chosen mode. findIndex gives -1 if not found, so Math.max(0, ...) falls back to 0.
  const sel = Math.max(0, MODES.findIndex((m) => m.id === selected));
  // The strip's width in pixels. We only know it after the strip is drawn once (see onLayout below), so it starts at 0.
  const [width, setWidth] = useState(0);
  const [live, setLive] = useState(sel); // the mode open right now (follows the finger while dragging)
  const [lets, setLets] = useState(0); // counts finger releases, so the bar settles even if the mode did not change
  // The main animated number (0..3). useRef(...).current keeps the SAME Animated.Value for the whole life
  // of the component; with a plain `new Animated.Value()` a fresh one would be made on every redraw and the
  // animation would jump back to the start.
  const pos = useRef(new Animated.Value(sel)).current;
  const lift = useRef(new Animated.Value(0)).current; // 1 while the finger holds the bar (it shrinks a little)

  // refs: the PanResponder is made once, so it reads the latest values from here
  // Why: the swipe callbacks below are created only once (on the first draw). If they used `sel` or `width`
  // directly they would keep seeing the OLD values from that first draw forever. So on every draw we copy the
  // newest values into this `now` box, and the callbacks read `now.current.something` instead.
  //   unit     = width of 1 of the 5 parts, in pixels (how far the finger must move to change mode by 1)
  //   sel      = the chosen mode number
  //   start    = where `pos` was when the finger touched down
  //   value    = where `pos` is right now
  //   live     = which mode is open right now (whole number)
  //   onSelect = the parent's latest callback
  const now = useRef({ unit: 1, sel: sel, start: sel, value: sel, live: sel, onSelect: onSelect });
  // `|| 1` avoids dividing by 0 before the width is known.
  now.current.unit = width / 5 || 1;
  now.current.sel = sel;
  now.current.onSelect = onSelect;

  // Keep track of where the bar is; a click (haptic) each time a new mode opens
  // useEffect runs code AFTER the component is drawn. The empty list [] at the end means "only once, on the
  // first draw". addListener calls our function every time `pos` changes (many times per second while moving).
  useEffect(() => {
    const id = pos.addListener(({ value }) => {
      now.current.value = value;
      // Round to the nearest whole mode and keep it inside 0..LAST (the rubber band can go a bit beyond).
      const open = Math.max(0, Math.min(LAST, Math.round(value)));
      // Only when we cross into a NEW mode: remember it, redraw the labels, and vibrate once.
      if (open !== now.current.live) {
        now.current.live = open;
        setLive(open);
        buzz("select");
      }
    });
    // The "cleanup": the function returned from useEffect runs when the component disappears.
    // It removes the listener so it does not keep running in the background.
    return () => pos.removeListener(id);
  }, []);

  // Settle on the chosen mode (after a tap, a swipe, or when the app changes the mode)
  // [sel, lets] means: run again whenever `sel` or `lets` changes.
  // `...SPRING` (the "spread" operator) copies friction, tension and useNativeDriver into this object.
  useEffect(() => {
    Animated.spring(pos, { toValue: sel, ...SPRING }).start();
  }, [sel, lets]);

  // The swipe handler. It is created once (useRef(...).current) and then spread onto the bar below
  // with {...pan.panHandlers}. In every callback, `g` ("gesture state") holds the finger's numbers:
  //   g.dx / g.dy = how far the finger moved sideways / up-down since it touched down (pixels)
  //   g.vx        = how fast it was moving sideways when it let go (pixels per millisecond)
  const pan = useRef(
    PanResponder.create({
      // only a sideways move takes over (a tap still goes to the buttons, an up/down move scrolls the page)
      // (more than 6 px sideways, AND more sideways than up-down)
      onMoveShouldSetPanResponder: (e, g) => Math.abs(g.dx) > 6 && Math.abs(g.dx) > Math.abs(g.dy),
      // Once we have the finger, do not let a parent (e.g. the scrolling page) steal it mid-swipe.
      onPanResponderTerminationRequest: () => false,
      // "Grant" = the swipe has started and it is ours.
      onPanResponderGrant: () => {
        // Freeze any spring still running, so the bar stays exactly under the finger.
        pos.stopAnimation();
        // Remember the starting point; every move is measured from here.
        now.current.start = now.current.value;
        // Shrink the bar a little (lift goes to 1) to show it is "picked up".
        Animated.spring(lift, { toValue: 1, ...SPRING }).start();
      },
      // Called many times while the finger moves.
      onPanResponderMove: (e, g) => {
        // finger left → the bar opens further right (like pushing cards away); past the ends it resists
        // Pixels moved ÷ width of one part = how many modes we moved. Minus, because left (negative dx) = forward.
        let p = now.current.start - g.dx / now.current.unit;
        // Rubber band: beyond either end, only 30 % of the movement counts, so it feels stretchy.
        if (p < 0) p = p * 0.3;
        if (p > LAST) p = LAST + (p - LAST) * 0.3;
        // Move the bar instantly (no animation) to follow the finger.
        pos.setValue(p);
      },
      // The finger let go.
      onPanResponderRelease: (e, g) => {
        // a flick carries on: add where the speed would take it, then pick the nearest mode
        // (a fast flick adds roughly one extra mode; a slow release adds almost nothing)
        const flick = (-g.vx * 180) / now.current.unit;
        // The mode to land on: rounded, and kept inside 0..LAST.
        const target = Math.max(0, Math.min(LAST, Math.round(now.current.value + flick)));
        // Un-shrink the bar.
        Animated.spring(lift, { toValue: 0, ...SPRING }).start();
        // Spring to the target, starting with the finger's speed so the motion feels continuous.
        Animated.spring(pos, { toValue: target, velocity: (-g.vx * 1000) / now.current.unit / 4, ...SPRING }).start();
        // Tell the parent about the new mode (only if it really changed). The parent decides; we don't.
        if (target !== now.current.sel) now.current.onSelect(MODES[target].id);
        // (n) => n + 1 = "take the old number and add 1". Changing `lets` re-runs the "settle" effect above.
        setLets((n) => n + 1); // if the app refused the mode (a lost dog stays Lost), spring back
      },
      // The system took the finger away (e.g. a phone call). Undo the shrink and settle back.
      onPanResponderTerminate: () => {
        Animated.spring(lift, { toValue: 0, ...SPRING }).start();
        setLets((n) => n + 1);
      },
    })
  ).current;

  // Width of one of the 5 equal parts, for drawing.
  const unit = width / 5;
  // interpolate = translate one range into another: lift 0 → scale 1 (normal size), lift 1 → scale 0.96 (4 % smaller).
  const scale = lift.interpolate({ inputRange: [0, 1], outputRange: [1, 0.96] });

  // What to draw. onLayout runs once the strip has a size; we save its width (minus 14 px of padding)
  // so the 5 parts can be measured. Then: a row of icons, and the bar with one coloured part per mode.
  // Inside the bar, `width > 0 ? ... : null` means "only draw the parts once we know the width".
  return (
    <View style={styles.strip} onLayout={(e) => setWidth(e.nativeEvent.layout.width - 14)}>
      {/* the icons: fixed, one per part; the open one is a little bigger */}
      <View style={styles.icons}>
        {MODES.map((m, i) => {
          // .map draws one icon per mode; i is its number (0..3).
          // grow: when pos is exactly i the icon is 1.15x bigger; at i-1 or i+1 it is normal size (1).
          // extrapolate "clamp" = never go beyond those numbers when pos is further away.
          const grow = pos.interpolate({ inputRange: [i - 1, i, i + 1], outputRange: [1, 1.15, 1], extrapolate: "clamp" });
          // key = a unique name React needs for every item in a list.
          // opacity uses a ternary (condition ? a : b): faded (0.4) if dimOthers is on and this is not the chosen mode.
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
              // xs = the left edge of part i for each k. Parts up to the open one sit at slot i;
              // parts after it are pushed one slot right (because the open part is 2 slots wide).
              // Every part except the first starts OVERLAP px earlier, to tuck under its neighbour.
              const xs = ks.map((k) => (i <= k ? i : i + 1) * unit - (i > 0 ? OVERLAP : 0));
              // ws = the width of part i for each k: 2 slots if it is the open one, otherwise 1 (+ the overlap).
              const ws = ks.map((k) => (i === k ? 2 : 1) * unit + (i > 0 ? OVERLAP : 0));
              // Now let `pos` slide smoothly between those 4 known layouts. For pos = 1.5 the part sits
              // half-way between its "Identity open" and "Lost open" place. That is the whole trick:
              // we only describe the 4 resting layouts and interpolate fills in everything between.
              const left = pos.interpolate({ inputRange: ks, outputRange: xs });
              const w = pos.interpolate({ inputRange: ks, outputRange: ws, extrapolate: "clamp" });
              // on top: the open part; the further from it, the lower
              // (zIndex = which part is drawn in front; a bigger number is in front)
              const z = 10 - Math.abs(i - live) * 2 + (i < live ? 1 : 0);
              // Each part: a coloured Animated.View placed by left/width, with a Pressable inside so it can be tapped.
              // `i <= live ? <Text>TAG</Text> : null` = show "TAG" only on the open part and the parts before it.
              // `i >= live ? <pill> : null` = show the white name pill on the open part and the parts after it;
              // the open part gets the narrower pillChosen style so "TAG" and the name both fit.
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

// StyleSheet.create: all the looks (colours, sizes, layout) in one place, referred to as styles.strip, styles.bar...
// It works like CSS on a web page, but written as JavaScript objects.
const styles = StyleSheet.create({
  // the app's warm cream (like the tip card), with its soft orange edge
  // userSelect none: on the web a mouse swipe must not select the "TAG" words
  strip: { backgroundColor: "#FFF4E6", borderWidth: 1, borderColor: "#FFE0B8", borderRadius: 22, padding: 6, paddingTop: 8, gap: 6, userSelect: "none" },
  icons: { flexDirection: "row", paddingLeft: 4 },
  icon: { width: 32, height: 32, borderRadius: 9, alignItems: "center", justifyContent: "center" },
  bar: { height: 42 },
  // position "absolute" = the part ignores normal row layout and is placed exactly by its `left` value
  // (needed because the parts overlap and slide). overflow "hidden" clips the text to the rounded shape.
  part: { position: "absolute", top: 0, bottom: 0, borderRadius: 16, overflow: "hidden" },
  partInside: { flex: 1, flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingRight: 4 },
  tag: { fontSize: 13, fontWeight: "bold", color: "rgba(255,255,255,0.92)", letterSpacing: 0.3 },
  pill: { height: 28, borderRadius: 8, backgroundColor: "#FFFFFF", alignItems: "center", justifyContent: "center" },
  pillAfter: { flex: 1 }, // a mode after the open one: the pill fills its part
  pillChosen: { width: "62%", marginLeft: 4 }, // the open mode: "TAG" on the left, the pill on the right
  pillText: { fontSize: 11, fontWeight: "bold" },
});
