// components/Segmented.js — the iOS segmented control: a row of choices, one is selected (filters, status)
// Data goes down (options, selected), the event goes up (onSelect): callback props (W5S2, E3).
//
// WHERE IT APPEARS: e.g. the Walks / Vet filter on Check-ins and other "pick one" switches.
// It looks exactly like the iPhone's segmented control: a grey track (radius 9) with a white,
// slightly shadowed "thumb" on the chosen option, and thin dividers between the others.
//
// KEY IDEAS FOR A BEGINNER
// - Props: options = a list like [{ id: "walk", label: "Walks" }, ...], selected = the id chosen now,
//   onSelect = a function we call with the tapped id, dark = colours for a black screen.
// - This component has NO state: it does not remember the choice itself. The parent screen keeps it
//   (with useState), passes it down as `selected`, and updates it when onSelect is called.
//   That way the parent always knows the current choice ("data down, events up").
import { Pressable, StyleSheet, Text, View } from "react-native";
import { theme } from "../theme";
import { buzz } from "./Haptics";

export default function Segmented({ options, selected, onSelect, dark }) {
  // The position of the chosen option, used to hide the dividers next to it (iOS hides them there).
  const chosen = options.findIndex((o) => o.id === selected);
  // options.map(...) draws one Pressable per option; key = a unique name React needs for list items.
  // A divider is drawn on the left of each option except the first, and not next to the chosen one.
  return (
    <View style={dark ? styles.trackDark : styles.track}>
      {options.map((option, i) => {
        const on = option.id === selected;
        const divider = i > 0 && i !== chosen && i - 1 !== chosen;
        return (
          <Pressable
            key={option.id}
            style={[styles.item, on ? (dark ? styles.itemOnDark : styles.itemOn) : null]}
            onPress={() => {
              if (!on) buzz("select");
              onSelect(option.id);
            }}
            accessibilityLabel={option.label}
          >
            {divider ? <View style={[styles.divider, dark ? styles.dividerDark : null]} /> : null}
            <Text style={[styles.label, on ? styles.labelOn : null, dark ? (on ? styles.labelOnDark : styles.labelDark) : null]}>{option.label}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

// The looks (StyleSheet.create works like CSS).
// track = the grey rounded background; item = one option; itemOn = the chosen option (white thumb).
const styles = StyleSheet.create({
  track: { flexDirection: "row", backgroundColor: "#EEEEEF", borderRadius: 9, padding: 2 },
  trackDark: { flexDirection: "row", backgroundColor: "#2C2C2E", borderRadius: 9, padding: 2 },
  // flex: 1 on each child: equal parts (W4S2, E5)
  item: { flex: 1, height: 30, borderRadius: 7, justifyContent: "center", alignItems: "center" },
  itemOn: {
    backgroundColor: "#FFFFFF",
    shadowColor: "#000000",
    shadowOpacity: 0.12,
    shadowRadius: 4,
    shadowOffset: { width: 0, height: 2 },
    elevation: 2,
  },
  itemOnDark: { backgroundColor: "#636366" },
  divider: { position: "absolute", left: 0, top: 8, bottom: 8, width: 1, backgroundColor: "#C7C7CC" },
  dividerDark: { backgroundColor: "#48484A" },
  label: { fontSize: 13, fontWeight: "500", color: theme.text },
  labelOn: { fontWeight: "600" },
  labelDark: { color: "#FFFFFF" },
  labelOnDark: { color: "#FFFFFF", fontWeight: "600" },
});
