// screens/TipsScreen.js — My Dog › Tips: search box + topic chips + tip cards (idea from the "Fluffies" video)
// Opened from the search bar on My Dog with { query } (the text the user typed), or with no params.
//
// LOOK (iOS, Dec 2026): a grey iOS search field, a row of topic capsules you can slide sideways
// (the chosen one is filled orange with white text), and the tips as white rounded cards that
// open and close with a chevron (down = closed, up = open).
//
// HOW YOU GET HERE: My Dog › the search bar (navigate("Tips"), no params) or the daily tip card
// (navigate("Tips", { query: tip.title }), so the search box starts filled in).
// DATA: reads TIPS and TIP_TOPICS from data/explore.js (fixed lists). Changes nothing outside this screen.
// KEY IDEAS:
// - Optional route params: route.params may be missing, so we check before reading it.
// - State: `search` (text in the box), `topic` (chosen chip) and `openId` (which card is expanded).
// - filter twice (topic, then words) to build the list shown; map to draw chips and cards.
// - Ternaries: chosen chip vs normal chip, open card vs closed card, empty message vs list.
// - A horizontal ScrollView (horizontal prop) lets the chips slide left and right instead of wrapping.
// - Pressable style function: style={({ pressed }) => ...} gives the pressed look (grey card, faded chip).
// - StyleSheet: looks at the bottom.
import { useState } from "react";
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { theme } from "../theme";
import { TIPS, TIP_TOPICS } from "../data/explore";
import BackButton from "../components/BackButton";
// PopIn = the cards appear one after the other with a small fade-in (see Motion.js)
import { PopIn } from "../components/Motion";
// buzz = a short vibration on the phone (nothing on the web)
import { buzz } from "../components/Haptics";

export default function TipsScreen({ route, navigation }) {
  // The starting search text: the query param if one was passed, otherwise empty.
  // Checking `route.params &&` first avoids a crash when the screen was opened with no params.
  const start = route.params && route.params.query ? route.params.query : "";
  const [search, setSearch] = useState(start);
  const [topic, setTopic] = useState("All");
  const [openId, setOpenId] = useState(0); // the tip that is open (0 = none)

  // filter by topic, then by the words typed (title, text and tags)
  // words: split the search into single words and drop short ones (2 letters or fewer, like "a", "to").
  const words = search.trim().toLowerCase().split(" ").filter((w) => w.length > 2);
  // First filter: keep every tip when "All" is chosen, otherwise only that topic.
  // Second filter: keep a tip if ANY search word (.some) appears in its title, body or tags.
  // No words typed -> keep every tip.
  const shown = TIPS.filter((t) => topic === "All" || t.topic === topic).filter((t) => {
    if (words.length === 0) return true;
    const text = (t.title + " " + t.body + " " + t.tags).toLowerCase();
    return words.some((w) => text.includes(w));
  });

  // LAYOUT, top to bottom:
  // 1. "< My Dog" back button and the "Dog tips" title.
  // 2. Search box (with an × to clear it when it has text).
  // 3. Topic chips in a sideways-scrolling row (the chosen one is orange).
  // 4. The tip cards (tap to open / close), or a "No tip for ..." message.
  return (
    <ScrollView style={styles.screen} keyboardShouldPersistTaps="handled">
      <View style={styles.content}>
        <BackButton label="My Dog" onPress={() => navigation.goBack()} />
        <Text style={styles.title}>Dog tips</Text>

        {/* iOS search field: grey fill, magnifying glass, text box, and a clear (×) button only while there is text */}
        <View style={styles.searchBox}>
          <Ionicons name="search" size={17} color={theme.muted} />
          <TextInput
            value={search}
            onChangeText={setSearch}
            placeholder="How to help a lost dog?"
            placeholderTextColor={theme.muted}
            style={styles.searchInput}
            accessibilityLabel="Search dog tips"
          />
          {search !== "" ? (
            <Pressable onPress={() => setSearch("")} onPressIn={() => buzz("light")} accessibilityLabel="Clear search" style={({ pressed }) => ({ opacity: pressed ? 0.6 : 1 })} hitSlop={8}>
              <Ionicons name="close-circle" size={17} color={theme.muted} />
            </Pressable>
          ) : null}
        </View>

        {/* Topic chips */}
        {/* One capsule per topic in a row you can slide sideways (horizontal ScrollView).
            The chosen one (topic === t) is filled with the app's orange tint and has white text;
            the others are iOS grey with black text. showsHorizontalScrollIndicator={false} hides the scroll bar. */}
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chips} style={styles.chipScroll}>
          {TIP_TOPICS.map((t) => (
            <Pressable
              key={t}
              onPress={() => setTopic(t)}
              onPressIn={() => buzz("select")}
              accessibilityLabel={"Show " + t + " tips"}
              style={({ pressed }) => [styles.chip, topic === t ? styles.chipOn : styles.chipOff, { opacity: pressed ? 0.6 : 1 }]}
            >
              <Text style={topic === t ? styles.chipTextOn : styles.chipText}>{t}</Text>
            </Pressable>
          ))}
        </ScrollView>

        {/* Nothing found -> a helpful message; otherwise one card per tip */}
        {shown.length === 0 ? (
          <Text style={styles.empty}>No tip for "{search}". Try "walk", "vet" or "lost".</Text>
        ) : (
          shown.map((tip, i) => {
            // Is this card the open one?
            const open = openId === tip.id;
            // Tapping an open card closes it (openId back to 0); tapping a closed one opens it
            // (and closes any other, because only one id is remembered). The body text and the
            // up arrow only show when open. The card turns light grey while the finger is on it (iOS).
            return (
              <PopIn key={tip.id} delay={i * 50}>
                <Pressable
                  onPress={() => setOpenId(open ? 0 : tip.id)}
                  onPressIn={() => buzz("light")}
                  accessibilityLabel={tip.title}
                  style={({ pressed }) => [styles.tip, pressed ? styles.tipPressed : null]}
                >
                  <View style={styles.tipTop}>
                    <Text style={styles.topic}>{tip.topic.toUpperCase()}</Text>
                    <Ionicons name={open ? "chevron-up" : "chevron-down"} size={17} color={theme.chevron} />
                  </View>
                  <Text style={styles.tipTitle}>{tip.title}</Text>
                  {open ? <Text style={styles.tipBody}>{tip.body}</Text> : null}
                </Pressable>
              </PopIn>
            );
          })
        )}
      </View>
    </ScrollView>
  );
}

