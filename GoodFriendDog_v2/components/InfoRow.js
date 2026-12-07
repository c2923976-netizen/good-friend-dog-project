// components/InfoRow.js — one row "label ... value" inside a card
// last: no line under the last row. dark: colours for a black screen.
import { StyleSheet, Text, View } from "react-native";
import { theme } from "../theme";

export default function InfoRow({ label, value, valueColor, last, dark }) {
  return (
    <View style={last ? styles.rowLast : dark ? styles.rowDark : styles.row}>
      <Text style={dark ? styles.labelDark : styles.label}>{label}</Text>
      <Text style={{ fontSize: 15, color: valueColor ? valueColor : dark ? theme.darkMuted : theme.text }}>
        {value}
      </Text>
    </View>
  );
}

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
