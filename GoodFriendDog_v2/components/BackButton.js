// components/BackButton.js — "‹ label": goes back with navigation.goBack() (W6S1, E1)
//
// WHERE IT APPEARS: at the top left of screens you reach by tapping into something
// (a friend's page, Edit profile, the Lost screen...). It looks like the iPhone's blue "‹ Back" link.
//
// KEY IDEAS FOR A BEGINNER
// - A component is a function that returns what to draw. Other files use it like a tag: <BackButton ... />.
// - Props are its inputs. This button does not know how to go back by itself: the screen passes
//   onPress (usually () => navigation.goBack()), so the same button works on every screen.
// - Pressable = anything you can tap. Text = words on screen.
import { Pressable, StyleSheet, Text } from "react-native";
// The app's shared colours (theme.link is the iOS blue).
import { theme } from "../theme";

// Props: label = the name of the screen we go back to (e.g. "Friends"), onPress = what happens on tap,
// dark: on a black screen (Lost) the link is the brighter iOS dark-mode blue
// accessibilityLabel = what a screen reader (for blind users) says, e.g. "Back to Friends".
export default function BackButton({ label, onPress, dark }) {
  // `dark ? styles.textDark : styles.text` (a ternary) = pick the dark style if dark is true, else the normal one.
  return (
    <Pressable style={styles.button} onPress={onPress} accessibilityLabel={"Back to " + label}>
      <Text style={dark ? styles.textDark : styles.text}>‹ {label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  // 44 high: big enough to tap with a finger (W6S1, slide 28)
  button: { height: 44, justifyContent: "center", alignSelf: "flex-start" },
  text: { fontSize: 17, color: theme.link },
  textDark: { fontSize: 17, color: "#0A84FF" },
});
