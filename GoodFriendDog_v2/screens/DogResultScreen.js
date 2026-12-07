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
  // 3. Dog name and breed.
  // 4. Dark "MET" card: puzzle dogs + blinking green light + the tag showing Friend (green).
  // 5. Peach card: "+1" puzzle piece and the Friendship Puzzle board.
  // 6. White card: owner name and vaccine date.
  // 7. Orange button to message the owner.
  return (
    <ScrollView style={styles.screen}>
      {/* Hero photo fading into the page */}
      {/* The gradient goes from see-through to the page colour and sits on top of the photo's bottom edge */}
      <View>
        <Image source={dog.photo} style={styles.hero} />
        <LinearGradient colors={["rgba(245,245,247,0)", "#F5F5F7"]} style={styles.heroFade} />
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

        {/* Dark "MET" card; it pops in 80 ms after the screen opens */}
        <PopIn delay={80} style={styles.darkCard}>
          <View style={styles.darkTop}>
            <View style={styles.ledRow}>
              {/* the two puzzle dogs, clicked together */}
              <PuzzleDogs size={34} joined />
              <Text style={styles.darkLabel}>MET</Text>
            </View>
            <BlinkLed color="#5E9450" speed={900} size={10} />
          </View>
          {/* both tags light up green: Friend */}
          <TagScreen mode="friend" />
        </PopIn>

        {/* New puzzle piece */}
        {/* tag.meets[dog.id] = how many times Lucky has met this dog = how many pieces are shown */}
        <PopIn delay={160} style={styles.funCard}>
          <Text style={styles.newPiece}>🧩 +1</Text>
          <PuzzleBoard photo={dog.photo} name={dog.name} pieces={tag.meets[dog.id]} size={44} />
        </PopIn>

        {/* White info card. `last` on the final row means "no separator line under it" */}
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
  content: { padding: theme.space, gap: 12 },
  // Back button on the left, badge on the right (space-between pushes them apart).
  topRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  // Status badges (pill shapes). badgeNormal is not used at the moment; kept for a "Normal" badge.
  badgeNormal: {
    fontSize: 13,
    fontWeight: "bold",
    color: theme.success,
    backgroundColor: theme.successBg,
    borderRadius: 999,
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  badgeLost: {
    fontSize: 13,
    fontWeight: "bold",
    color: theme.danger,
    backgroundColor: "#FFF0F0",
    borderRadius: 999,
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  // Name and breed.
  title: { fontSize: 34, fontWeight: "bold", color: theme.text },
  sub: { fontSize: 15, color: theme.muted, marginTop: 4 },
  // The dark "MET" card. (darkId, tagScreen and darkMuted are left over from an older design, not used now.)
  darkCard: { backgroundColor: theme.dark, borderRadius: theme.radius, padding: 16, gap: 10 },
  darkTop: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  darkLabel: { fontSize: 13, fontWeight: "bold", color: theme.darkMuted },
  darkId: { fontSize: 12, color: theme.darkMuted },
  tagScreen: {
    backgroundColor: theme.tagScreen,
    color: "#1C1C1E",
    borderRadius: 12,
    padding: 12,
    fontSize: 15,
  },
  ledRow: { flexDirection: "row", alignItems: "center", gap: 8 },
  darkMuted: { fontSize: 14, color: theme.darkMuted },
  // White info card, then the peach puzzle card. (match is not used now.)
  card: { backgroundColor: theme.card, borderRadius: theme.radius },
  funCard: { backgroundColor: "#FFF4E6", borderRadius: theme.radius, padding: 16, gap: 10, borderWidth: 2, borderColor: "#FFD3A1" },
  newPiece: { fontSize: 18, fontWeight: "bold", color: "#B4530F" },
  match: { fontSize: 14, color: "#7A3A0E" },
});
