// components/Segmented.js — a row of choices, one is selected (tag mode, status, filter)
// Data goes down (options, selected), the event goes up (onSelect): callback props (W5S2, E3).
import { Pressable, StyleSheet, Text, View } from "react-native";
import { theme } from "../theme";

export default function Segmented({ options, selected, onSelect, dark }) {
  return (
    <View style={dark ? styles.trackDark : styles.track}>
      {options.map((option) => (
        <Pressable
          key={option.id}
          style={option.id === selected ? (dark ? styles.itemOnDark : styles.itemOn) : styles.item}
          onPress={() => onSelect(option.id)}
          accessibilityLabel={option.label}
        >
          <Text
            style={
              option.id === selected
                ? styles.labelOn
                : dark
                ? styles.labelDark
                : styles.label
            }
          >
            {option.label}
          </Text>
        </Pressable>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  track: {
    flexDirection: "row",
    backgroundColor: theme.line,
    borderRadius: 999,
    padding: 3,
    gap: 2,
  },
  trackDark: {
    flexDirection: "row",
    backgroundColor: "#2C2C2E",
    borderRadius: 999,
    padding: 3,
    gap: 2,
  },
  // flex: 1 on each child: equal parts (W4S2, E5)
  item: { flex: 1, height: 36, borderRadius: 999, justifyContent: "center", alignItems: "center" },
  itemOn: {
    flex: 1,
    height: 36,
    borderRadius: 999,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: theme.card,
  },
  itemOnDark: {
    flex: 1,
    height: 36,
    borderRadius: 999,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: "#FFFFFF",
  },
  label: { fontSize: 14, color: theme.text },
  labelDark: { fontSize: 14, color: "#F5F5F7" },
  labelOn: { fontSize: 14, fontWeight: "bold", color: theme.text },
});
