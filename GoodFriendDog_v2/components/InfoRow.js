// components/InfoRow.js — one row "label ... value" inside a white list group, iOS Settings style
// last: no line under the last row. dark: colours for a black screen. onPress: makes the row tappable.
//
// WHERE IT APPEARS: inside white info groups, e.g. on a friend's page or the Lost screen
// ("Breed ........ Beagle"). Several InfoRows stacked make an iPhone-Settings-style list:
// the label in black on the left, the value in grey on the right (iOS "value" cell), 44 pt tall,
// and a hairline separator that starts at the text (indented 16 pt, like iOS).
//
// KEY IDEAS FOR A BEGINNER
// - Props (the inputs): label = the text on the left, value = the text on the right,
//   valueColor = optional colour for the value (e.g. blue for a phone number), last = true for the bottom row,
//   dark = true on a black screen, onPress = optional; the row then highlights grey when touched.
// - The component only displays what it is given; it has no state of its own.
import { Pressable, StyleSheet, Text, View } from "react-native";
import { theme } from "../theme";

export default function InfoRow({ label, value, valueColor, last, dark, onPress }) {
  // The value's colour: valueColor if given, else light grey on dark, else the iOS secondary grey.
  const color = valueColor ? valueColor : dark ? theme.darkMuted : theme.muted;
  // The row's inside. The line is drawn on the inner box, so it starts 16 pt in from the left (iOS inset).
  const inside = (
    <View style={[styles.inner, last ? null : dark ? styles.lineDark : styles.line]}>
      <Text style={dark ? styles.labelDark : styles.label}>{label}</Text>
      <Text style={[styles.value, { color: color }]} numberOfLines={1}>
        {value}
      </Text>
    </View>
  );
  // Not tappable: a plain box. Tappable: a Pressable whose background turns grey while pressed.
  if (!onPress) return <View style={styles.row}>{inside}</View>;
  return (
    <Pressable onPress={onPress} accessibilityLabel={label + " " + value} style={({ pressed }) => [styles.row, pressed ? (dark ? styles.pressedDark : styles.pressed) : null]}>
      {inside}
    </Pressable>
  );
}

// The looks. justifyContent "space-between" pushes the label to the left edge and the value to the right edge.
const styles = StyleSheet.create({
  row: { paddingLeft: 16 },
  pressed: { backgroundColor: "#D1D1D6" },
  pressedDark: { backgroundColor: "#3A3A3C" },
  inner: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", minHeight: 44, paddingRight: 16, gap: 12 },
  line: { borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: theme.separator },
  lineDark: { borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: "#38383A" },
  label: { fontSize: 17, color: theme.text },
  labelDark: { fontSize: 17, color: "#FFFFFF" },
  value: { fontSize: 17, flexShrink: 1, textAlign: "right" },
});
