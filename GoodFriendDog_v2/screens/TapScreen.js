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
// - StyleSheet: a dark screen (black background) with an orange glowing "orb".
import { useState } from "react";
import { Image, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { theme } from "../theme";
import { FRIENDS } from "../data/mock";
import { scanNearbyTag } from "../data/tagSimulator";
import PillButton from "../components/PillButton";
import { LinearGradient } from "expo-linear-gradient";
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
  // 1. Title "Tap a tag".
  // 2. The orb: pulsing rings behind a round gradient with the two puzzle dogs.
  // 3. Status text: "Ready" or "✓ <dog name>".
  // 4. When found: a card with the dog's photo and name (tap it to open the result).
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
            <PulseRings color={found ? "#30D158" : "#FFB46B"} size={250} fast={!found} />
          </View>
          <LinearGradient
            colors={found ? ["#FFEBD2", "#E8782F"] : ["#FFE0B8", "#F2893B"]}
            start={{ x: 0.2, y: 0.1 }}
            end={{ x: 0.9, y: 1 }}
            style={[styles.orb, { shadowColor: found ? "#30D158" : "#F2893B" }]}
          >
            <PuzzleDogs size={96} joined={found} />
          </LinearGradient>
        </View>

        {/* Status line: green dog name when found, grey "Ready" otherwise */}
        <Text style={found ? styles.statusFound : styles.statusReady}>
          {found ? "✓ " + dog.name : "Ready"}
        </Text>

        {/* Result card, only when found (": null" = draw nothing otherwise) */}
        {found ? (
          <Pressable
            style={styles.resultCard}
            // Pass only the id; the interaction id comes with it (flowchart: { dogId, interactionId })
            onPress={() =>
              navigation.navigate("DogResult", {
                id: dog.id,
                interactionId: scan.interactionId,
              })
            }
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

// STYLES (dark screen).
const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: theme.black },
  content: { padding: theme.space, paddingTop: 54, gap: 14 },
  title: { fontSize: 34, fontWeight: "bold", color: "#F5F5F7" },
  // sub is not used at the moment.
  sub: { fontSize: 17, color: theme.darkMuted },
  // A 300-high area that centres the orb. ringsLayer is "absolute" so the rings sit
  // behind the orb (overlapping it) instead of being placed above or below it.
  circleArea: { height: 300, justifyContent: "center", alignItems: "center" },
  ringsLayer: { position: "absolute" },
  // The orb: a circle (borderRadius = half of 150) with a soft glow (shadow with no offset).
  // The glow colour is added in the code above (green when found, orange when ready).
  orb: {
    width: 150,
    height: 150,
    borderRadius: 75,
    alignItems: "center",
    justifyContent: "center",
    shadowOpacity: 0.7,
    shadowRadius: 30,
    shadowOffset: { width: 0, height: 0 },
  },
  // ringBlue, ringGreen, circleBlue, circleGreen and circleText are from the older design
  // (before the gradient orb and PulseRings); they are not used now.
  ringBlue: {
    width: 230,
    height: 230,
    borderRadius: 115,
    borderWidth: 2,
    borderColor: "#2997FF",
    justifyContent: "center",
    alignItems: "center",
  },
  ringGreen: {
    width: 230,
    height: 230,
    borderRadius: 115,
    borderWidth: 2,
    borderColor: "#30D158",
    justifyContent: "center",
    alignItems: "center",
  },
  circleBlue: {
    width: 150,
    height: 150,
    borderRadius: 75,
    backgroundColor: theme.primary,
    justifyContent: "center",
    alignItems: "center",
  },
  circleGreen: {
    width: 150,
    height: 150,
    borderRadius: 75,
    backgroundColor: "#1F9E46",
    justifyContent: "center",
    alignItems: "center",
  },
  circleText: { fontSize: 56, color: "#FFFFFF" },
  // Status text: grey when ready, green when found.
  statusReady: { textAlign: "center", fontSize: 15, color: theme.darkMuted },
  statusFound: { textAlign: "center", fontSize: 15, color: "#30D158" },
  // Result card: photo, name/breed (flex: 1 takes the middle space) and a "›" arrow in a row.
  resultCard: {
    flexDirection: "row",
    alignItems: "center",
    gap: 14,
    backgroundColor: theme.darkCard,
    borderRadius: theme.radius,
    padding: 12,
  },
  resultPhoto: { width: 56, height: 56, borderRadius: 14 },
  resultInfo: { flex: 1 },
  resultName: { fontSize: 19, fontWeight: "bold", color: "#F5F5F7" },
  resultSub: { fontSize: 13, color: theme.darkMuted, marginTop: 2 },
  arrow: { fontSize: 28, color: "#8E8E93", marginRight: 6 },
});
