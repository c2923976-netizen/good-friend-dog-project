// screens/TagDemoScreen.js — My Dog › Virtual tag: the pretend hardware + a guided demo
// Shows what the real tag would do (screen text, LED, sound, battery) and runs
// the app's functions step by step, so the team can demo without the device.
import { useEffect, useState } from "react";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { theme } from "../theme";
import { FRIENDS } from "../data/mock";
import {
  getTag,
  onTagChange,
  syncProfile,
  scanNearbyTag,
  checkIn,
  setMode,
  someoneTapsLostTag,
  markFound,
  setBattery,
  getMyDog,
} from "../data/tagSimulator";
import BackButton from "../components/BackButton";
import TagScreen from "../components/TagScreen";
import PillButton from "../components/PillButton";

// The guided demo: one step per function of the app.
// Each step has a title, what happens, and the function that does it.
const STEPS = [
  {
    title: "1 · Save & Sync the profile",
    explain: "The app sends Lucky's profile; the tag shows his vaccine status with a slow blue light.",
    run: () => "Result: " + syncProfile({ name: getMyDog().name, tagId: getMyDog().tagId, status: "normal" }),
  },
  {
    title: "2 · Two dogs meet",
    explain: "The phone reads a nearby tag. The server records the interaction; both tags light up green.",
    run: () => {
      const result = scanNearbyTag();
      const friend = FRIENDS.find((f) => f.id === result.id);
      return "Met " + friend.name + " · interaction " + result.interactionId;
    },
  },
  {
    title: "3 · Check in at the park",
    explain: "Tapping the tag at a walk adds a check-in. Open the Check-ins tab: it is at the top.",
    run: () => {
      checkIn("Parco Sempione", "walk");
      return "New check-in saved";
    },
  },
  {
    title: "4 · Lucky gets lost",
    explain: "The owner switches to Lost. The tag shows the lost message, flashes red and chirps.",
    run: () => {
      setMode("lost");
      return "Lost mode on · friends Mochi, Bobo, Coco alerted";
    },
  },
  {
    title: "5 · A stranger taps the lost tag",
    explain: "Someone finds Lucky and taps the tag with their phone. The owner sees where.",
    run: () => {
      someoneTapsLostTag();
      return "Tap received: see the event log";
    },
  },
  {
    title: "6 · Lucky is found",
    explain: "The owner marks Lucky as found. The tag goes back to normal.",
    run: () => {
      markFound();
      return "Back to normal";
    },
  },
  {
    title: "7 · Battery low: sync fails",
    explain: "With 5% battery the tag does not answer. The app must show the error (W6S1, error state).",
    run: () => {
      setBattery(5);
      return "Result: " + syncProfile({ name: getMyDog().name, tagId: getMyDog().tagId, status: "normal" });
    },
  },
  {
    title: "8 · Charge the tag",
    explain: "Battery full again: the next sync works.",
    run: () => {
      setBattery(100);
      return "Result: " + syncProfile({ name: getMyDog().name, tagId: getMyDog().tagId, status: "normal" });
    },
  },
];

