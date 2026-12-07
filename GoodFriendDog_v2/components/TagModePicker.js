// components/TagModePicker.js — the tag's four modes, from the team's design (GoodFriendDog-TAG-English.pdf)
// and the team's sketch (Dec 2026): the modes are like the PAGES OF A BOOK.
//
//   Friend open:    [ FRIEND (big card)            |  |  |  ]
//   Identity open:  [  | IDENTITY (big card)          |  |  ]
//   Lost open:      [  |  | LOST (big card)              |  ]
//   Check-in open:  [  |  |  | CHECK-IN (big card)          ]
//
// The chosen mode is one big card that fills most of the bar (icon, "TAG", its name, what it means).
// The other three are thin "page edges" with just their icon, stacked on the left (modes before it)
// and on the right (modes after it), as if you were holding a book open at that page.
//
// It moves like turning pages: swipe left and the next page slides open while the big card shrinks
// into an edge on the left; swipe right to go back. The page follows your finger, there is a rubber band
// at both ends and a small click (haptic) at every page; let go and it springs to the nearest page,
// or flies on to the next one if you flick. Tapping an edge opens that page too.
// One Animated.Value (pos, 0..3 = which page is open) drives every page; PanResponder reads the finger.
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
//   and 1.5 means "half-way through turning from Identity to Lost" (while the finger is dragging).
//   "interpolate" turns that one number into other numbers (a position, a width),
//   so every page moves together just by changing `pos`.
// - PanResponder is React Native's tool for following a finger (a "pan" = a drag gesture).
//   It gives us callbacks: when the drag starts, each time the finger moves, and when it lets go.
import { useEffect, useRef, useState } from "react";
import { Animated, PanResponder, Pressable, StyleSheet, Text, View } from "react-native";
// Ready-made icon set (the little pictures on each page).
import { MaterialCommunityIcons } from "@expo/vector-icons";
// The colour of each mode (green, blue...), shared with the tag screen so they always match.
import { TAG_COLOURS } from "./TagScreen";
// buzz() makes the phone vibrate a tiny "click" (does nothing on the web).
import { buzz } from "./Haptics";

// The four modes, in order from left to right. Their position in this list (0..3) is the number `pos` uses.
// id = the name the rest of the app uses, label = the big name on the open page,
// meaning = the short line under the name, icon = the icon's name in the icon set.
const MODES = [
  { id: "friend", label: "Friend", meaning: "Meets a friend", icon: "account-multiple" },
  { id: "identity", label: "Identity", meaning: "Every day", icon: "card-account-details" },
  { id: "lost", label: "Lost", meaning: "Reported lost", icon: "map-marker-question" },
  { id: "checkin", label: "Check-in", meaning: "Park or vet", icon: "calendar-check" },
];
// The index of the last mode (3). Used to stop the pages going past the right end.
const LAST = MODES.length - 1;
// How wide a closed page ("page edge") looks: 11 % of the bar, but never thinner than 30 px or wider than 44 px.
// So on any phone the open page gets about two thirds of the bar, and each edge (84 px tall) is still easy to tap.
function edgeFor(width) {
  return Math.max(30, Math.min(44, width * 0.11));
}
// Each page edge reaches this far UNDER its neighbour (towards the open page). The page on top hides that
// part, so you only see the rounded corner peeking out, like stacked pages.
const TUCK = 18;
// Settings for every spring animation below. friction = how fast it calms down, tension = how strongly it pulls.
// useNativeDriver: false = run the animation in JavaScript, which is needed so it also works on the web.
const SPRING = { friction: 8, tension: 60, useNativeDriver: false }; // a soft, page-like spring

