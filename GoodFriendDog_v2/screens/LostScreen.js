// screens/LostScreen.js — My Dog › Lost mode (black screen)
//
// WHAT IT SHOWS: the "my dog is lost" page: a blinking LOST badge, the dog's running photo with a
// red radar pulse, where it was last seen, who was alerted, the latest stranger tap, and buttons.
// HOW YOU GET HERE: My Dog › switch Normal / Lost to "Lost". That marks the dog lost and calls
// navigation.navigate("Lost"), which pushes this screen on the My Dog stack.
// DATA: reads the active dog and tag.lostTaps (stranger taps) from the virtual tag, and FRIENDS
// (who gets the alert). Changes: someoneTapsLostTag() (demo button) and markFound() (Found button).
// KEY IDEAS:
// - State + useEffect: a live copy of the tag, so a new stranger tap appears right away.
// - map + join: turn the list of friends into one line of names.
// - Ternary: show "—" when nobody has tapped yet.
// - Navigation: goBack() to My Dog, navigate("LiveMap") to see the map.
// - StyleSheet: a black screen with red accents.
import { useEffect, useState } from "react";
import { Image, ScrollView, StyleSheet, Text, View } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
// BlinkLed = blinking light; PopIn = pop into view; PulseRings = radar rings.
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
  // map turns each friend object into just its name; join glues them: "Bella, Rex, Milo".
  const alerted = FRIENDS.map((f) => f.name).join(", ");
  // The list of stranger taps; the newest one is first (taps[0]).
  const taps = tag.lostTaps;

  // LAYOUT, top to bottom:
  // 1. Top row: "< My Dog" back button, empty space, blinking red light + "LOST".
  // 2. Big title "Find <dog name>".
  // 3. The dog's photo with red rings pulsing behind it and a red fade at the bottom.
  // 4. Dark card: Last seen / Alerted / Taps.
  // 5. Buttons: Map, Demo stranger tap, Found.
  return (
    <ScrollView style={styles.screen}>
      <View style={styles.content}>
        {/* Back to My Dog: the dog stays Lost (the switch there says so) until Found */}
        <View style={styles.badgeRow}>
          <BackButton label="My Dog" onPress={() => navigation.goBack()} dark />
          {/* An empty box with flex: 1 = a spring that pushes the LOST badge to the right edge */}
          <View style={styles.flex} />
          <BlinkLed color="#FF3B30" speed={500} size={10} />
          <Text style={styles.badge}>LOST</Text>
        </View>
        <PopIn>
          <Text style={styles.title}>Find {activeDog(tag).name}</Text>
        </PopIn>

        {/* The photo with a red radar pulse behind it */}
        {/* activeDog(tag) = the dog currently chosen; photoRunning is a photo of it running */}
        <View style={styles.photoArea}>
          <View style={styles.ringsLayer}>
            <PulseRings color="#FF3B30" size={300} fast />
          </View>
          <Image source={activeDog(tag).photoRunning} style={styles.photo} />
          <LinearGradient colors={["rgba(0,0,0,0)", "rgba(120,0,10,0.55)"]} style={styles.photoFade} />
        </View>

        {/* Dark info card. Taps: "—" if nobody tapped yet, else the newest tap's place and time */}
        <View style={styles.listCard}>
          <InfoRow label="Last seen" value={activeDog(tag).lastSeen} dark />
          <InfoRow label="Alerted" value={alerted} dark />
          <InfoRow label="Taps" value={taps.length === 0 ? "—" : taps[0].place + ", " + taps[0].time} dark last />
        </View>

        {/* Where is he? The live map shows the last position and the taps */}
        <PillButton title="Map" kind="outlineDark" onPress={() => navigation.navigate("LiveMap")} />

        {/* Demo without hardware: pretend a stranger taps the tag */}
        {/* The button text also shows how many taps there have been so far */}
        <PillButton title={"Demo: stranger tap (" + taps.length + ")"} kind="outlineDark" onPress={someoneTapsLostTag} />

        {/* Found: the tag goes back to normal, back to My Dog */}
        {/* Two steps in one press: tell the tag the dog is found, then close this screen */}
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

// STYLES (black screen, red accents).
const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: theme.black },
  content: { padding: theme.space, paddingTop: 44, gap: 12 },
  // Top row with the back button and the LOST badge.
  badgeRow: { flexDirection: "row", alignItems: "center", gap: 10 },
  flex: { flex: 1 },
  badge: { fontSize: 13, fontWeight: "bold", color: "#FF6961" },
  title: { fontSize: 34, fontWeight: "bold", color: "#F5F5F7" },
  // Photo area: rings layer is "absolute" so it sits behind the photo, centred.
  // rgba(...) colours have a 4th number = see-through amount (0 = invisible, 1 = solid).
  photoArea: { height: 190, justifyContent: "center", alignItems: "center" },
  ringsLayer: { position: "absolute" },
  photo: { width: "100%", height: 190, borderRadius: theme.radiusLarge, borderWidth: 2, borderColor: "rgba(255,59,48,0.6)" },
  photoFade: { position: "absolute", left: 0, right: 0, bottom: 0, height: 90, borderBottomLeftRadius: theme.radiusLarge, borderBottomRightRadius: theme.radiusLarge },
  // card ... muted: left over from an older layout; not used now. listCard is the dark info card.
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
