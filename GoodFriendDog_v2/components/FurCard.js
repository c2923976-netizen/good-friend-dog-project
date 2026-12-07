// components/FurCard.js — the dog card from the canvas design:
// white fading into the dog's fur colour, the dog's photo shining through on the right,
// a faint cartoon-dog watermark, a puzzle notch on the left edge and a soft shadow.
// With onPress it squeezes when tapped (PressScale); without it, it is a plain card.
import { Image, StyleSheet, View } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { PressScale } from "./Motion";
import { GhostDog } from "./Brand";
import { theme } from "../theme";

export default function FurCard({ fur, photo, onPress, accessibilityLabel, children, style }) {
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
  if (!onPress) return <View style={styles.shadow}>{body}</View>;
  return (
    <PressScale style={styles.shadow} onPress={onPress} accessibilityLabel={accessibilityLabel} scaleTo={0.97}>
      {body}
    </PressScale>
  );
}

// "#F2893B" → "rgba(242,137,59,0.55)"
function hexToRgba(hex, alpha) {
  const n = parseInt(hex.slice(1), 16);
  return "rgba(" + ((n >> 16) & 255) + "," + ((n >> 8) & 255) + "," + (n & 255) + "," + alpha + ")";
}

const styles = StyleSheet.create({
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
  clip: { borderRadius: theme.radius, overflow: "hidden", borderWidth: 1, borderColor: "rgba(255,255,255,0.8)" },
  backdrop: { position: "absolute", right: 0, top: 0, bottom: 0, width: "58%", height: "100%" },
  watermark: { position: "absolute", right: -14, bottom: -22, transform: [{ rotate: "-12deg" }] },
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
