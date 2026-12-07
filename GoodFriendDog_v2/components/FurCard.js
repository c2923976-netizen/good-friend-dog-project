// components/FurCard.js — the dog card from the canvas design:
// white fading into the dog's fur colour, the dog's photo shining through on the right,
// a faint cartoon-dog watermark, a puzzle notch on the left edge and a soft shadow.
// With onPress it squeezes when tapped (PressScale); without it, it is a plain card.
//
// WHERE IT APPEARS: every dog row in the Friends list (through DogRow) and other dog cards.
//
// KEY IDEAS FOR A BEGINNER
// - Props (the inputs):
//     fur      = the dog's fur colour as "#RRGGBB" (the right side of the card fades into it)
//     photo    = optional dog photo, shown faintly on the right half
//     onPress  = optional; if given, the card can be tapped
//     accessibilityLabel = what a screen reader says for the card
//     children = whatever the parent puts between <FurCard> and </FurCard> (the card's content)
//     style    = optional extra style for the content area
// - Layers: several things are drawn on top of each other with position "absolute":
//   photo (bottom) → white-to-fur gradient → watermark dog → notch → the real content (top).
import { Image, StyleSheet, View } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { PressScale } from "./Motion";
import { GhostDog } from "./Brand";
import { theme } from "../theme";

export default function FurCard({ fur, photo, onPress, accessibilityLabel, children, style }) {
  // `body` is the card's inside, saved in a variable so we can wrap it in two different ways below.
  // The gradient goes left → right (start x 0, end x 1): solid white for the first 38 %, then fading,
  // and ending in the fur colour at 55 % strength. StyleSheet.absoluteFill = cover the whole card.
  // pointerEvents "none" on the watermark = taps go straight through it.
  const body = (
    <View style={styles.clip}>
      {/* the photo backdrop on the right */}
      {photo ? <Image source={photo} style={styles.backdrop} /> : null}
      {/* white → fur colour, over the photo */}
      <LinearGradient
        colors={["#FFFFFF", "#FFFFFF", "rgba(255,255,255,0.88)", hexToRgba(fur, 0.55)]}
        locations={[0, 0.38, 0.6, 1]}
        start={{ x: 0, y: 0.5 }}
        end={{ x: 1, y: 0.5 }}
        style={StyleSheet.absoluteFill}
      />
      {/* watermark dog */}
      <View pointerEvents="none" style={styles.watermark}>
        <GhostDog width={110} color="rgba(0,0,0,0.05)" />
      </View>
      {/* puzzle notch */}
      <View style={styles.notch} />
      <View style={[styles.content, style]}>{children}</View>
    </View>
  );
  // No onPress: just a card with a shadow (not tappable).
  if (!onPress) return <View style={styles.shadow}>{body}</View>;
  // With onPress: the same card inside PressScale, so it squeezes to 97 % while pressed.
  return (
    <PressScale style={styles.shadow} onPress={onPress} accessibilityLabel={accessibilityLabel} scaleTo={0.97}>
      {body}
    </PressScale>
  );
}

// "#F2893B" → "rgba(242,137,59,0.55)"
// Why: the gradient needs the fur colour see-through (alpha 0..1), and "#RRGGBB" cannot say that.
// In: hex = "#RRGGBB", alpha = how solid (0 = invisible, 1 = solid). Out: an "rgba(r,g,b,a)" string.
function hexToRgba(hex, alpha) {
  // Drop the "#" and read the rest as one base-16 (hexadecimal) number.
  const n = parseInt(hex.slice(1), 16);
  // Pull out red, green and blue (each 0..255). `>> 16` shifts the bits right 16 places;
  // `& 255` keeps only the last 8 bits. This is the standard way to split a colour number.
  return "rgba(" + ((n >> 16) & 255) + "," + ((n >> 8) & 255) + "," + (n & 255) + "," + alpha + ")";
}

// The looks (StyleSheet.create works like CSS).
const styles = StyleSheet.create({
  // Outer box: rounded corners + soft brown shadow. shadow* is for iPhone/web, elevation is Android's shadow.
  shadow: {
    borderRadius: theme.radius,
    marginBottom: 12,
    shadowColor: "#50280A",
    shadowOpacity: 0.12,
    shadowRadius: 14,
    shadowOffset: { width: 0, height: 8 },
    elevation: 4,
    backgroundColor: "#FFFFFF",
  },
  // Inner box: overflow "hidden" cuts the photo and gradient to the rounded corners.
  // (It is a separate box because a shadow does not show on a box that hides its overflow.)
  clip: { borderRadius: theme.radius, overflow: "hidden", borderWidth: 1, borderColor: "rgba(255,255,255,0.8)" },
  backdrop: { position: "absolute", right: 0, top: 0, bottom: 0, width: "58%", height: "100%" },
  watermark: { position: "absolute", right: -14, bottom: -22, transform: [{ rotate: "-12deg" }] },
  // The puzzle notch: a circle the colour of the page background, half outside the left edge,
  // so it looks like a bite taken out of the card. top 50% + marginTop -10 centres it vertically.
  notch: {
    position: "absolute",
    left: -10,
    top: "50%",
    marginTop: -10,
    width: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: theme.background,
  },
  content: { padding: 12, paddingLeft: 16 },
});
