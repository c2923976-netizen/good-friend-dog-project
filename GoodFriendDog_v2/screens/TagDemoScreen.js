// screens/TagDemoScreen.js — My Dog › Virtual tag: the pretend hardware + a guided demo
// Shows what the real tag would do (screen text, LED, sound, battery) and runs
// the app's functions step by step, so the team can demo without the device.
//
// WHAT THIS SCREEN SHOWS
//   A back link and a "Tag demo" title, then: a drawing of the tag (ID, battery, its screen,
//   light and sound), the guided demo card (step n of 8 + Run), a Map button, a card of
//   free-test buttons (ACTIONS), and the tag's event LOG.
//
// HOW THE USER GETS HERE
//   My Dog tab › "Tag demo" button at the bottom (navigation.navigate("TagDemo")).
//   The back link calls navigation.goBack() to return to My Dog.
//
// WHAT DATA IT READS / CHANGES
//   Reads everything from the virtual tag (data/tagSimulator.js). Changes it on purpose,
//   through the tag's own functions (syncProfile, scanNearbyTag, checkIn, setMode,
//   someoneTapsLostTag, markFound, setBattery). Other screens see these changes too.
//
// KEY IDEAS (plain words)
//   - Screen component: a function that returns the layout (JSX).
//   - State (useState): the tag copy, which demo step is next, and the result message.
//   - Subscribing to the tag: onTagChange(setTag) keeps the drawing of the tag up to date.
//   - A list of steps, each with a `run` function: data and behaviour kept together.
//   - StyleSheet: the looks are in `styles` at the bottom.
//
// iOS STYLE (Dec 2026, team request): grey grouped page, small grey UPPERCASE headers above white
// groups (radius 12, no shadows), list rows 44 pt tall with hairline separators, and the brand orange
// (theme.tint) as the one accent: the tag drawing, the Run button and the tinted action capsules.

import { useEffect, useState } from "react";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { theme } from "../theme";
import { FRIENDS } from "../data/mock";
// Every function of the virtual tag that the demo uses (one per line so it is easy to read)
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
  activeDog,
} from "../data/tagSimulator";
import BackButton from "../components/BackButton";
import TagScreen from "../components/TagScreen";
import PillButton from "../components/PillButton";
// buzz = a small vibration on the phone (does nothing on the web).
import { buzz } from "../components/Haptics";

// The guided demo: one step per function of the app.
// Each step has a title, what happens, and the function that does it.
// `run` is an arrow function (() => ...): it is only called when Run is pressed. It does the
// action and RETURNS a short text, which the screen then shows as the result.
// (The `explain` texts are kept for the presenter; the card shows only the title.)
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
      // scanNearbyTag gives back { id, interactionId }; we look the friend up by id to get the name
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

// The screen itself; { navigation } comes from React Navigation
export default function TagDemoScreen({ navigation }) {
  // A copy of the virtual tag (kept fresh by onTagChange below)
  const [tag, setTag] = useState(getTag());
  const [step, setStep] = useState(0); // the next step to run
  // The text under the Run button (the result of the last action)
  const [message, setMessage] = useState("Press Run step to start the demo.");

  // When the screen appears: ask the tag to call us at every change (W5S2, E2)
  // ([] at the end = run this only once, not on every redraw)
  useEffect(() => {
    onTagChange(setTag);
  }, []);

  // Run pressed: do the current step, show its result, then move to the next step.
  // After the last step it goes back to step 0, so the demo can start over.
  function runStep() {
    const result = STEPS[step].run();
    setMessage(result);
    setStep(step + 1 === STEPS.length ? 0 : step + 1);
  }

  // The step that will run next, and whether the tag is in Lost mode (makes the device red)
  const current = STEPS[step];
  const lost = tag.mode === "lost";
  // The name of the dog chosen now (Settings › MY DOGS). The step titles say "Lucky", the first
  // demo dog; replace("Lucky", name) swaps in the real name when the title is drawn.
  const dogName = activeDog(tag).name;

  // ACTIONS: the free-test buttons, as a list of { label, run } (data and behaviour kept together, like STEPS).
  // Each `run` calls one tag function and writes a short message. { a(); b(); } in an
  // arrow function = do two things in one tap. The battery button is a toggle:
  // if the battery is low it charges to 100, otherwise it drains to 5.
  const ACTIONS = [
    { label: "Meet a dog", run: () => setMessage("Met dog: " + scanNearbyTag().interactionId) },
    { label: "Vet check-in", run: () => { checkIn("Clinica Veterinaria Città Studi", "vet"); setMessage("Vet check-in saved"); } },
    { label: "Lost mode", run: () => { setMode("lost"); setMessage("Lost mode on"); } },
    { label: "Stranger taps", run: () => { someoneTapsLostTag(); setMessage("Stranger tap received"); } },
    { label: "Found", run: () => { markFound(); setMessage("Found"); } },
    { label: tag.battery < 10 ? "Charge" : "Drain battery", run: () => setBattery(tag.battery < 10 ? 100 : 5) },
  ];

  return (
    <ScrollView style={styles.screen}>
      <View style={styles.content}>
        <BackButton label="My Dog" onPress={() => navigation.goBack()} />
        <Text style={styles.title}>Tag demo</Text>

        {/* The tag itself */}
        {/* Flat orange box (red while lost): tag ID + battery (highlighted under 10%), the tag's
            screen (TagScreen), a round dot in the LED's colour with its description, and the sound */}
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
        {/* Header "STEP 2 / 8" (step + 1 because counting starts at 0) above a white group with
            the step's title (with the chosen dog's name), Run, and the result */}
        <Text style={styles.sectionHeader}>STEP {step + 1} / {STEPS.length}</Text>
        <View style={styles.card}>
          <Text style={styles.stepTitle}>{current.title.replace("Lucky", dogName)}</Text>
          <PillButton title="Run" onPress={runStep} />
          <Text style={styles.result}>{message}</Text>
        </View>

        {/* Opens the live map, to see what the steps did (e.g. where the lost tag was tapped) */}
        <PillButton title="Map" onPress={() => navigation.navigate("LiveMap")} />

        {/* Free testing: one tinted capsule button per function (the ACTIONS list above).
            map draws one Pressable per action; key = a unique name React needs for list items.
            While the finger is on a capsule it fades to 60 % (the iOS small-button highlight). */}
        <Text style={styles.sectionHeader}>ACTIONS</Text>
        <View style={[styles.card, styles.grid]}>
          {ACTIONS.map((action) => (
            <Pressable
              key={action.label}
              style={({ pressed }) => [styles.chip, { opacity: pressed ? 0.6 : 1 }]}
              onPress={() => {
                buzz("light");
                action.run();
              }}
              accessibilityLabel={action.label}
            >
              <Text style={styles.chipText}>{action.label}</Text>
            </Pressable>
          ))}
        </View>

        {/* What the tag reported (newest first), as an iOS list: one row per event, hairline lines between */}
        <Text style={styles.sectionHeader}>LOG</Text>
        <View style={styles.listCard}>
          {/* map draws the list (a short list inside a ScrollView, so no FlatList).
              index = the row's position; the last row (index = length - 1) gets no line under it. */}
          {tag.log.map((item, index) => (
            <View key={String(item.id)} style={styles.logRow}>
              <View style={[styles.logInner, index === tag.log.length - 1 ? null : styles.line]}>
                <Text style={styles.logTime}>{item.time}</Text>
                <Text style={styles.logText}>{item.text}</Text>
              </View>
            </View>
          ))}
        </View>
      </View>
    </ScrollView>
  );
}

