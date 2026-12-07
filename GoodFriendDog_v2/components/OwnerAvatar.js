// components/OwnerAvatar.js — the owner's round picture, like iOS Contacts / Apple Account.
// If the owner has chosen a photo (Settings › account) it shows the photo; otherwise their initials
// ("Ann Lee" → "AL") on Apple's grey gradient circle (split + map + join, W3S2).
//
// WHERE IT APPEARS: everywhere the owner is shown — the account card at the top of Settings, the Account
// screen, the Owner row on My Dog and the Edit profile page. All of them read the same tag.profile.ownerPhoto,
// so changing the photo once in Settings updates every one of them at the same moment.
//
// KEY IDEAS FOR A BEGINNER
// - Props: name = the owner's full name, photo = the chosen picture (or null), size = the circle's width
//   in pixels (60 if not given).
// - LinearGradient (from expo-linear-gradient) is a View whose background fades from one colour to another.
// - Everything scales with `size`, so the same component works small or large.
import { Image, StyleSheet, Text } from "react-native";
import { LinearGradient } from "expo-linear-gradient";

export default function OwnerAvatar({ name, photo, size }) {
  // s = the size to use: the given one, or 60 by default.
  const s = size || 60;
  // A photo was chosen: show it as a circle (width = height = s, borderRadius = half of s).
  if (photo) return <Image source={photo} style={{ width: s, height: s, borderRadius: s / 2 }} accessibilityLabel={name} />;
  // Build the initials step by step (each line works on the result of the line before):
  //   (name || "?")      use "?" if there is no name
  //   .trim()            remove spaces at the start and end
  //   .split(/\s+/)      cut into words wherever there are spaces → ["Ann", "Lee"]
  //   .filter(...)       drop empty words (an empty name gives [""])
  //   .slice(0, 2)       keep at most the first two words
  //   .map(...)          turn each word into its first letter, in capitals → ["A", "L"]
  //   .join("")          glue them together → "AL"
  const initials = (name || "?")
    .trim()
    .split(/\s+/)
    .filter((word) => word !== "")
    .slice(0, 2)
    .map((word) => word[0].toUpperCase())
    .join("");
  // The letters are 40 % of the circle's size, so they always fit.
  return (
    <LinearGradient colors={["#A5A9B3", "#858A94"]} style={[styles.circle, { width: s, height: s, borderRadius: s / 2 }]}>
      <Text style={[styles.text, { fontSize: s * 0.4 }]}>{initials || "?"}</Text>
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  circle: { alignItems: "center", justifyContent: "center" },
  text: { fontWeight: "600", color: "#FFFFFF" },
});
