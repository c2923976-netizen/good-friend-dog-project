// screens/TapScreen.js — Tab "Tap": scan (or simulate scanning) a dog tag (flowchart, Tab 2)
// The virtual tag answers like the server will in W7: { id, interactionId } (data/tagSimulator.js).
import { useState } from "react";
import { Image, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { theme } from "../theme";
import { FRIENDS } from "../data/mock";
import { scanNearbyTag } from "../data/tagSimulator";
import PillButton from "../components/PillButton";
import { LinearGradient } from "expo-linear-gradient";
import { PuzzleDogs } from "../components/Brand";
import { PulseRings } from "../components/Motion";
import { buzz } from "../components/Haptics";

export default function TapScreen({ navigation }) {
  // null: ready to scan; an object { id, interactionId }: a tag was found
  const [scan, setScan] = useState(null);

  const found = scan !== null;
  const dog = found ? FRIENDS.find((f) => f.id === scan.id) : FRIENDS[0];

  return (
    <ScrollView style={styles.screen}>
      <View style={styles.content}>
        <Text style={styles.title}>Tap a tag</Text>

        {/* The orb: radar rings + the two puzzle dogs, apart while scanning, clicking together when found */}
        <View style={styles.circleArea}>
          <View style={styles.ringsLayer}>
            <PulseRings color={found ? "#30D158" : "#FFB46B"} size={250} fast={!found} />
          </View>
          <LinearGradient
            colors={found ? ["#FFEBD2", "#E8782F"] : ["#FFE0B8", "#F2893B"]}
            start={{ x: 0.2, y: 0.1 }}
            end={{ x: 0.9, y: 1 }}
            style={[styles.orb, { shadowColor: found ? "#30D158" : "#F2893B" }]}
          >
            <PuzzleDogs size={96} joined={found} />
          </LinearGradient>
        </View>

        <Text style={found ? styles.statusFound : styles.statusReady}>
          {found ? "✓ " + dog.name : "Ready"}
        </Text>

        {found ? (
          <Pressable
            style={styles.resultCard}
            // Pass only the id; the interaction id comes with it (flowchart: { dogId, interactionId })
            onPress={() =>
              navigation.navigate("DogResult", {
                id: dog.id,
                interactionId: scan.interactionId,
              })
            }
            accessibilityLabel={"Open " + dog.name}
          >
            <Image source={dog.photo} style={styles.resultPhoto} />
            <View style={styles.resultInfo}>
              <Text style={styles.resultName}>{dog.name}</Text>
              <Text style={styles.resultSub}>{dog.breed}</Text>
            </View>
            <Text style={styles.arrow}>›</Text>
          </Pressable>
        ) : null}

        {found ? (
          <PillButton title="Scan again" kind="outlineDark" onPress={() => setScan(null)} />
        ) : (
          <PillButton
            title="Scan"
            onPress={() => {
              setScan(scanNearbyTag());
              buzz("success"); // the puzzle dogs click together: a "success" vibration
            }}
          />
        )}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: theme.black },
  content: { padding: theme.space, paddingTop: 54, gap: 14 },
  title: { fontSize: 34, fontWeight: "bold", color: "#F5F5F7" },
  sub: { fontSize: 17, color: theme.darkMuted },
  circleArea: { height: 300, justifyContent: "center", alignItems: "center" },
  ringsLayer: { position: "absolute" },
  orb: {
    width: 150,
    height: 150,
    borderRadius: 75,
    alignItems: "center",
    justifyContent: "center",
    shadowOpacity: 0.7,
    shadowRadius: 30,
    shadowOffset: { width: 0, height: 0 },
  },
  ringBlue: {
    width: 230,
    height: 230,
    borderRadius: 115,
    borderWidth: 2,
    borderColor: "#2997FF",
    justifyContent: "center",
    alignItems: "center",
  },
  ringGreen: {
    width: 230,
    height: 230,
    borderRadius: 115,
    borderWidth: 2,
    borderColor: "#30D158",
    justifyContent: "center",
    alignItems: "center",
  },
  circleBlue: {
    width: 150,
    height: 150,
    borderRadius: 75,
    backgroundColor: theme.primary,
    justifyContent: "center",
    alignItems: "center",
  },
  circleGreen: {
    width: 150,
    height: 150,
    borderRadius: 75,
    backgroundColor: "#1F9E46",
    justifyContent: "center",
    alignItems: "center",
  },
  circleText: { fontSize: 56, color: "#FFFFFF" },
  statusReady: { textAlign: "center", fontSize: 15, color: theme.darkMuted },
  statusFound: { textAlign: "center", fontSize: 15, color: "#30D158" },
  resultCard: {
    flexDirection: "row",
    alignItems: "center",
    gap: 14,
    backgroundColor: theme.darkCard,
    borderRadius: theme.radius,
    padding: 12,
  },
  resultPhoto: { width: 56, height: 56, borderRadius: 14 },
  resultInfo: { flex: 1 },
  resultName: { fontSize: 19, fontWeight: "bold", color: "#F5F5F7" },
  resultSub: { fontSize: 13, color: theme.darkMuted, marginTop: 2 },
  arrow: { fontSize: 28, color: "#8E8E93", marginRight: 6 },
});