// STYLES.
const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: theme.background },
  content: { padding: theme.space, paddingTop: 54, gap: 12, paddingBottom: 30 },
  // Large title: 34 bold, left aligned (iOS)
  title: { fontSize: 34, fontWeight: "bold", color: theme.text },
  // iOS search field: grey fill (theme.fill), corner radius 10, 36 points tall, no border.
  searchBox: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    height: 36,
    borderRadius: 10,
    paddingHorizontal: 8,
    backgroundColor: theme.fill,
  },
  // outlineStyle "none" hides the web focus ring; height 36 fills the grey field.
  searchInput: { flex: 1, fontSize: 17, color: theme.text, height: 36, outlineStyle: "none" },
  // The sideways row of chips. The negative margin lets the row slide right up to the screen edges;
  // the padding puts the first chip back in line with the title.
  chipScroll: { marginHorizontal: -theme.space },
  chips: { flexDirection: "row", gap: 8, paddingHorizontal: theme.space },
  // Capsule: fully round ends (radius 999), 32 points tall
  chip: { borderRadius: 999, paddingHorizontal: 14, height: 32, justifyContent: "center" },
  chipOn: { backgroundColor: theme.tint }, // chosen: filled with the app's orange tint
  chipOff: { backgroundColor: theme.fill }, // not chosen: iOS grey
  chipText: { fontSize: 15, fontWeight: "500", color: theme.text },
  chipTextOn: { fontSize: 15, fontWeight: "600", color: "#FFFFFF" },
  empty: { color: theme.muted, fontSize: 15, textAlign: "center", marginTop: 20 },
  // Tip card: a white rounded group (radius 12), no shadow. tipTop = topic word left, chevron right.
  tip: {
    backgroundColor: theme.card,
    borderRadius: theme.radius,
    padding: 16,
    gap: 6,
  },
  // The grey a card turns while pressed (iOS list highlight)
  tipPressed: { backgroundColor: "#E5E5EA" },
  tipTop: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  // Topic word: small orange capitals (the app's tint)
  topic: { fontSize: 12, fontWeight: "600", color: theme.tint, letterSpacing: 0.5 },
  tipTitle: { fontSize: 17, fontWeight: "600", color: theme.text },
  tipBody: { fontSize: 15, lineHeight: 21, color: "#3C3C43" },
});
