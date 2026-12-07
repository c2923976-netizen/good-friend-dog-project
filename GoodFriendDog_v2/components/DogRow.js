// components/DogRow.js — one dog row in an iOS list: round photo, name, a grey line and a "›".
//
// WHERE IT APPEARS: each row of the Friends list (and other dog lists). The Friends screen draws
// one DogRow per dog inside a white rounded group, so the look is written once here and reused.
// iOS style: like a row in Contacts or Messages — white, a thin separator line under it (indented so it
// starts after the photo, like iOS), a light grey highlight while your finger is on it.
//
// KEY IDEAS FOR A BEGINNER
// - Props (the inputs):
//     photo   = the dog picture (from require(...) or a web address)
//     name    = big text, sub = the small grey line under it (e.g. "Beagle · Anna's dog")
//     onPress = what happens on tap (the list opens that dog's page)
//     badge   = optional little thing drawn on the photo's corner (e.g. a puzzle count)
//     last    = true for the bottom row of a group (no separator line under it)
//     fur     = (older prop, still accepted) the dog's fur colour; not used in the iOS look
// - Pressable's style can be a FUNCTION: React Native calls it with { pressed } and we return a grey
//   background while the finger is down. That is the iOS "row highlight".
import { Image, Pressable, StyleSheet, Text, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { theme } from "../theme";
import { buzz } from "./Haptics";

export default function DogRow({ photo, name, sub, onPress, badge, last }) {
  // `badge ? <View>...</View> : null` = draw the badge only if one was given (null draws nothing).
  // The chevron at the end is the iOS arrow that says "tap to open".
  return (
    <Pressable
      onPress={() => {
        buzz("select");
        onPress();
      }}
      accessibilityLabel={"Open " + name}
      style={({ pressed }) => [styles.row, pressed ? styles.pressed : null]}
    >
      <View>
        <Image source={photo} style={styles.photo} />
        {badge ? <View style={styles.badgeBox}>{badge}</View> : null}
      </View>
      {/* the words + the separator line under them (iOS: the line starts where the text starts) */}
      <View style={[styles.info, last ? null : styles.line]}>
        <View style={styles.texts}>
          <Text style={styles.name} numberOfLines={1}>{name}</Text>
          <Text style={styles.sub} numberOfLines={1}>{sub}</Text>
        </View>
        <Ionicons name="chevron-forward" size={18} color={theme.chevron} />
      </View>
    </Pressable>
  );
}

// The looks. StyleSheet.create works like CSS for a web page.
const styles = StyleSheet.create({
  // photo and text side by side, centred vertically
  row: { flexDirection: "row", alignItems: "center", paddingLeft: 16, backgroundColor: theme.card },
  pressed: { backgroundColor: "#D1D1D6" },
  photo: { width: 52, height: 52, borderRadius: 26 },
  // position "absolute" with negative right/bottom: the badge hangs over the photo's bottom-right corner
  badgeBox: { position: "absolute", right: -6, bottom: -6 },
  // flex 1 = take all the space left over; the chevron sits at the right edge
  info: { flex: 1, flexDirection: "row", alignItems: "center", marginLeft: 12, paddingVertical: 10, paddingRight: 14, minHeight: 72 },
  // the hairline separator (StyleSheet.hairlineWidth = the thinnest line the screen can draw)
  line: { borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: theme.separator },
  texts: { flex: 1 },
  name: { fontSize: 17, fontWeight: "600", color: theme.text },
  sub: { fontSize: 15, color: theme.muted, marginTop: 2 },
});
