// components/PhotoStrip.js — a dog's photos as a small white card (My Dog, friend pages): title, count,
// the first four photos in a row (the last one shows "+n" when there are more). Tap → the gallery.
// Data down (photos), event up (onPress): callback props (W5S2, E3).
//
// KEY IDEAS FOR A BEGINNER
// - Props (the inputs):
//     photos  = an array (list) of photo objects; each has a .photo to show
//     onPress = what happens when the card is tapped (the screen opens the Gallery)
//     empty   = the text shown when there are no photos yet
//     accessibilityLabel = what a screen reader says (default "Open photos")
// - The whole card is one big button (PressScale), so tapping anywhere opens the gallery.
import { Image, StyleSheet, Text, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { theme } from "../theme";
import { PressScale } from "./Motion";

export default function PhotoStrip({ photos, onPress, empty, accessibilityLabel }) {
  // The first four photos (slice(0, 4) copies items 0..3; fewer if the list is shorter).
  const first = photos.slice(0, 4);
  // How many photos are NOT shown (for the "+n" label). 0 when there are 4 or fewer.
  const more = photos.length - first.length;
  // Top line: icon, "Photos", the count and an arrow.
  // Then a ternary: no photos → the `empty` text; otherwise a row of 4 square cells.
  // In each cell: `first[i] ? <Image/> : null` = a photo if there is one for that place;
  // `i === 3 && more > 0 ? ... : null` = on the 4th cell only, a dark layer with "+n" if there are more.
  return (
    <PressScale onPress={onPress} accessibilityLabel={accessibilityLabel || "Open photos"} scaleTo={0.98} style={styles.card}>
      <View style={styles.top}>
        <Ionicons name="images-outline" size={22} color="#E8782F" />
        <Text style={styles.title}>Photos</Text>
        <Text style={styles.count}>{photos.length}</Text>
        <Text style={styles.arrow}>›</Text>
      </View>
      {photos.length === 0 ? (
        <Text style={styles.empty}>{empty}</Text>
      ) : (
        <View style={styles.row}>
          {/* always 4 places, so the photos keep the same size */}
          {[0, 1, 2, 3].map((i) => (
            <View key={i} style={styles.cell}>
              {first[i] ? <Image source={first[i].photo} style={styles.photo} /> : null}
              {i === 3 && more > 0 ? (
                <View style={styles.more}>
                  <Text style={styles.moreText}>+{more}</Text>
                </View>
              ) : null}
            </View>
          ))}
        </View>
      )}
    </PressScale>
  );
}

// The looks (StyleSheet.create works like CSS). theme.* are the app's shared colours and sizes.
const styles = StyleSheet.create({
  card: { backgroundColor: theme.card, borderRadius: theme.radius, padding: 14, gap: 10 },
  top: { flexDirection: "row", alignItems: "center", gap: 10, paddingHorizontal: 2 },
  title: { flex: 1, fontSize: 17, fontWeight: "600", color: theme.text },
  count: { fontSize: 17, color: "#8E8E93" },
  arrow: { fontSize: 28, color: "#AEAEB2", marginTop: -4 },
  row: { flexDirection: "row", gap: 6 },
  // flex 1 = the 4 cells share the width equally; aspectRatio 1 = each is as tall as it is wide (square).
  cell: { flex: 1, aspectRatio: 1, borderRadius: 12, overflow: "hidden", backgroundColor: "#F2F2F7" },
  photo: { width: "100%", height: "100%" },
  // The see-through black layer over the 4th photo (all four edges at 0 = cover the whole cell).
  more: { position: "absolute", left: 0, right: 0, top: 0, bottom: 0, backgroundColor: "rgba(0,0,0,0.45)", alignItems: "center", justifyContent: "center" },
  moreText: { fontSize: 20, fontWeight: "bold", color: "#FFFFFF" },
  empty: { fontSize: 15, color: theme.muted, paddingHorizontal: 2, paddingBottom: 4 },
});
