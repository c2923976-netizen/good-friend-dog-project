// screens/DogResultScreen.js — Tap › Dog result: the other dog and the interaction
// Params: id (the dog) and interactionId (flowchart: navigate with { dogId, interactionId }).
//
// HOW YOU GET HERE: Tap tab › Scan › tap the result card. TapScreen calls
// navigation.navigate("DogResult", { id, interactionId }), which pushes this screen on the Tap stack.
// DATA: reads the dog from FRIENDS (mock data) using the id, and tag.meets (puzzle pieces per
// friend) from the virtual tag. It changes nothing itself; the scan already recorded the meeting.
// (interactionId is passed in but not shown yet; in W7 it will identify the meeting on the server.)
// KEY IDEAS:
// - Route params: only the id travels between screens; we look the dog up with FRIENDS.find.
// - State + useEffect: keep a live copy of the virtual tag (the standard pattern in this app).
// - Small reusable components (BackButton, InfoRow, PillButton...) keep this file short.
// - StyleSheet: looks at the bottom, using shared colours from theme.js.
//
// iOS STYLE (Dec 2026, team request): grey grouped page (theme.background), white groups with
// radius 12 and no shadows, a small grey UPPERCASE label like an iPhone Settings header,
// and the brand orange (theme.tint) only as the accent.
import { useEffect, useState } from "react";
import { Image, ScrollView, StyleSheet, Text, View } from "react-native";
// theme = the app's shared colours and spacing (one place to change the whole look).
import { theme } from "../theme";
import { FRIENDS } from "../data/mock";
// TagScreen draws what the physical tag shows (a blinking colour per mode).
import TagScreen from "../components/TagScreen";
import { getTag, onTagChange } from "../data/tagSimulator";
// PuzzleBoard = the Friendship Puzzle: the friend's photo in 4 pieces, one per meeting.
import PuzzleBoard from "../components/PuzzleBoard";
import BackButton from "../components/BackButton";
// InfoRow = one "label ........ value" row inside a white card.
import InfoRow from "../components/InfoRow";
import PillButton from "../components/PillButton";
// LinearGradient is used only for the photo's soft bottom fade (part of the picture, not a decoration).
import { LinearGradient } from "expo-linear-gradient";
import { PuzzleDogs } from "../components/Brand";
// BlinkLed = a small blinking light; PopIn = content that pops into view after a short delay.
import { BlinkLed, PopIn } from "../components/Motion";

