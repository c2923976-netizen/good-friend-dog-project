// components/Segmented.js — a row of choices, one is selected (tag mode, status, filter)
// Data goes down (options, selected), the event goes up (onSelect): callback props (W5S2, E3).
//
// WHERE IT APPEARS: e.g. the Walks / Vet filter on Check-ins and other "pick one" switches.
// It looks like the iPhone's segmented control: a grey track with a white pill on the chosen option.
//
// KEY IDEAS FOR A BEGINNER
// - Props: options = a list like [{ id: "walk", label: "Walks" }, ...], selected = the id chosen now,
//   onSelect = a function we call with the tapped id, dark = colours for a black screen.
// - This component has NO state: it does not remember the choice itself. The parent screen keeps it
//   (with useState), passes it down as `selected`, and updates it when onSelect is called.
//   That way the parent always knows the current choice ("data down, events up").
import { Pressable, StyleSheet, Text, View } from "react-native";
import { theme } from "../theme";

export default function Segmented({ options, selected, onSelect, dark }) {
  // options.map(...) draws one Pressable per option; key = a unique name React needs for list items.
  // The item style is a nested ternary: chosen → (dark ? white pill : card-coloured pill), not chosen → plain.
  // The text style works the same way: chosen → bold, otherwise light (dark screen) or normal text.
  // onPress={() => onSelect(option.id)}: the arrow function waits for the tap, then tells the parent which id.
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

// The looks (StyleSheet.create works like CSS).
// track = the grey rounded background; item = one option; itemOn = the chosen option (white pill).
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
