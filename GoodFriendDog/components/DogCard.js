// components/DogCard.js — one reusable row: used in the Friends list
import { Pressable, StyleSheet, Text, View } from "react-native";
import { theme } from "../theme";

export default function DogCard({ name, breed, ownerName, onPress }) {
  return (
    <Pressable
      style={styles.card}
      onPress={onPress}
      accessibilityLabel={"Open " + name}
    >
      <View style={styles.avatar}>
        <Text style={styles.avatarText}>{name[0]}</Text>
      </View>
      <View style={styles.info}>
        <Text style={styles.name}>{name}</Text>
        <Text style={styles.sub}>
          {breed} · {ownerName}
        </Text>
      </View>
      <Text style={styles.arrow}>›</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: theme.card,
    borderRadius: theme.radius,
    padding: theme.space,
    marginBottom: 12,
  },
  avatar: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: theme.primary,
    justifyContent: "center",
    alignItems: "center",
    marginRight: 12,
  },
  avatarText: { color: "#FFFFFF", fontSize: 18, fontWeight: "bold" },
  info: { flex: 1 },
  name: { fontSize: 18, fontWeight: "bold", color: theme.primary },
  sub: { color: theme.muted, marginTop: 4 },
  arrow: { fontSize: 28, color: theme.muted },
});
