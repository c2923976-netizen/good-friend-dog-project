// components/DogRow.js — one dog card (Friends list): a FurCard with photo, name and a line.
//
// WHERE IT APPEARS: each row of the Friends list (and other dog lists). The Friends screen draws
// one DogRow per dog, so the look is written once here and reused.
//
// KEY IDEAS FOR A BEGINNER
// - Props (the inputs):
//     photo   = the dog picture (from require(...) or a web address)
//     fur     = the dog's fur colour; the card's colour fades into it
//     name    = big text, sub = the small grey line under it (e.g. "Beagle · Anna's dog")
//     onPress = what happens on tap (the list opens that dog's page)
//     badge   = optional little thing drawn on the photo's corner (e.g. a puzzle count)
// - It wraps its content in FurCard (see FurCard.js), which draws the coloured, tappable card.
//   Whatever is placed between <FurCard> and </FurCard> is passed to it as "children".
import { Image, StyleSheet, Text, View } from "react-native";
import { theme } from "../theme";
import FurCard from "./FurCard";

export default function DogRow({ photo, fur, name, sub, onPress, badge }) {
  // `fur || "#FFB46B"` = use the dog's fur colour, or orange if it has none.
  // `badge ? <View>...</View> : null` = draw the badge only if one was given (null draws nothing).
  // The "›" at the end is the iOS-style arrow that says "tap to open".
  return (
    <FurCard fur={fur || "#FFB46B"} photo={photo} onPress={onPress} accessibilityLabel={"Open " + name}>
      <View style={styles.row}>
        <View>
          <Image source={photo} style={styles.photo} />
          {badge ? <View style={styles.badgeBox}>{badge}</View> : null}
        </View>
        <View style={styles.info}>
          <Text style={styles.name}>{name}</Text>
          <Text style={styles.sub}>{sub}</Text>
        </View>
        <Text style={styles.arrow}>›</Text>
      </View>
    </FurCard>
  );
}

// The looks. StyleSheet.create works like CSS for a web page.
const styles = StyleSheet.create({
  // photo, text and arrow side by side, centred vertically
  row: { flexDirection: "row", alignItems: "center", gap: 14 },
  photo: { width: 72, height: 72, borderRadius: 16 },
  // position "absolute" with negative right/bottom: the badge hangs over the photo's bottom-right corner
  badgeBox: { position: "absolute", right: -6, bottom: -6 },
  // flex 1 = take all the space left over, which pushes the arrow to the right edge
  info: { flex: 1 },
  name: { fontSize: 19, fontWeight: "bold", color: theme.text },
  sub: { fontSize: 15, color: theme.muted, marginTop: 2 },
  arrow: { fontSize: 28, color: "#AEAEB2", marginRight: 6 },
});
