// screens/CheckInDetailScreen.js - 一份入帐,由ID发现
import { StyleSheet, Text, View } from "react-native";
import { theme } from "../theme";
import { CHECKINS, FRIENDS } from "../data/mock";

export default function CheckInDetailScreen({ route }) {
  const checkin = CHECKINS.find((c) => c.id === route.params.id);

  // friendId =无朋友(无朋友)e.g. 兽医访问)
  const friend = FRIENDS.find((f) => f.id === checkin.friendId);

  return (
    <View style={styles.screen}>
      <View style={styles.card}>
        <Text style={styles.label}>
          {checkin.type === "walk" ? "WALK" : "VET VISIT"}
        </Text>
        <Text style={styles.place}>{checkin.place}</Text>
        <Text style={styles.time}>Checked in {checkin.time}</Text>
      </View>

      <View style={styles.card}>
        <Text style={styles.label}>WITH</Text>
        <Text style={styles.value}>
          {friend ? friend.name + " (" + friend.ownerName + ")" : "—"}
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: theme.background, padding: theme.space },
  card: {
    backgroundColor: theme.card,
    borderRadius: theme.radius,
    padding: theme.space,
    marginBottom: 12,
  },
  label: { color: theme.muted, fontSize: 12, marginBottom: 6 },
  place: { fontSize: 22, fontWeight: "bold", color: theme.primary },
  time: { color: theme.muted, marginTop: 4 },
  value: { color: theme.text, fontSize: 16 },
});