export default function DogResultScreen({ route, navigation }) {
  // Find the scanned dog by the id we received in the route params.
  const dog = FRIENDS.find((f) => f.id === route.params.id);
  // true when this dog is reported lost (then a red "Lost" badge is shown).
  const lost = dog.status === "lost";

  // Puzzle pieces come from the virtual tag (this meeting already added one)
  // Standard pattern: start with the current tag, then redraw whenever the tag changes.
  const [tag, setTag] = useState(getTag());
  useEffect(() => {
    onTagChange(setTag);
  }, []);

  // LAYOUT, top to bottom:
  // 1. Big photo of the dog that fades into the grey page.
  // 2. Back button ("Tap") and, if lost, a red Lost badge.
  // 3. Dog name (large title) and breed.
  // 4. "MET" group: puzzle dogs + blinking green light + the tag showing Friend (green).
  // 5. Puzzle group: orange "+1" puzzle piece and the Friendship Puzzle board.
  // 6. White group: owner name and vaccine date.
  // 7. Orange button to message the owner.
  return (
    <ScrollView style={styles.screen}>
      {/* Hero photo fading into the page */}
      {/* The gradient goes from see-through to the page colour and sits on top of the photo's bottom edge */}
      <View>
        <Image source={dog.photo} style={styles.hero} />
        <LinearGradient colors={["rgba(242,242,247,0)", theme.background]} style={styles.heroFade} />
      </View>
      <View style={styles.content}>
        <View style={styles.topRow}>
          <BackButton label="Tap" onPress={() => navigation.goBack()} />
          {/* Ternary: show the red badge only when the dog is lost, otherwise nothing (null) */}
          {lost ? <Text style={styles.badgeLost}>● Lost</Text> : null}
        </View>

        <View>
          <Text style={styles.title}>{dog.name}</Text>
          <Text style={styles.sub}>{dog.breed}</Text>
        </View>

        {/* "MET" group; it pops in 80 ms after the screen opens */}
        <PopIn delay={80} style={styles.groupCard}>
          <View style={styles.darkTop}>
            <View style={styles.ledRow}>
              {/* the two puzzle dogs, clicked together */}
              <PuzzleDogs size={34} joined />
              <Text style={styles.groupLabel}>MET</Text>
            </View>
            <BlinkLed color="#5E9450" speed={900} size={10} />
          </View>
          {/* both tags light up green: Friend */}
          <TagScreen mode="friend" />
        </PopIn>

        {/* New puzzle piece */}
        {/* tag.meets[dog.id] = how many times Lucky has met this dog = how many pieces are shown */}
        <PopIn delay={160} style={styles.groupCard}>
          <Text style={styles.newPiece}>🧩 +1</Text>
          <PuzzleBoard photo={dog.photo} name={dog.name} pieces={tag.meets[dog.id] || 0} size={44} />
        </PopIn>

        {/* White info group. `last` on the final row means "no separator line under it" */}
        <View style={styles.card}>
          <InfoRow label="Owner" value={dog.ownerName} />
          <InfoRow label="Vaccine" value={dog.vaccineValidUntil} valueColor={theme.success} last />
        </View>

        {/* After a meeting the two owners can chat: open this dog's chat in the Messages tab */}
        {/* split(" ")[0] takes the owner's first name ("Marco Rossi" -> "Marco").
            navigate("Messages", { screen: "Chat", ... }) switches tab AND opens Chat inside it;
            initial: false keeps the chats list underneath so Back returns to it. */}
        <PillButton title={"Message " + dog.ownerName.split(" ")[0]} onPress={() => navigation.navigate("Messages", { screen: "Chat", params: { id: dog.id }, initial: false })} />
      </View>
    </ScrollView>
  );
}

// STYLES. Colours come from theme.js where possible so all screens match.
const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: theme.background },
  // Hero photo across the full width; the fade is placed on top of it with position "absolute"
  // (taken out of the normal layout and pinned to the left, right and bottom edges).
  hero: { width: "100%", height: 280 },
  heroFade: { position: "absolute", left: 0, right: 0, bottom: 0, height: 90 },
  content: { padding: theme.space, paddingBottom: 30, gap: 14 },
  // Back button on the left, badge on the right (space-between pushes them apart).
  topRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  // The red "Lost" capsule: iOS red text on a very light red background.
  badgeLost: {
    fontSize: 13,
    fontWeight: "600",
    color: theme.danger,
    backgroundColor: "#FFE5E3",
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 4,
    overflow: "hidden",
  },
  // Name (iOS large title: 34 bold) and breed (secondary grey).
  title: { fontSize: 34, fontWeight: "bold", color: theme.text },
  sub: { fontSize: 17, color: theme.muted, marginTop: 2 },
  // A white iOS group with some padding inside (used for the "MET" and the puzzle groups).
  groupCard: { backgroundColor: theme.card, borderRadius: theme.radius, padding: 16, gap: 12 },
  // Top line of the "MET" group: dogs + label on the left, blinking light on the right.
  darkTop: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  // Small grey UPPERCASE label, like an iOS section header (13 pt).
  groupLabel: { fontSize: 13, fontWeight: "600", color: theme.muted, letterSpacing: 0.5 },
  ledRow: { flexDirection: "row", alignItems: "center", gap: 8 },
  // White info group for the InfoRows (the rows bring their own padding and hairlines).
  card: { backgroundColor: theme.card, borderRadius: theme.radius, overflow: "hidden" },
  // "+1" in the brand orange: the new puzzle piece from this meeting.
  newPiece: { fontSize: 17, fontWeight: "600", color: theme.tint },
});
