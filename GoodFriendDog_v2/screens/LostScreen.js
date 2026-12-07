// screens/LostScreen.js — My Dog › Lost mode (black screen)
//
// WHAT IT SHOWS: the "my dog is lost" page: a blinking LOST badge, the dog's running photo with a
// red radar pulse, where it was last seen, who was alerted, the latest stranger tap, and buttons.
// HOW YOU GET HERE: My Dog › switch Normal / Lost to "Lost". That marks the dog lost and calls
// navigation.navigate("Lost"), which pushes this screen on the My Dog stack.
// DATA: reads the active dog, tag.lostTaps (stranger taps) and that dog's friends (myFriends) from the virtual tag
// (who gets the alert). Changes: someoneTapsLostTag() (demo button) and markFound() (Found button).
// KEY IDEAS:
// - State + useEffect: a live copy of the tag, so a new stranger tap appears right away.
// - map + join: turn the list of friends into one line of names.
// - Ternary: show "—" when nobody has tapped yet.
// - Navigation: goBack() to My Dog, navigate("LiveMap") to see the map.
// - StyleSheet: a black screen with red accents.
//
// iOS STYLE (Dec 2026, team request): this screen looks like iOS dark mode: pure black page,
// dark grey (#1C1C1E) grouped card with radius 12 and hairline separators (#38383A), white text,
// grey (#8E8E93) secondary text and the dark-mode red #FF453A for the LOST accents.
import { useEffect, useState } from "react";
import { Image, ScrollView, StyleSheet, Text, View } from "react-native";
// LinearGradient = the red fade over the bottom of the photo (part of the picture).
import { LinearGradient } from "expo-linear-gradient";
// BlinkLed = blinking light; PopIn = pop into view; PulseRings = radar rings.
import { BlinkLed, PopIn, PulseRings } from "../components/Motion";
import { theme } from "../theme";
import { getTag, onTagChange, someoneTapsLostTag, markFound, activeDog, myFriends } from "../data/tagSimulator";
import InfoRow from "../components/InfoRow";
import PillButton from "../components/PillButton";
import BackButton from "../components/BackButton";

// The iOS dark-mode red (a little brighter than the light-mode red, so it reads well on black).
const DARK_RED = "#FF453A";

export default function LostScreen({ navigation }) {
  // A copy of the virtual tag: the taps of strangers arrive here (W5S1, W5S2)
  const [tag, setTag] = useState(getTag());
  useEffect(() => {
    onTagChange(setTag);
  }, []);

  // The friends who get the alert: THIS dog's friends (each dog has its own), map + join (W3S2)
  // map turns each friend object into just its name; join glues them: "Bella, Rex, Milo". No friends yet → "—".
  const alerted = myFriends(tag).map((f) => f.name).join(", ") || "—";
  // The list of stranger taps; the newest one is first (taps[0]).
  const taps = tag.lostTaps;

  // LAYOUT, top to bottom:
  // 1. Top row: "< My Dog" back button, empty space, blinking red light + "LOST".
  // 2. Big title "Find <dog name>".
  // 3. The dog's photo with red rings pulsing behind it and a red fade at the bottom.
  // 4. Dark grouped card: Last seen / Alerted / Taps.
  // 5. Buttons: Map, Demo stranger tap, Found.
  return (
    <ScrollView style={styles.screen}>
      <View style={styles.content}>
        {/* Back to My Dog: the dog stays Lost (the switch there says so) until Found */}
        <View style={styles.badgeRow}>
          <BackButton label="My Dog" onPress={() => navigation.goBack()} dark />
          {/* An empty box with flex: 1 = a spring that pushes the LOST badge to the right edge */}
          <View style={styles.flex} />
          <BlinkLed color={DARK_RED} speed={500} size={10} />
          <Text style={styles.badge}>LOST</Text>
        </View>
        <PopIn>
          <Text style={styles.title}>Find {activeDog(tag).name}</Text>
        </PopIn>

        {/* The photo with a red radar pulse behind it */}
        {/* activeDog(tag) = the dog currently chosen; photoRunning is a photo of it running */}
        <View style={styles.photoArea}>
          <View style={styles.ringsLayer}>
            <PulseRings color={DARK_RED} size={300} fast />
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

// STYLES (black screen, red accents, iOS dark-mode colours).
const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: theme.black },
  // paddingTop 50 = the same top space as the other screens.
  content: { padding: theme.space, paddingTop: 50, paddingBottom: 30, gap: 14 },
  // Top row with the back button and the LOST badge.
  badgeRow: { flexDirection: "row", alignItems: "center", gap: 8 },
  flex: { flex: 1 },
  badge: { fontSize: 13, fontWeight: "600", color: DARK_RED, letterSpacing: 0.5 },
  // iOS large title: 34 bold, white on black.
  title: { fontSize: 34, fontWeight: "bold", color: "#FFFFFF" },
  // Photo area: rings layer is "absolute" so it sits behind the photo, centred.
  // rgba(...) colours have a 4th number = see-through amount (0 = invisible, 1 = solid).
  photoArea: { height: 190, justifyContent: "center", alignItems: "center" },
  ringsLayer: { position: "absolute" },
  // The photo: rounded like an iOS card (radius 12), no border.
  photo: { width: "100%", height: 190, borderRadius: theme.radius },
  photoFade: { position: "absolute", left: 0, right: 0, bottom: 0, height: 90, borderBottomLeftRadius: theme.radius, borderBottomRightRadius: theme.radius },
  // The dark info card: iOS dark-mode grouped colour #1C1C1E (theme.darkCard), radius 12.
  // InfoRow (with `dark`) draws the white labels, grey values and the #38383A hairlines.
  listCard: { backgroundColor: theme.darkCard, borderRadius: theme.radius, overflow: "hidden" },
});
