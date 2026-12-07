// components/BackButton.js — the iOS "‹ Back" link: goes back with navigation.goBack() (W6S1, E1)
//
// WHERE IT APPEARS: at the top left of screens you reach by tapping into something
// (a friend's page, Edit profile, the Lost screen...). It looks like the iPhone's blue back button:
// a chevron "‹" and the name of the screen you go back to.
//
// KEY IDEAS FOR A BEGINNER
// - A component is a function that returns what to draw. Other files use it like a tag: <BackButton ... />.
// - Props are its inputs. This button does not know how to go back by itself: the screen passes
//   onPress (usually () => navigation.goBack()), so the same button works on every screen.
// - Pressable = anything you can tap. Its style can be a function of { pressed }: iOS links fade a little
//   while your finger is on them (opacity 0.3).
import { Pressable, StyleSheet, Text } from "react-native";
import { Ionicons } from "@expo/vector-icons";
// The app's shared colours (theme.link is the iOS blue).
import { theme } from "../theme";

// Props: label = the name of the screen we go back to (e.g. "Friends"), onPress = what happens on tap,
// dark: on a black screen (Lost) the link is the brighter iOS dark-mode blue,
// light: on top of a photo the link is white.
export default function BackButton({ label, onPress, dark, light }) {
  // The colour: white on a photo, the dark-mode blue on black, the normal iOS blue otherwise.
  const color = light ? "#FFFFFF" : dark ? "#0A84FF" : theme.link;
  return (
    <Pressable
      style={({ pressed }) => [styles.button, { opacity: pressed ? 0.3 : 1 }]}
      onPress={onPress}
      accessibilityLabel={"Back to " + label}
      hitSlop={8}
    >
      <Ionicons name="chevron-back" size={26} color={color} style={styles.chevron} />
      <Text style={[styles.text, { color: color }]}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  // 44 high: big enough to tap with a finger (W6S1, slide 28). marginLeft -8: like iOS, the chevron
  // sits a little closer to the screen edge than the text below it.
  button: { height: 44, flexDirection: "row", alignItems: "center", alignSelf: "flex-start", marginLeft: -8 },
  chevron: { marginRight: -2 },
  text: { fontSize: 17 },
});
