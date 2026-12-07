// components/DogRow.js — one dog card (Friends list): a FurCard with photo, name and a line.
import { Image, StyleSheet, Text, View } from "react-native";
import { theme } from "../theme";
import FurCard from "./FurCard";

export default function DogRow({ photo, fur, name, sub, onPress, badge }) {
  return (
    <FurCard fur={fur || "#FFB46B"} photo={photo} onPress={onPress} accessibilityLabel={"Open " + name}>
      <View style={styles.row}>
        <View>
          <Image source={photo} style={styles.photo} />
          {badge ? <View style={styles.badgeBox}>{badge}</View> : null}
        </View>
        <View style={styles.info}>
          <Text style={styles.name}>{name}</Text>
          <Text style={styles.sub}>{sub}</Text>
        </View>
        <Text style={styles.arrow}>›</Text>
      </View>
    </FurCard>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: "row", alignItems: "center", gap: 14 },
  photo: { width: 72, height: 72, borderRadius: 16 },
  badgeBox: { position: "absolute", right: -6, bottom: -6 },
  info: { flex: 1 },
  name: { fontSize: 19, fontWeight: "bold", color: theme.text },
  sub: { fontSize: 15, color: theme.muted, marginTop: 2 },
  arrow: { fontSize: 28, color: "#AEAEB2", marginRight: 6 },
});
