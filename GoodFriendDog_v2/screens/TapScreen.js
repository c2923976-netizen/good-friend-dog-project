// screens/TapScreen.js — Tab "Tap": scan (or simulate scanning) a dog tag (flowchart, Tab 2)
// The virtual tag answers like the server will in W7: { id, interactionId } (data/tagSimulator.js).
//
// HOW YOU GET HERE: the "Tap" tab in the bottom bar (its first screen, "TapHome").
// DATA: calls scanNearbyTag() on the virtual tag, which picks a nearby dog, records the meeting
// (puzzle piece, chat note, notification) and returns { id, interactionId }. Reads FRIENDS for the
// dog's name and photo.
// KEY IDEAS:
// - State: `scan` remembers the last scan result (or null = nothing found yet).
//   The whole screen switches between "Ready" and "Found" depending on it.
// - Ternaries (a ? b : c) pick colours, text and buttons for the two situations.
// - Navigation with params: tapping the result opens DogResult with only the ids.
// - StyleSheet: a black screen in iOS dark-mode style, with a flat orange round "orb".
//
// iOS STYLE (Dec 2026, team request): this screen stays black like iOS dark mode: pure black page,
// a dark grey (#1C1C1E) grouped row for the result, white text, grey (#8E8E93) secondary text.
// The orb is a flat orange circle (no gradient, no glow).
import { useState } from "react";
import { Image, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { theme } from "../theme";
import { FRIENDS } from "../data/mock";
import { scanNearbyTag } from "../data/tagSimulator";
import PillButton from "../components/PillButton";
import { PuzzleDogs } from "../components/Brand";
// PulseRings = radar-like rings that grow and fade, over and over.
import { PulseRings } from "../components/Motion";
// buzz = make the phone vibrate (does nothing on the web).
import { buzz } from "../components/Haptics";

export default function TapScreen({ navigation }) {
  // null: ready to scan; an object { id, interactionId }: a tag was found
  const [scan, setScan] = useState(null);

  // true once a tag was found.
  const found = scan !== null;
  // The found dog. Before any scan we still need a dog object, so we use the first friend
  // as a harmless placeholder (it is not shown while nothing is found).
  const dog = found ? FRIENDS.find((f) => f.id === scan.id) : FRIENDS[0];

  // LAYOUT, top to bottom:
  // 1. Large title "Tap a tag" (left aligned, like iOS).
  // 2. The orb: pulsing rings behind a flat orange circle with the two puzzle dogs.
  // 3. Status text: "Ready" or "✓ <dog name>".
  // 4. When found: a dark grouped row with the dog's photo and name (tap it to open the result).
  // 5. One button: "Scan" (when ready) or "Scan again" (when found).
  return (
    <ScrollView style={styles.screen}>
      <View style={styles.content}>
        <Text style={styles.title}>Tap a tag</Text>

        {/* The orb: radar rings + the two puzzle dogs, apart while scanning, clicking together when found */}
        {/* Every `found ? A : B` below switches between the "found" look (green rings, joined dogs)
            and the "ready" look (orange rings that pulse fast, dogs apart). The rings layer is
            placed behind the orb with position "absolute" (see ringsLayer in the styles). */}
        <View style={styles.circleArea}>
          <View style={styles.ringsLayer}>
            {/* #30D158 = iOS dark-mode green; theme.tint = the brand orange */}
            <PulseRings color={found ? "#30D158" : theme.tint} size={250} fast={!found} />
          </View>
          <View style={styles.orb}>
            <PuzzleDogs size={96} joined={found} />
          </View>
        </View>

        {/* Status line: green dog name when found, grey "Ready" otherwise */}
        <Text style={found ? styles.statusFound : styles.statusReady}>
          {found ? "✓ " + dog.name : "Ready"}
        </Text>

        {/* Result row, only when found (": null" = draw nothing otherwise).
            Like an iOS list row: while the finger is on it, the background turns a lighter grey. */}
        {found ? (
          <Pressable
            style={({ pressed }) => [styles.resultCard, pressed ? styles.resultPressed : null]}
            // Pass only the id; the interaction id comes with it (flowchart: { dogId, interactionId })
            onPress={() => {
              buzz("light"); // a small tap on the phone, like the other rows in the app
              navigation.navigate("DogResult", {
                id: dog.id,
                interactionId: scan.interactionId,
              });
            }}
            accessibilityLabel={"Open " + dog.name}
          >
            <Image source={dog.photo} style={styles.resultPhoto} />
            <View style={styles.resultInfo}>
              <Text style={styles.resultName}>{dog.name}</Text>
              <Text style={styles.resultSub}>{dog.breed}</Text>
            </View>
            <Text style={styles.arrow}>›</Text>
          </Pressable>
        ) : null}

        {/* The button. "Scan again" sets scan back to null, which returns the screen to "Ready".
            "Scan" asks the virtual tag for a nearby dog and stores the answer in state,
            which redraws the screen in its "found" look. */}
        {found ? (
          <PillButton title="Scan again" kind="outlineDark" onPress={() => setScan(null)} />
        ) : (
          <PillButton
            title="Scan"
            onPress={() => {
              setScan(scanNearbyTag());
              buzz("success"); // the puzzle dogs click together: a "success" vibration
            }}
          />
        )}
      </View>
    </ScrollView>
  );
}

// STYLES (dark screen, iOS dark-mode colours).
const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: theme.black },
  // paddingTop 50 = the same top space as the other screens' large titles.
  content: { padding: theme.space, paddingTop: 50, gap: 14 },
  // iOS large title: 34 bold, left aligned, white on black.
  title: { fontSize: 34, fontWeight: "bold", color: "#FFFFFF" },
  // A 300-high area that centres the orb. ringsLayer is "absolute" so the rings sit
  // behind the orb (overlapping it) instead of being placed above or below it.
  circleArea: { height: 300, justifyContent: "center", alignItems: "center" },
  ringsLayer: { position: "absolute" },
  // The orb: a flat orange circle (borderRadius = half of 150), no shadow.
  orb: {
    width: 150,
    height: 150,
    borderRadius: 75,
    backgroundColor: theme.tint,
    alignItems: "center",
    justifyContent: "center",
  },
  // Status text: iOS dark grey when ready, iOS dark-mode green when found.
  statusReady: { textAlign: "center", fontSize: 15, color: "#8E8E93" },
  statusFound: { textAlign: "center", fontSize: 15, fontWeight: "600", color: "#30D158" },
  // Result row: photo, name/breed (flex: 1 takes the middle space) and a "›" chevron in a row.
  // #1C1C1E = the iOS dark-mode grouped card colour; radius 12 like every iOS group.
  resultCard: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    backgroundColor: theme.darkCard,
    borderRadius: theme.radius,
    paddingVertical: 10,
    paddingHorizontal: 16,
  },
  // The highlight while pressed (iOS dark-mode row highlight).
  resultPressed: { backgroundColor: "#3A3A3C" },
  resultPhoto: { width: 52, height: 52, borderRadius: 10 },
  resultInfo: { flex: 1 },
  resultName: { fontSize: 17, fontWeight: "600", color: "#FFFFFF" },
  resultSub: { fontSize: 15, color: "#8E8E93", marginTop: 2 },
  // The iOS chevron at the end of a tappable row (dark-mode grey).
  arrow: { fontSize: 26, color: "#5A5A5E" },
});
