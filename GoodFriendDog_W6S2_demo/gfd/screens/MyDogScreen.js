// screens/MyDogScreen.js - 标签 " " " "My Dog": 剖面图+健康卡+LOST按钮",
import { useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { theme } from "../theme";
import { myDog } from "../data/mock";

export default function MyDogScreen() {
  // 状态: 狗是否丢失了? 从模拟数据开始。
  // W7S1 中,按钮也会调用 Node-RED:POST/dog/{id}/丢失
  const [lost, setLost] = useState(myDog.lost);

  return (
    <View style={styles.screen}>
      {/* 丢失的横幅: 仅在丢失为真时才显示 */}
      {lost ? (
        <View style={styles.banner}>
          <Text style={styles.bannerText}>LOST MODE ON</Text>
          <Text style={styles.bannerSub}>Last seen: {myDog.lastSeen}</Text>
        </View>
      ) : null}

      <View style={styles.card}>
        <Text style={styles.name}>{myDog.name}</Text>
        <Text style={styles.sub}>{myDog.breed}</Text>
      </View>

      <View style={styles.card}>
        <Text style={styles.label}>HEALTH CARD</Text>
        <Text style={styles.vaccine}>
          Vaccine valid until {myDog.vaccineValidUntil}
        </Text>
      </View>

      <View style={styles.card}>
        <Text style={styles.label}>OWNER</Text>
        <Text style={styles.value}>{myDog.ownerName}</Text>
        <Text style={styles.value}>{myDog.ownerPhone}</Text>
      </View>

      <Pressable
        style={[styles.button, lost ? styles.buttonFound : styles.buttonLost]}
        onPress={() => setLost(!lost)}
        accessibilityLabel={lost ? "Mark dog as found" : "Mark dog as lost"}
      >
        <Text style={styles.buttonText}>
          {lost ? "MY DOG IS FOUND" : "DOG IS LOST"}
        </Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: theme.background, padding: theme.space },
  banner: {
    backgroundColor: theme.danger,
    borderRadius: theme.radius,
    padding: theme.space,
    marginBottom: 12,
  },
  bannerText: { color: "#FFFFFF", fontWeight: "bold", fontSize: 18 },
  bannerSub: { color: "#FFFFFF", marginTop: 4 },
  card: {
    backgroundColor: theme.card,
    borderRadius: theme.radius,
    padding: theme.space,
    marginBottom: 12,
  },
  name: { fontSize: 28, fontWeight: "bold", color: theme.primary },
  sub: { color: theme.muted, marginTop: 4 },
  label: { color: theme.muted, fontSize: 12, marginBottom: 6 },
  vaccine: { color: theme.success, fontWeight: "bold", fontSize: 16 },
  value: { color: theme.text, fontSize: 16 },
  button: {
    marginTop: "auto", // 将按钮按到底部
    borderRadius: theme.radius,
    padding: theme.space,
    alignItems: "center",
  },
  buttonLost: { backgroundColor: theme.danger },
  buttonFound: { backgroundColor: theme.success },
  buttonText: { color: "#FFFFFF", fontWeight: "bold", fontSize: 16 },
});
