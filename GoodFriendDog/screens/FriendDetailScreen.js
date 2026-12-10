// screens/FriendDetailScreen.js - 阅读了该身份,并在一个数据源中找到了朋友
import { StyleSheet, Text, View } from "react-native";
import { theme } from "../theme";
import { FRIENDS, CHECKINS } from "../data/mock";

export default function FriendDetailScreen({ route }) {
  const friend = FRIENDS.find((f) => f.id === route.params.id);

  // 一起走:与这位朋友的入住(过滤器, W5S2)
  const walks = CHECKINS.filter((c) => c.friendId === friend.id);

  return (
    <View style={styles.screen}>
      <View style={styles.card}>
        <Text style={styles.name}>{friend.name}</Text>
        <Text style={styles.sub}>{friend.breed}</Text>
      </View>

      <View style={styles.card}>
        <Text style={styles.label}>OWNER</Text>
        <Text style={styles.value}>{friend.ownerName}</Text>
        <Text style={styles.value}>{friend.ownerPhone}</Text>
      </View>

      <View style={styles.card}>
        <Text style={styles.label}>WALKS TOGETHER</Text>
        <Text style={styles.value}>
          {walks.length === 0 ? "No walks yet." : walks.length + " walk(s)"}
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
  name: { fontSize: 28, fontWeight: "bold", color: theme.primary },
  sub: { color: theme.muted, marginTop: 4 },
  label: { color: theme.muted, fontSize: 12, marginBottom: 6 },
  value: { color: theme.text, fontSize: 16 },
});
