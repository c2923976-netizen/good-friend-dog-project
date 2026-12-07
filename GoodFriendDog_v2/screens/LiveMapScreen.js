// screens/LiveMapScreen.js — My Dog › Live map (phone app version)
// The real map (Leaflet) runs in the web version only: LiveMapScreen.web.js.
// In the course app (APK) this screen shows the last GPS point and the friends nearby,
// using only what the slides teach.
//
// WHY ARE THERE TWO FILES (LiveMapScreen.js and LiveMapScreen.web.js)?
// Both are imported in App.js with the same name: "./screens/LiveMapScreen". When the app is
// built, Expo's bundler looks for a file ending in ".web.js" first IF it is building for the web.
// - In a browser: it finds LiveMapScreen.web.js and uses that (a real, moving map).
// - On iPhone / Android: there is no ".ios.js" / ".android.js", so it uses this plain ".js" file.
// We need this split because the map library (Leaflet) works with web pages only; it would crash
// in the phone app. So the phone gets this simpler screen with the same name and the same props.
//
// HOW YOU GET HERE: My Dog › "Live map" row (also from the Lost screen and the Tag demo).
// They call navigation.navigate("LiveMap").
// DATA: reads tag.location (lat/lng), tag.walkedMetres, tag.mode and the active dog from the
// virtual tag; FRIEND_SPOTS (where friends are) and FRIENDS (their names).
// Changes: moveDog(5) moves the dog as if 5 seconds of walking had passed.
// KEY IDEAS: state + useEffect (live copy of the tag), map over an array, StyleSheet.
import { useEffect, useState } from "react";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { theme } from "../theme";
import { FRIENDS } from "../data/mock";
import { getTag, onTagChange, moveDog, FRIEND_SPOTS, activeDog } from "../data/tagSimulator";
import BackButton from "../components/BackButton";
import InfoRow from "../components/InfoRow";

export default function LiveMapScreen({ navigation }) {
  // Live copy of the virtual tag: when the dog moves, the numbers on screen update.
  const [tag, setTag] = useState(getTag());
  useEffect(() => {
    onTagChange(setTag);
  }, []);

  // Only the friends of the dog on show (each dog has its own friends)
  const spots = FRIEND_SPOTS.filter((s) => (tag.meets[s.id] || 0) > 0);

  // LAYOUT, top to bottom:
  // 1. "< My Dog" back button and the "Live location" title.
  // 2. White card: dog name (+ "LOST"), latitude, longitude, metres walked today.
  // 3. Orange "Next GPS point" button (moves the dog a bit, for the demo).
  // 4. White card: each friend's name and position.
  // toFixed(4) shows a number with 4 decimals (about 10 m precision); Math.round drops decimals.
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

        {/* One row per friend spot. find looks up the friend's name by id;
            `last` is true only for the final row (no separator line under it). */}
        {spots.length === 0 ? null : (
        <View style={styles.card}>
          {spots.map((spot, i) => (
            <InfoRow
              key={spot.id}
              label={FRIENDS.find((f) => f.id === spot.id).name}
              value={spot.lat.toFixed(4) + ", " + spot.lng.toFixed(4)}
              last={i === spots.length - 1}
            />
          ))}
        </View>
        )}
      </View>
    </ScrollView>
  );
}

// STYLES.
const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: theme.background },
  content: { padding: theme.space, paddingTop: 44, gap: 12 },
  title: { fontSize: 34, fontWeight: "bold", color: theme.text },
  // sub is not used at the moment.
  sub: { fontSize: 15, color: theme.muted },
  // White rounded cards that hold the InfoRows.
  card: { backgroundColor: theme.card, borderRadius: theme.radius },
  // Orange pill button (borderRadius 999 = fully rounded ends), text centred.
  button: { height: 50, borderRadius: 14, backgroundColor: theme.tint, justifyContent: "center", alignItems: "center" }, // iOS filled button
  buttonText: { color: "#FFFFFF", fontSize: 17, fontWeight: "600" },
});
