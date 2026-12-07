// screens/TipsScreen.js — My Dog › Tips: search box + topic chips + tip cards (idea from the "Fluffies" video)
// Opened from the search bar on My Dog with { query } (the text the user typed), or with no params.
import { useState } from "react";
import { ScrollView, StyleSheet, Text, TextInput, View } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { Ionicons } from "@expo/vector-icons";
import { theme } from "../theme";
import { TIPS, TIP_TOPICS } from "../data/explore";
import BackButton from "../components/BackButton";
import { PopIn, PressScale } from "../components/Motion";

export default function TipsScreen({ route, navigation }) {
  const start = route.params && route.params.query ? route.params.query : "";
  const [search, setSearch] = useState(start);
  const [topic, setTopic] = useState("All");
  const [openId, setOpenId] = useState(0); // the tip that is open (0 = none)

  // filter by topic, then by the words typed (title, text and tags)
  const words = search.trim().toLowerCase().split(" ").filter((w) => w.length > 2);
  const shown = TIPS.filter((t) => topic === "All" || t.topic === topic).filter((t) => {
    if (words.length === 0) return true;
    const text = (t.title + " " + t.body + " " + t.tags).toLowerCase();
    return words.some((w) => text.includes(w));
  });

  return (
    <ScrollView style={styles.screen} keyboardShouldPersistTaps="handled">
      <View style={styles.content}>
        <BackButton label="My Dog" onPress={() => navigation.goBack()} />
        <Text style={styles.title}>Dog tips</Text>

        <View style={styles.searchBox}>
          <Ionicons name="search" size={18} color="#B4530F" />
          <TextInput
            value={search}
            onChangeText={setSearch}
            placeholder="How to help a lost dog?"
            placeholderTextColor="#B9A08A"
            style={styles.searchInput}
            accessibilityLabel="Search dog tips"
          />
          {search !== "" ? (
            <PressScale onPress={() => setSearch("")} accessibilityLabel="Clear search" scaleTo={0.85}>
              <Ionicons name="close-circle" size={18} color="#C7C7CC" />
            </PressScale>
          ) : null}
        </View>

        {/* Topic chips */}
        <View style={styles.chips}>
          {TIP_TOPICS.map((t) => (
            <PressScale key={t} onPress={() => setTopic(t)} scaleTo={0.9} accessibilityLabel={"Show " + t + " tips"}>
              {topic === t ? (
                <LinearGradient colors={["#FFE0B8", "#FFB56B", "#F2893B"]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.chip}>
                  <Text style={styles.chipTextOn}>{t}</Text>
                </LinearGradient>
              ) : (
                <View style={[styles.chip, styles.chipOff]}>
                  <Text style={styles.chipText}>{t}</Text>
                </View>
              )}
            </PressScale>
          ))}
        </View>

        {shown.length === 0 ? (
          <Text style={styles.empty}>No tip for "{search}". Try "walk", "vet" or "lost".</Text>
        ) : (
          shown.map((tip, i) => {
            const open = openId === tip.id;
            return (
              <PopIn key={tip.id} delay={i * 50}>
                <PressScale onPress={() => setOpenId(open ? 0 : tip.id)} scaleTo={0.98} accessibilityLabel={tip.title} style={styles.tip}>
                  <View style={styles.tipTop}>
                    <Text style={styles.topic}>{tip.topic.toUpperCase()}</Text>
                    <Ionicons name={open ? "chevron-up" : "chevron-down"} size={18} color="#AEAEB2" />
                  </View>
                  <Text style={styles.tipTitle}>{tip.title}</Text>
                  {open ? <Text style={styles.tipBody}>{tip.body}</Text> : null}
                </PressScale>
              </PopIn>
            );
          })
        )}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: theme.background },
  content: { padding: theme.space, paddingTop: 54, gap: 12, paddingBottom: 30 },
  title: { fontSize: 34, fontWeight: "bold", color: theme.text },
  searchBox: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    height: 46,
    borderRadius: 999,
    paddingHorizontal: 14,
    backgroundColor: "#FFFFFF",
    borderWidth: 2,
    borderColor: "#FFD3A1",
  },
  searchInput: { flex: 1, fontSize: 16, color: theme.text, height: 42 },
  chips: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  chip: { borderRadius: 999, paddingHorizontal: 14, height: 34, justifyContent: "center" },
  chipOff: { backgroundColor: "#FFFFFF" },
  chipText: { fontSize: 14, fontWeight: "bold", color: theme.muted },
  chipTextOn: { fontSize: 14, fontWeight: "bold", color: "#3A1F0B" },
  empty: { color: theme.muted, fontSize: 15, textAlign: "center", marginTop: 20 },
  tip: {
    backgroundColor: "#FFFFFF",
    borderRadius: theme.radius,
    padding: 16,
    gap: 6,
    shadowColor: "#50280A",
    shadowOpacity: 0.08,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 6 },
  },
  tipTop: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  topic: { fontSize: 11, fontWeight: "bold", color: "#E8782F", letterSpacing: 0.5 },
  tipTitle: { fontSize: 17, fontWeight: "bold", color: theme.text },
  tipBody: { fontSize: 15, lineHeight: 22, color: "#3A3A3C" },
});
