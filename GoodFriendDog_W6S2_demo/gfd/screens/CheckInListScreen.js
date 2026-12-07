// screens/CheckInListScreen.js — Tab "Check-ins", first screen of the stack
import { FlatList, Pressable, StyleSheet, Text, View } from "react-native";
import { theme } from "../theme";
import { CHECKINS } from "../data/mock";

export default function CheckInListScreen({ navigation }) {
  if (CHECKINS.length === 0) {
    return (
      <View style={styles.screen}>
        <Text style={styles.empty}>
          No check-ins yet. Tap the tag at a walk or at the vet.
        </Text>
      </View>
    );
  }

  return (
    <View style={styles.screen}>
      <FlatList
        data={CHECKINS}
        keyExtractor={(item) => String(item.id)}
        renderItem={({ item }) => (
          <Pressable
            style={styles.row}
            onPress={() => navigation.navigate("CheckInDetail", { id: item.id })}
            accessibilityLabel={"Open check-in at " + item.place}
          >
            {/* Icon by type: ternary (W4S1) */}
            <Text style={styles.icon}>{item.type === "walk" ? "🐾" : "🏥"}</Text>
            <View style={styles.info}>
              <Text style={styles.place}>{item.place}</Text>
              <Text style={styles.time}>{item.time}</Text>
            </View>
          </Pressable>
        )}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: theme.background, padding: theme.space },
  empty: { color: theme.muted, fontSize: 16, textAlign: "center", marginTop: 40 },
  row: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: theme.card,
    borderRadius: theme.radius,
    padding: theme.space,
    marginBottom: 12,
  },
  icon: { fontSize: 28, marginRight: 12 },
  info: { flex: 1 },
  place: { fontSize: 16, fontWeight: "bold", color: theme.primary },
  time: { color: theme.muted, marginTop: 4 },
});
