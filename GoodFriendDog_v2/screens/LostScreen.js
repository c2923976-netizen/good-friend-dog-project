// screens/LostScreen.js — My Dog › Lost mode (black screen)
import { useEffect, useState } from "react";
import { Image, ScrollView, StyleSheet, Text, View } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { BlinkLed, PopIn, PulseRings } from "../components/Motion";
import { theme } from "../theme";
import { FRIENDS } from "../data/mock";
import { getTag, onTagChange, someoneTapsLostTag, markFound, activeDog } from "../data/tagSimulator";
import InfoRow from "../components/InfoRow";
import PillButton from "../components/PillButton";
import BackButton from "../components/BackButton";

export default function LostScreen({ navigation }) {
  // A copy of the virtual tag: the taps of strangers arrive here (W5S1, W5S2)
  const [tag, setTag] = useState(getTag());
  useEffect(() => {
    onTagChange(setTag);
  }, []);

  // The friends who get the alert: map + join (W3S2)
  const alerted = FRIENDS.map((f) => f.name).join(", ");
  const taps = tag.lostTaps;

  return (
    <ScrollView style={styles.screen}>
      <View style={styles.content}>
        {/* Back to My Dog: the dog stays Lost (the switch there says so) until Found */}
        <View style={styles.badgeRow}>
          <BackButton label="My Dog" onPress={() => navigation.goBack()} dark />
          <View style={styles.flex} />
          <BlinkLed color="#FF3B30" speed={500} size={10} />
          <Text style={styles.badge}>LOST</Text>
        </View>
        <PopIn>
          <Text style={styles.title}>Find {activeDog(tag).name}</Text>
        </PopIn>

        {/* The photo with a red radar pulse behind it */}
        <View style={styles.photoArea}>
          <View style={styles.ringsLayer}>
            <PulseRings color="#FF3B30" size={300} fast />
          </View>
          <Image source={activeDog(tag).photoRunning} style={styles.photo} />
          <LinearGradient colors={["rgba(0,0,0,0)", "rgba(120,0,10,0.55)"]} style={styles.photoFade} />
        </View>

        <View style={styles.listCard}>
          <InfoRow label="Last seen" value={activeDog(tag).lastSeen} dark />
          <InfoRow label="Alerted" value={alerted} dark />
          <InfoRow label="Taps" value={taps.length === 0 ? "—" : taps[0].place + ", " + taps[0].time} dark last />
        </View>

        {/* Where is he? The live map shows the last position and the taps */}
        <PillButton title="Map" kind="outlineDark" onPress={() => navigation.navigate("LiveMap")} />

        {/* Demo without hardware: pretend a stranger taps the tag */}
        <PillButton title={"Demo: stranger tap (" + taps.length + ")"} kind="outlineDark" onPress={someoneTapsLostTag} />

        {/* Found: the tag goes back to normal, back to My Dog */}
        <PillButton
          title="Found"
          kind="light"
          onPress={() => {
            markFound();
            navigation.goBack();
          }}
        />
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: theme.black },
  content: { padding: theme.space, paddingTop: 44, gap: 12 },
  badgeRow: { flexDirection: "row", alignItems: "center", gap: 10 },
  flex: { flex: 1 },
  badge: { fontSize: 13, fontWeight: "bold", color: "#FF6961" },
  title: { fontSize: 34, fontWeight: "bold", color: "#F5F5F7" },
  photoArea: { height: 190, justifyContent: "center", alignItems: "center" },
  ringsLayer: { position: "absolute" },
  photo: { width: "100%", height: 190, borderRadius: theme.radiusLarge, borderWidth: 2, borderColor: "rgba(255,59,48,0.6)" },
  photoFade: { position: "absolute", left: 0, right: 0, bottom: 0, height: 90, borderBottomLeftRadius: theme.radiusLarge, borderBottomRightRadius: theme.radiusLarge },
  card: { backgroundColor: theme.darkCard, borderRadius: theme.radius, padding: 16, gap: 10 },
  tagScreen: {
    backgroundColor: theme.tagScreen,
    color: "#1C1C1E",
    borderRadius: 12,
    padding: 12,
    fontSize: 15,
  },
  ledRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  ledLabel: { fontSize: 15, color: "#F5F5F7" },
  ledValue: { flexDirection: "row", alignItems: "center", gap: 8 },
  muted: { fontSize: 15, color: theme.darkMuted },
  listCard: { backgroundColor: theme.darkCard, borderRadius: theme.radius },
});