export default function TagDemoScreen({ navigation }) {
  const [tag, setTag] = useState(getTag());
  const [step, setStep] = useState(0); // the next step to run
  const [message, setMessage] = useState("Press Run step to start the demo.");

  // When the screen appears: ask the tag to call us at every change (W5S2, E2)
  useEffect(() => {
    onTagChange(setTag);
  }, []);

  function runStep() {
    const result = STEPS[step].run();
    setMessage(result);
    setStep(step + 1 === STEPS.length ? 0 : step + 1);
  }

  const current = STEPS[step];
  const lost = tag.mode === "lost";

  return (
    <ScrollView style={styles.screen}>
      <View style={styles.content}>
        <BackButton label="My Dog" onPress={() => navigation.goBack()} />
        <Text style={styles.title}>Tag demo</Text>

        {/* The tag itself */}
        <View style={lost ? styles.deviceLost : styles.device}>
          <View style={styles.deviceTop}>
            <Text style={styles.deviceId}>{tag.tagId}</Text>
            <Text style={tag.battery < 10 ? styles.batteryLow : styles.battery}>🔋 {tag.battery}%</Text>
          </View>
          <TagScreen mode={tag.mode} height={80} />
          <View style={styles.ledRow}>
            <View style={{ width: 16, height: 16, borderRadius: 8, backgroundColor: tag.led }} />
            <Text style={styles.ledText}>{tag.ledText}</Text>
          </View>
          <Text style={styles.sound}>♪ {tag.sound}</Text>
        </View>

        {/* Guided demo */}
        <View style={styles.card}>
          <Text style={styles.cardLabel}>STEP {step + 1} / {STEPS.length}</Text>
          <Text style={styles.stepTitle}>{current.title}</Text>
         <PillButton title="Run" onPress={runStep} />
          <Text style={styles.result}>{message}</Text>
        </View>

        <PillButton title="Map" onPress={() => navigation.navigate("LiveMap")} />

        {/* Free testing: one button per function */}
        <View style={styles.card}>
          <Text style={styles.cardLabel}>ACTIONS</Text>
          <View style={styles.grid}>
            <Pressable style={styles.chip} onPress={() => setMessage("Met dog: " + scanNearbyTag().interactionId)}>
              <Text style={styles.chipText}>Meet a dog</Text>
            </Pressable>
            <Pressable style={styles.chip} onPress={() => { checkIn("Clinica Veterinaria Città Studi", "vet"); setMessage("Vet check-in saved"); }}>
              <Text style={styles.chipText}>Vet check-in</Text>
            </Pressable>
            <Pressable style={styles.chip} onPress={() => { setMode("lost"); setMessage("Lost mode on"); }}>
              <Text style={styles.chipText}>Lost mode</Text>
            </Pressable>
            <Pressable style={styles.chip} onPress={() => { someoneTapsLostTag(); setMessage("Stranger tap received"); }}>
              <Text style={styles.chipText}>Stranger taps</Text>
            </Pressable>
            <Pressable style={styles.chip} onPress={() => { markFound(); setMessage("Found"); }}>
              <Text style={styles.chipText}>Found</Text>
            </Pressable>
            <Pressable style={styles.chip} onPress={() => setBattery(tag.battery < 10 ? 100 : 5)}>
              <Text style={styles.chipText}>{tag.battery < 10 ? "Charge" : "Drain battery"}</Text>
            </Pressable>
          </View>
        </View>

        {/* What the tag reported (newest first) */}
        <View style={styles.card}>
          <Text style={styles.cardLabel}>LOG</Text>
          {/* map draws the list (a short list inside a ScrollView, so no FlatList) */}
          {tag.log.map((item) => (
            <View key={String(item.id)} style={styles.logRow}>
              <Text style={styles.logTime}>{item.time}</Text>
              <Text style={styles.logText}>{item.text}</Text>
            </View>
          ))}
        </View>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: theme.background },
  content: { padding: theme.space, paddingTop: 44, gap: 12 },
  title: { fontSize: 34, fontWeight: "bold", color: theme.text },
  sub: { fontSize: 15, color: theme.muted },
  device: { backgroundColor: "#F2893B", borderRadius: 28, padding: 18, gap: 12 },
  deviceLost: { backgroundColor: theme.danger, borderRadius: 28, padding: 18, gap: 12 },
  deviceTop: { flexDirection: "row", justifyContent: "space-between" },
  deviceId: { color: "#FFFFFF", fontWeight: "bold", fontSize: 14 },
  battery: { color: "#FFFFFF", fontSize: 14 },
  batteryLow: { color: "#FFFFFF", fontSize: 14, fontWeight: "bold", backgroundColor: "#00000055", paddingHorizontal: 6, borderRadius: 6 },
  eink: {
    backgroundColor: theme.tagScreen,
    color: "#1C1C1E",
    borderRadius: 12,
    padding: 16,
    fontSize: 16,
    fontWeight: "bold",
    textAlign: "center",
  },
  ledRow: { flexDirection: "row", alignItems: "center", gap: 10 },
  ledText: { color: "#FFFFFF", fontSize: 15, fontWeight: "bold" },
  sound: { color: "#FFFFFF", fontSize: 14 },
  card: { backgroundColor: theme.card, borderRadius: theme.radius, padding: 16, gap: 10 },
  cardLabel: { fontSize: 12, fontWeight: "bold", color: theme.muted },
  stepTitle: { fontSize: 18, fontWeight: "bold", color: theme.text },
  stepText: { fontSize: 15, color: theme.muted },
  result: { fontSize: 14, color: theme.success, textAlign: "center" },
  grid: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  chip: { backgroundColor: theme.background, borderRadius: 999, paddingHorizontal: 14, height: 40, justifyContent: "center" },
  chipText: { fontSize: 14, fontWeight: "bold", color: theme.text },
  logRow: { flexDirection: "row", gap: 10, paddingVertical: 4 },
  logTime: { fontSize: 13, color: theme.muted, width: 44 },
  logText: { flex: 1, fontSize: 13, color: theme.text },
});
