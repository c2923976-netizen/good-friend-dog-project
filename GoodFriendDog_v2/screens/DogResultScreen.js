// screens/DogResultScreen.js — Tap › Dog result: the other dog and the interaction
// Params: id (the dog) and interactionId (flowchart: navigate with { dogId, interactionId }).
import { useEffect, useState } from "react";
import { Image, ScrollView, StyleSheet, Text, View } from "react-native";
import { theme } from "../theme";
import { FRIENDS } from "../data/mock";
import TagScreen from "../components/TagScreen";
import { getTag, onTagChange } from "../data/tagSimulator";
import PuzzleBoard from "../components/PuzzleBoard";
import BackButton from "../components/BackButton";
import InfoRow from "../components/InfoRow";
import PillButton from "../components/PillButton";
import { LinearGradient } from "expo-linear-gradient";
import { PuzzleDogs } from "../components/Brand";
import { BlinkLed, PopIn } from "../components/Motion";

export default function DogResultScreen({ route, navigation }) {
  const dog = FRIENDS.find((f) => f.id === route.params.id);
  const lost = dog.status === "lost";

  // Puzzle pieces come from the virtual tag (this meeting already added one)
  const [tag, setTag] = useState(getTag());
  useEffect(() => {
    onTagChange(setTag);
  }, []);

  return (
    <ScrollView style={styles.screen}>
      {/* Hero photo fading into the page */}
      <View>
        <Image source={dog.photo} style={styles.hero} />
        <LinearGradient colors={["rgba(245,245,247,0)", "#F5F5F7"]} style={styles.heroFade} />
      </View>
      <View style={styles.content}>
        <View style={styles.topRow}>
          <BackButton label="Tap" onPress={() => navigation.goBack()} />
          {lost ? <Text style={styles.badgeLost}>● Lost</Text> : null}
        </View>

        <View>
          <Text style={styles.title}>{dog.name}</Text>
          <Text style={styles.sub}>{dog.breed}</Text>
        </View>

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
        <PopIn delay={160} style={styles.funCard}>
          <Text style={styles.newPiece}>🧩 +1</Text>
          <PuzzleBoard photo={dog.photo} name={dog.name} pieces={tag.meets[dog.id]} size={44} />
        </PopIn>

        <View style={styles.card}>
          <InfoRow label="Owner" value={dog.ownerName} />
          <InfoRow label="Vaccine" value={dog.vaccineValidUntil} valueColor={theme.success} last />
        </View>

        {/* After a meeting the two owners can chat: open this dog's chat in the Messages tab */}
        <PillButton title={"Message " + dog.ownerName.split(" ")[0]} onPress={() => navigation.navigate("Messages", { screen: "Chat", params: { id: dog.id }, initial: false })} />
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: theme.background },
  hero: { width: "100%", height: 280 },
  heroFade: { position: "absolute", left: 0, right: 0, bottom: 0, height: 90 },
  content: { padding: theme.space, gap: 12 },
  topRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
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
  title: { fontSize: 34, fontWeight: "bold", color: theme.text },
  sub: { fontSize: 15, color: theme.muted, marginTop: 4 },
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
  card: { backgroundColor: theme.card, borderRadius: theme.radius },
  funCard: { backgroundColor: "#FFF4E6", borderRadius: theme.radius, padding: 16, gap: 10, borderWidth: 2, borderColor: "#FFD3A1" },
  newPiece: { fontSize: 18, fontWeight: "bold", color: "#B4530F" },
  match: { fontSize: 14, color: "#7A3A0E" },
});
