// components/InfoRow.js — one row "label ... value" inside a card
// last: no line under the last row. dark: colours for a black screen.
//
// WHERE IT APPEARS: inside white info cards, e.g. on a friend's page or the Lost screen
// ("Breed ........ Beagle"). Several InfoRows stacked make an iPhone-Settings-style list.
//
// KEY IDEAS FOR A BEGINNER
// - Props (the inputs): label = the grey text on the left, value = the text on the right,
//   valueColor = optional colour for the value (e.g. green "Synced"), last = true for the bottom row,
//   dark = true on a black screen.
// - The component only displays what it is given; it has no state of its own.
import { StyleSheet, Text, View } from "react-native";
import { theme } from "../theme";

export default function InfoRow({ label, value, valueColor, last, dark }) {
  // Chained ternaries read left to right: "if last → rowLast, otherwise if dark → rowDark, otherwise row".
  // The value's colour works the same way: valueColor if given, else light grey on dark, else normal text.
  // The value uses an inline style object { ... } because its colour changes with the props.
  return (
    <View style={last ? styles.rowLast : dark ? styles.rowDark : styles.row}>
      <Text style={dark ? styles.labelDark : styles.label}>{label}</Text>
      <Text style={{ fontSize: 15, color: valueColor ? valueColor : dark ? theme.darkMuted : theme.text }}>
        {value}
      </Text>
    </View>
  );
}

// The looks. Three row versions: normal (grey line under it), dark (dark line), and last (no line).
// justifyContent "space-between" pushes the label to the left edge and the value to the right edge.
const styles = StyleSheet.create({
  row: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    minHeight: 46,
    paddingHorizontal: 16,
    borderBottomWidth: 1,
    borderBottomColor: theme.line,
  },
  rowDark: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    minHeight: 46,
    paddingHorizontal: 16,
    borderBottomWidth: 1,
    borderBottomColor: "#2C2C2E",
  },
  rowLast: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    minHeight: 46,
    paddingHorizontal: 16,
  },
  label: { fontSize: 15, color: theme.muted },
  labelDark: { fontSize: 15, color: "#F5F5F7" },
});