// The component itself. `{ selected, onSelect, dimOthers }` unpacks ("destructures") the props object.
// It returns the cream strip with the four pages inside.
export default function TagModePicker({ selected, onSelect, dimOthers }) {
  // sel = the NUMBER (0..3) of the chosen mode. findIndex gives -1 if not found, so Math.max(0, ...) falls back to 0.
  const sel = Math.max(0, MODES.findIndex((m) => m.id === selected));
  // The bar's width in pixels. We only know it after the strip is drawn once (see onLayout below), so it starts at 0.
  const [width, setWidth] = useState(0);
  const [live, setLive] = useState(sel); // the page open right now (follows the finger while dragging)
  const [lets, setLets] = useState(0); // counts finger releases, so the pages settle even if the mode did not change
  // The main animated number (0..3). useRef(...).current keeps the SAME Animated.Value for the whole life
  // of the component; with a plain `new Animated.Value()` a fresh one would be made on every redraw and the
  // animation would jump back to the start.
  const pos = useRef(new Animated.Value(sel)).current;
  const lift = useRef(new Animated.Value(0)).current; // 1 while the finger holds the pages (they shrink a little)

  // How far the finger must move to turn ONE page: the distance the big page's edge travels when you turn
  // from one page to the next (the bar minus the four edges). So the page edge stays right under your finger.
  const EDGE = edgeFor(width);
  const turn = width - 4 * EDGE;

  // refs: the PanResponder is made once, so it reads the latest values from here
  // Why: the swipe callbacks below are created only once (on the first draw). If they used `sel` or `width`
  // directly they would keep seeing the OLD values from that first draw forever. So on every draw we copy the
  // newest values into this `now` box, and the callbacks read `now.current.something` instead.
  //   unit     = pixels the finger moves to turn one page
  //   sel      = the chosen mode number
  //   start    = where `pos` was when the finger touched down
  //   value    = where `pos` is right now
  //   live     = which page is open right now (whole number)
  //   onSelect = the parent's latest callback
  const now = useRef({ unit: 1, sel: sel, start: sel, value: sel, live: sel, onSelect: onSelect });
  // `> 0 ? ... : 1` avoids dividing by 0 before the width is known.
  now.current.unit = turn > 0 ? turn : 1;
  now.current.sel = sel;
  now.current.onSelect = onSelect;

  // Keep track of which page is open; a click (haptic) each time a new page opens
  // useEffect runs code AFTER the component is drawn. The empty list [] at the end means "only once, on the
  // first draw". addListener calls our function every time `pos` changes (many times per second while moving).
  useEffect(() => {
    const id = pos.addListener(({ value }) => {
      now.current.value = value;
      // Round to the nearest whole page and keep it inside 0..LAST (the rubber band can go a bit beyond).
      const open = Math.max(0, Math.min(LAST, Math.round(value)));
      // Only when we cross into a NEW page: remember it, redraw the page contents, and vibrate once.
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

  // Settle on the chosen page (after a tap, a swipe, or when the app changes the mode)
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
      // only a sideways move takes over (a tap still goes to the pages, an up/down move scrolls the screen)
      // (more than 6 px sideways, AND more sideways than up-down)
      onMoveShouldSetPanResponder: (e, g) => Math.abs(g.dx) > 6 && Math.abs(g.dx) > Math.abs(g.dy),
      // Once we have the finger, do not let a parent (e.g. the scrolling page) steal it mid-swipe.
      onPanResponderTerminationRequest: () => false,
      // "Grant" = the swipe has started and it is ours.
      onPanResponderGrant: () => {
        // Freeze any spring still running, so the pages stay exactly under the finger.
        pos.stopAnimation();
        // Remember the starting point; every move is measured from here.
        now.current.start = now.current.value;
        // Shrink the pages a little (lift goes to 1) to show they are "picked up".
        Animated.spring(lift, { toValue: 1, ...SPRING }).start();
      },
      // Called many times while the finger moves.
      onPanResponderMove: (e, g) => {
        // finger left → turn to the next page (like turning a book's page); past the ends it resists
        // Pixels moved ÷ pixels per page = how many pages we turned. Minus, because left (negative dx) = forward.
        let p = now.current.start - g.dx / now.current.unit;
        // Rubber band: beyond either end, only 30 % of the movement counts, so it feels stretchy.
        if (p < 0) p = p * 0.3;
        if (p > LAST) p = LAST + (p - LAST) * 0.3;
        // Move the pages instantly (no animation) to follow the finger.
        pos.setValue(p);
      },
      // The finger let go.
      onPanResponderRelease: (e, g) => {
        // a flick carries on: add where the speed would take it, then pick the nearest page
        // (a quick flick turns one more page; a slow release adds almost nothing)
        const flick = (-g.vx * 250) / now.current.unit;
        // The page to land on: rounded, and kept inside 0..LAST.
        const target = Math.max(0, Math.min(LAST, Math.round(now.current.value + flick)));
        // Un-shrink the pages.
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

  // interpolate = translate one range into another: lift 0 → scale 1 (normal size), lift 1 → scale 0.97 (3 % smaller).
  const scale = lift.interpolate({ inputRange: [0, 1], outputRange: [1, 0.97] });

  // What to draw. onLayout runs once the strip has a size; we save its width (minus 12 px of padding)
  // so the pages can be measured. Then the bar with one coloured page per mode.
  // `width > 0 ? ... : null` means "only draw the pages once we know the width".
  return (
    <View style={styles.strip} onLayout={(e) => setWidth(e.nativeEvent.layout.width - 12)}>
      <Animated.View style={[styles.bar, { transform: [{ scale: scale }] }]} {...pan.panHandlers}>
        {width > 0
          ? MODES.map((m, i) => {
              // The 4 resting layouts: where page i is (xs) and how wide it is (ws) when page k is open (k = 0..3).
              const ks = [0, 1, 2, 3];
              // The open page: starts after the edges before it, and takes everything except the 3 edges.
              // A page BEFORE the open one: an edge on the left, reaching TUCK px to the right (under the next page).
              // A page AFTER the open one: an edge on the right, reaching TUCK px to the left (under the page before).
              //   (width - 4 * EDGE) = the extra room the open page has, which pushes the later pages to the right.
              const xs = ks.map((k) => (i < k ? i * EDGE : i === k ? i * EDGE : i * EDGE + (width - 4 * EDGE) - TUCK));
              const ws = ks.map((k) => (i === k ? width - 3 * EDGE : EDGE + TUCK));
              // Let `pos` slide smoothly between those 4 known layouts. For pos = 1.5 each page sits half-way
              // between its "Identity open" and "Lost open" place: that is the page turning. We only describe
              // the resting layouts; interpolate fills in everything between.
              const left = pos.interpolate({ inputRange: ks, outputRange: xs });
              const w = pos.interpolate({ inputRange: ks, outputRange: ws, extrapolate: "clamp" });
              // On top: the open page; the further from it, the lower (like a stack of pages).
              // (zIndex = which page is drawn in front; a bigger number is in front)
              const z = 10 - Math.abs(i - live);
              const open = i === live;
              // Which side this page's edge is on (only matters while it is closed): before the open page = left.
              const before = i < live;
              // Each page: a coloured Animated.View placed by left/width, with a Pressable inside so it can be tapped.
              // A closed page shows only its icon, centred in the part you can see (the TUCK part is hidden under
              // its neighbour, so we pad that side). The open page shows the icon, "TAG", the name and the meaning.
              return (
                <Animated.View
                  key={m.id}
                  style={[
                    styles.page,
                    open ? styles.pageOpen : null,
                    { left: left, width: w, zIndex: z, backgroundColor: TAG_COLOURS[m.id], opacity: dimOthers && i !== sel ? 0.45 : 1 },
                  ]}
                >
                  <Pressable
                    onPress={() => onSelect(m.id)}
                    accessibilityLabel={"Set the tag to " + m.label}
                    style={[styles.pageInside, open ? styles.insideOpen : before ? { paddingRight: TUCK } : { paddingLeft: TUCK }]}
                  >
                    {open ? (
                      <>
                        {/* the open page: a white circle with the icon, then "TAG", the name and what it means */}
                        <View style={styles.iconBig}>
                          <MaterialCommunityIcons name={m.icon} size={26} color={TAG_COLOURS[m.id]} />
                        </View>
                        <View style={styles.words}>
                          <Text style={styles.tag}>TAG</Text>
                          <Text style={styles.name} numberOfLines={1}>{m.label}</Text>
                          <Text style={styles.meaning} numberOfLines={1}>{m.meaning}</Text>
                        </View>
                      </>
                    ) : (
                      // a closed page: just its icon
                      <MaterialCommunityIcons name={m.icon} size={22} color="#FFFFFF" />
                    )}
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
  // userSelect none: on the web a mouse swipe must not select the words on the pages
  strip: { backgroundColor: "#FFF4E6", borderWidth: 1, borderColor: "#FFE0B8", borderRadius: 24, padding: 6, userSelect: "none" },
  // The bar is tall now (84 px), so the open page is a real card and the edges are easy to hit.
  bar: { height: 84 },
  // position "absolute" = the page ignores normal row layout and is placed exactly by its `left` value
  // (needed because the pages overlap and slide). overflow "hidden" clips the words to the rounded shape.
  // The soft shadow makes each page look like it lies on top of the one under it.
  page: {
    position: "absolute",
    top: 0,
    bottom: 0,
    borderRadius: 18,
    overflow: "hidden",
    shadowColor: "#3A1F0B",
    shadowOpacity: 0.18,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 2 },
  },
  // The open page casts a bigger shadow: it is the one "lifted" in front.
  pageOpen: { shadowOpacity: 0.28, shadowRadius: 10, shadowOffset: { width: 0, height: 4 } },
  // Inside a closed page: the icon in the middle.
  pageInside: { flex: 1, alignItems: "center", justifyContent: "center" },
  // Inside the open page: a row (icon circle, then the words), starting on the left.
  insideOpen: { flexDirection: "row", justifyContent: "flex-start", paddingLeft: 12, paddingRight: 10, gap: 10 },
  iconBig: { width: 44, height: 44, borderRadius: 22, backgroundColor: "#FFFFFF", alignItems: "center", justifyContent: "center" },
  // flexShrink + minWidth 0 let long words get cut with "..." instead of pushing out of the page.
  words: { flexShrink: 1, minWidth: 0 },
  tag: { fontSize: 11, fontWeight: "bold", color: "rgba(255,255,255,0.85)", letterSpacing: 1 },
  name: { fontSize: 22, fontWeight: "bold", color: "#FFFFFF" },
  meaning: { fontSize: 13, color: "rgba(255,255,255,0.92)" },
});
