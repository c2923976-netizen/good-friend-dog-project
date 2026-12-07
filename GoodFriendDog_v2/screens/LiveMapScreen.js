// screens/LiveMapScreen.js — My Dog › Live map (phone app version)
// The real map (Leaflet) runs in the web version only: LiveMapScreen.web.js.
// In the course app (APK) this screen shows the last GPS point and the friends nearby,
// using only what the slides teach.
import { useEffect, useState } from "react";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { theme } from "../theme";
import { FRIENDS } from "../data/mock";
import { getTag, onTagChange, moveDog, FRIEND_SPOTS, activeDog } from "../data/tagSimulator";
import BackButton from "../components/BackButton";
import InfoRow from "../components/InfoRow";

export default function LiveMapScreen({ navigation }) {
  const [tag, setTag] = useState(getTag());
  useEffect(() => {
    onTagChange(setTag);
  }, []);

  return (
    <ScrollView style={styles.screen}>
      <View style={styles.content}>
        <BackButton label="My Dog" onPress={() => navigation.goBack()} />
        <Text style={styles.title}>Live location</Text>

        <View style={styles.card}>
          <InfoRow label="Dog" value={activeDog(tag).name + (tag.mode === "lost" ? " · LOST" : "")} />
          <InfoRow label="Latitude" value={tag.location.lat.toFixed(4)} />
          <InfoRow label="Longitude" value={tag.location.lng.toFixed(4)} />
          <InfoRow label="Walked today" value={Math.round(tag.walkedMetres) + " m"} last />
        </View>

        <Pressable style={styles.button} onPress={() => moveDog(5)} accessibilityLabel="Next GPS point">
          <Text style={styles.buttonText}>Next GPS point</Text>
        </Pressable>

        <View style={styles.card}>
          {FRIEND_SPOTS.map((spot, i) => (
            <InfoRow
              key={spot.id}
              label={FRIENDS.find((f) => f.id === spot.id).name}
              value={spot.lat.toFixed(4) + ", " + spot.lng.toFixed(4)}
              last={i === FRIEND_SPOTS.length - 1}
            />
          ))}
        </View>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: theme.background },
  content: { padding: theme.space, paddingTop: 44, gap: 12 },
  title: { fontSize: 34, fontWeight: "bold", color: theme.text },
  sub: { fontSize: 15, color: theme.muted },
  card: { backgroundColor: theme.card, borderRadius: theme.radius },
  button: { height: 50, borderRadius: 999, backgroundColor: "#F2893B", justifyContent: "center", alignItems: "center" },
  buttonText: { color: "#3A1F0B", fontSize: 17, fontWeight: "bold" },
});