// The looks of this screen (used as style={styles.name} above).
const styles = StyleSheet.create({
  // Page and large title (paddingTop 50 = the same top space as the other screens)
  screen: { flex: 1, backgroundColor: theme.background },
  content: { padding: theme.space, paddingTop: 50, paddingBottom: 30, gap: 12 },
  title: { fontSize: 34, fontWeight: "bold", color: theme.text },
  // The drawing of the tag: a flat orange box (theme.tint), or red when lost. No gradient, no shadow.
  device: { backgroundColor: theme.tint, borderRadius: 24, padding: 18, gap: 12 },
  deviceLost: { backgroundColor: theme.danger, borderRadius: 24, padding: 18, gap: 12 },
  deviceTop: { flexDirection: "row", justifyContent: "space-between" },
  deviceId: { color: "#FFFFFF", fontWeight: "600", fontSize: 15 },
  battery: { color: "#FFFFFF", fontSize: 15 },
  batteryLow: { color: "#FFFFFF", fontSize: 15, fontWeight: "600", backgroundColor: "#00000055", paddingHorizontal: 6, borderRadius: 6 },
  ledRow: { flexDirection: "row", alignItems: "center", gap: 10 },
  ledText: { color: "#FFFFFF", fontSize: 15, fontWeight: "600" },
  sound: { color: "#FFFFFF", fontSize: 15 },
  // iOS section header: small grey UPPERCASE text above a group, lined up with the text inside it (16 in).
  sectionHeader: { fontSize: 13, color: theme.muted, marginTop: 10, marginBottom: -6, paddingLeft: 16 },
  // White groups: guided demo and actions (with padding inside)
  card: { backgroundColor: theme.card, borderRadius: theme.radius, padding: 16, gap: 12 },
  stepTitle: { fontSize: 17, fontWeight: "600", color: theme.text },
  result: { fontSize: 15, color: theme.success, textAlign: "center" },
  // Actions: tinted capsules (light orange background, orange text) that wrap onto new lines
  grid: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  chip: { backgroundColor: theme.tintLight, borderRadius: 999, paddingHorizontal: 14, height: 36, justifyContent: "center" },
  chipText: { fontSize: 15, fontWeight: "600", color: theme.tint },
  // The log list: a white group with no inside padding; each row brings its own (iOS list cell)
  listCard: { backgroundColor: theme.card, borderRadius: theme.radius, overflow: "hidden" },
  // Row: 16 in from the left; the hairline is drawn on the inner box so it starts at the text (iOS inset)
  logRow: { paddingLeft: 16 },
  logInner: { flexDirection: "row", alignItems: "center", gap: 10, minHeight: 44, paddingVertical: 10, paddingRight: 16 },
  line: { borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: theme.separator },
  logTime: { fontSize: 15, color: theme.muted, width: 48 },
  logText: { flex: 1, fontSize: 15, color: theme.text },
});
