// components/BackButton.js — "‹ label": goes back with navigation.goBack() (W6S1, E1)
import { Pressable, StyleSheet, Text } from "react-native";
import { theme } from "../theme";

// dark: on a black screen (Lost) the link is the brighter iOS dark-mode blue
export default function BackButton({ label, onPress, dark }) {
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
