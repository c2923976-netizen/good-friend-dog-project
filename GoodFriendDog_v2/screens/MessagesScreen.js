// screens/MessagesScreen.js — Tab "Messages": the chats with the owners of the dogs Lucky has met,
// laid out like Messenger: big title, search, a row of round avatars, then one row per chat.
// Tap a chat to open it (ChatScreen, with the friend's id). Every meeting moves that chat to the top.
//
// HOW YOU GET HERE: the "Messages" tab in the bottom bar (its first screen, "MessagesList").
// DATA: reads from the virtual tag: tag.recent (friend ids, newest meeting first), tag.chats
// (messages per friend), tag.unread (unread count per friend) and tag.lastMet. Reads FRIENDS for
// names and photos. Changes nothing here; opening a chat marks it read (in ChatScreen).
// KEY IDEAS:
// - State: `tag` (live copy of the virtual tag) and `query` (the search text).
// - map + find: turn the list of ids into a list of friend objects; filter: apply the search.
// - map again to draw the avatars and the chat rows. Ternaries show bold text / dots when unread.
// - Navigation with params: open a chat with navigate("Chat", { id }).
// - StyleSheet: a white Messenger-style look.
import { useEffect, useState } from "react";
import { Image, ScrollView, StyleSheet, Text, TextInput, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { FRIENDS } from "../data/mock";
import { getTag, onTagChange } from "../data/tagSimulator";
import { PopIn, PressScale } from "../components/Motion";

const ORANGE = "#F2893B";

// The last line of a chat, as Messenger shows it under the name
// A plain helper function (not a component): gets the last message (or nothing) and returns text.
// No message yet -> "Say hi 👋"; my message -> "You: ..."; theirs -> just the text.
function preview(message) {
  if (!message) return "Say hi 👋";
  if (message.from === "me") return "You: " + message.text;
  return message.text;
}

export default function MessagesScreen({ navigation }) {
  const [tag, setTag] = useState(getTag());
  const [query, setQuery] = useState("");
  useEffect(() => {
    onTagChange(setTag);
  }, []);

  // The dogs met, most recent meeting first (map + find, W6S1), then the search (filter, W5S2)
  // q = the search text, without outer spaces and in small letters (so "BELLA" finds "Bella").
  const q = query.trim().toLowerCase();
  // Step 1 (map): each id in tag.recent becomes the full friend object from FRIENDS.
  // Step 2 (filter): keep a friend if the search is empty, or the dog's name or the owner's
  // name contains the search text. `||` means "or".
  const friends = tag.recent
    .map((id) => FRIENDS.find((f) => f.id === id))
    .filter((f) => q === "" || f.name.toLowerCase().includes(q) || f.ownerName.toLowerCase().includes(q));

  // Small arrow function used by both the avatars and the rows: open the chat with this friend id.
  const open = (id) => navigation.navigate("Chat", { id: id });

  // LAYOUT, top to bottom:
  // 1. Big "Chats" title.
  // 2. Grey search pill.
  // 3. A sideways-scrolling row of round dog avatars (green dot = met today).
  // 4. "No chats found" if the search matches nothing.
  // 5. One row per chat: photo, owner (+ dog), last message and time, orange dot if unread.
  return (
    <ScrollView style={styles.page} contentContainerStyle={styles.screen} keyboardShouldPersistTaps="handled">
      <Text style={styles.title}>Chats</Text>

      {/* Search, like Messenger's grey pill */}
      <View style={styles.search}>
        <Ionicons name="search" size={18} color="#8E8E93" />
        <TextInput value={query} onChangeText={setQuery} placeholder="Search" placeholderTextColor="#8E8E93" style={styles.searchInput} accessibilityLabel="Search chats" />
      </View>

      {/* Round avatars of the dogs met (a green dot = met today) */}
      {/* String(...) turns the "last met" value into text so we can check if it starts with "today" */}
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.avatars}>
        {friends.map((f) => (
          <PressScale key={f.id} onPress={() => open(f.id)} accessibilityLabel={"Chat about " + f.name} scaleTo={0.9} style={styles.avatarItem}>
            <View>
              <Image source={f.photo} style={styles.avatarBig} />
              {String(tag.lastMet[f.id]).startsWith("today") ? <View style={styles.online} /> : null}
            </View>
            <Text style={styles.avatarName}>{f.name}</Text>
          </PressScale>
        ))}
      </ScrollView>

      {/* Empty state: shown only when the search leaves no chats */}
      {friends.length === 0 ? <Text style={styles.empty}>No chats found</Text> : null}

      {/* One row per chat: photo · owner · last message · time · unread dot */}
      {friends.map((f, i) => {
        // This friend's messages (empty list if none yet).
        const chat = tag.chats[f.id] || [];
        // The last message: position length - 1, because counting starts at 0.
        const last = chat[chat.length - 1];
        // true when there are unread messages -> bold text and an orange dot.
        const unread = tag.unread[f.id] > 0;
        // PopIn delay i * 50: each row appears 50 ms after the one above (a cascading effect).
        return (
          <PopIn key={f.id} delay={i * 50}>
            <PressScale onPress={() => open(f.id)} accessibilityLabel={"Open chat with " + f.ownerName} scaleTo={0.98} haptic="select" style={styles.row}>
              <Image source={f.photo} style={styles.avatar} />
              <View style={styles.flex}>
                <Text style={[styles.name, unread ? styles.bold : null]} numberOfLines={1}>
                  {f.ownerName}
                  <Text style={styles.dog}>{"  · " + f.name}</Text>
                </Text>
                <View style={styles.previewRow}>
                  <Text style={[styles.preview, unread ? styles.previewUnread : null]} numberOfLines={1}>
                    {preview(last)}
                  </Text>
                  <Text style={styles.time}>{last ? " · " + last.time : ""}</Text>
                </View>
              </View>
              {unread ? <View style={styles.dot} /> : null}
            </PressScale>
          </PopIn>
        );
      })}
    </ScrollView>
  );
}

