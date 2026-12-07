// components/FurCard.js — a white rounded card, iOS style (like a group in Apple's Settings or Health app).
// With onPress it highlights grey while touched; without it, it is a plain card.
//
// WHERE IT APPEARS: check-in rows, the "Last walk" card on a friend's page and other cards.
// It used to be a gradient "fur colour" card with a watermark and a puzzle notch. For the iOS look
// (Dec 2026, team request) it is now plain white with rounded corners and no shadow, like iOS.
// The props stay the same, so every screen that uses it keeps working.
//
// KEY IDEAS FOR A BEGINNER
// - Props (the inputs):
//     fur, photo = older props, still accepted but not drawn any more (the iOS card is plain white)
//     onPress  = optional; if given, the card can be tapped
//     accessibilityLabel = what a screen reader says for the card
//     children = whatever the parent puts between <FurCard> and </FurCard> (the card's content)
//     style    = optional extra style for the content area
// - Pressable's style can be a function of { pressed }: grey while the finger is down (iOS highlight).
import { Pressable, StyleSheet, View } from "react-native";
import { theme } from "../theme";
import { buzz } from "./Haptics";

export default function FurCard({ onPress, accessibilityLabel, children, style }) {
  // No onPress: just a white card (not tappable).
  if (!onPress) return <View style={[styles.card, style]}>{children}</View>;
  // With onPress: the same card, light grey while pressed.
  return (
    <Pressable
      onPress={() => {
        buzz("select");
        onPress();
      }}
      accessibilityLabel={accessibilityLabel}
      style={({ pressed }) => [styles.card, pressed ? styles.pressed : null, style]}
    >
      {children}
    </Pressable>
  );
}

// The looks (StyleSheet.create works like CSS).
const styles = StyleSheet.create({
  card: { backgroundColor: theme.card, borderRadius: theme.radius, padding: 12, paddingLeft: 16, marginBottom: 10 },
  pressed: { backgroundColor: "#E5E5EA" },
});
