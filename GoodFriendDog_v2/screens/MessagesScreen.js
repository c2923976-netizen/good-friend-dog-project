// screens/MessagesScreen.js — Tab "Messages": the chats with the owners of the dogs Lucky has met,
// laid out like Messenger: big title, search, a row of round avatars, then one row per chat.
// Tap a chat to open it (ChatScreen, with the friend's id). Every meeting moves that chat to the top.
import { useEffect, useState } from "react";
import { Image, ScrollView, StyleSheet, Text, TextInput, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { FRIENDS } from "../data/mock";
import { getTag, onTagChange } from "../data/tagSimulator";
import { PopIn, PressScale } from "../components/Motion";

const ORANGE = "#F2893B";

// The last line of a chat, as Messenger shows it under the name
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
  const q = query.trim().toLowerCase();
  const friends = tag.recent
    .map((id) => FRIENDS.find((f) => f.id === id))
    .filter((f) => q === "" || f.name.toLowerCase().includes(q) || f.ownerName.toLowerCase().includes(q));

  const open = (id) => navigation.navigate("Chat", { id: id });

  return (
    <ScrollView style={styles.page} contentContainerStyle={styles.screen} keyboardShouldPersistTaps="handled">
      <Text style={styles.title}>Chats</Text>

      {/* Search, like Messenger's grey pill */}
      <View style={styles.search}>
        <Ionicons name="search" size={18} color="#8E8E93" />
        <TextInput value={query} onChangeText={setQuery} placeholder="Search" placeholderTextColor="#8E8E93" style={styles.searchInput} accessibilityLabel="Search chats" />
      </View>

      {/* Round avatars of the dogs met (a green dot = met today) */}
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

      {friends.length === 0 ? <Text style={styles.empty}>No chats found</Text> : null}

      {/* One row per chat: photo · owner · last message · time · unread dot */}
      {friends.map((f, i) => {
        const chat = tag.chats[f.id] || [];
        const last = chat[chat.length - 1];
        const unread = tag.unread[f.id] > 0;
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

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: "#FFFFFF" },
  screen: { paddingTop: 54, paddingBottom: 30 },
  title: { fontSize: 30, fontWeight: "bold", color: "#000000", paddingHorizontal: 16 },
  search: { flexDirection: "row", alignItems: "center", gap: 8, backgroundColor: "#F0F0F2", borderRadius: 999, marginHorizontal: 16, marginTop: 12, paddingHorizontal: 14, height: 38 },
  searchInput: { flex: 1, fontSize: 16, color: "#000000", outlineStyle: "none" },
  avatars: { paddingHorizontal: 12, paddingVertical: 14, gap: 6 },
  avatarItem: { alignItems: "center", width: 72, gap: 6 },
  avatarBig: { width: 60, height: 60, borderRadius: 30 },
  online: { position: "absolute", right: 1, bottom: 1, width: 16, height: 16, borderRadius: 8, backgroundColor: "#31A24C", borderWidth: 3, borderColor: "#FFFFFF" },
  avatarName: { fontSize: 13, color: "#65676B" },
  empty: { fontSize: 16, color: "#8E8E93", textAlign: "center", marginTop: 30 },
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