// STYLES (Messenger-like, white).
const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: "#FFFFFF" },
  screen: { paddingTop: 54, paddingBottom: 30 },
  title: { fontSize: 30, fontWeight: "bold", color: "#000000", paddingHorizontal: 16 },
  // Search pill: icon + text box in a row. outlineStyle "none" hides the blue focus ring on the web.
  search: { flexDirection: "row", alignItems: "center", gap: 8, backgroundColor: "#F0F0F2", borderRadius: 999, marginHorizontal: 16, marginTop: 12, paddingHorizontal: 14, height: 38 },
  searchInput: { flex: 1, fontSize: 16, color: "#000000", outlineStyle: "none" },
  // Avatar row. `online` = the green dot pinned to the photo's corner with a white ring around it.
  avatars: { paddingHorizontal: 12, paddingVertical: 14, gap: 6 },
  avatarItem: { alignItems: "center", width: 72, gap: 6 },
  avatarBig: { width: 60, height: 60, borderRadius: 30 },
  online: { position: "absolute", right: 1, bottom: 1, width: 16, height: 16, borderRadius: 8, backgroundColor: "#31A24C", borderWidth: 3, borderColor: "#FFFFFF" },
  avatarName: { fontSize: 13, color: "#65676B" },
  empty: { fontSize: 16, color: "#8E8E93", textAlign: "center", marginTop: 30 },
  // Chat rows. bold / previewUnread are added on top of the normal style when unread.
  // flexShrink 1 on the preview lets it get cut with "…" while the time (flexShrink 0) always stays visible.
  row: { flexDirection: "row", alignItems: "center", gap: 12, paddingHorizontal: 16, paddingVertical: 8 },
  avatar: { width: 58, height: 58, borderRadius: 29 },
  flex: { flex: 1 },
  name: { fontSize: 17, color: "#050505", fontWeight: "500" },
  bold: { fontWeight: "bold" },
  dog: { fontSize: 14, fontWeight: "normal", color: "#8E8E93" },
  previewRow: { flexDirection: "row", marginTop: 2 },
  preview: { flexShrink: 1, fontSize: 14, color: "#65676B" },
  previewUnread: { color: "#050505", fontWeight: "bold" },
  time: { flexShrink: 0, fontSize: 14, color: "#65676B" },
  dot: { width: 12, height: 12, borderRadius: 6, backgroundColor: ORANGE },
});
