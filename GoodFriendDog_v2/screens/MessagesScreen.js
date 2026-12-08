// screens/MessagesScreen.js — Tab "Messages": the chats with the owners of the dogs Lucky has met,
// laid out like the iPhone's Messages app: large title, search field, a row of round avatars, then one
// row per chat. Tap a chat to open it (ChatScreen, with the friend's id). Every meeting moves that chat to the top.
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
// - Pressable with a style function ({ pressed }) => ...: a row turns light grey while the finger is on it
//   (the iOS highlight); the avatars fade a little instead.
// - StyleSheet: a white iOS Messages look (iOS style, Dec 2026).
import { useEffect, useState } from "react";
import { Image, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { theme } from "../theme";
// chatPerson(id) = an owner who can chat (Lucky's owner or a friend's owner), found by their dog's id
import { chatPerson } from "../data/mock";
import { getTag, onTagChange } from "../data/tagSimulator";
import { PopIn } from "../components/Motion";
// buzz = a short vibration on the phone (nothing on the web).
import { buzz } from "../components/Haptics";

// The last line of a chat, as Messages shows it under the name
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
    // chatPerson also knows Lucky's owner (needed when this phone is a teammate, Settings › Server)
    .map((id) => chatPerson(id))
    .filter((f) => f && (q === "" || f.name.toLowerCase().includes(q) || f.ownerName.toLowerCase().includes(q)));

  // Small arrow function used by both the avatars and the rows: open the chat with this friend id.
  const open = (id) => navigation.navigate("Chat", { id: id });

  // LAYOUT, top to bottom:
  // 1. Large "Chats" title (34 pt bold, left aligned, like iOS).
  // 2. iOS search field (grey, rounded corners, magnifying glass).
  // 3. A sideways-scrolling row of round dog avatars (green dot = met today).
  // 4. "No chats found" if the search matches nothing.
  // 5. One row per chat: orange unread dot, photo, owner (+ dog), time + "›", last message,
  //    and a thin line under the text (it starts where the text starts, like iOS).
  return (
    <ScrollView style={styles.page} contentContainerStyle={styles.screen} keyboardShouldPersistTaps="handled">
      <Text style={styles.title}>Chats</Text>

      {/* Search, like the iOS search field: grey box, radius 10, 36 tall */}
      <View style={styles.search}>
        <Ionicons name="search" size={17} color={theme.muted} />
        <TextInput value={query} onChangeText={setQuery} placeholder="Search" placeholderTextColor={theme.muted} style={styles.searchInput} accessibilityLabel="Search chats" />
      </View>

      {/* Round avatars of the dogs met (a green dot = met today) */}
      {/* String(...) turns the "last met" value into text so we can check if it starts with "today" */}
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.avatars}>
        {friends.map((f) => (
          <Pressable
            key={f.id}
            onPress={() => {
              buzz("light");
              open(f.id);
            }}
            accessibilityLabel={"Chat about " + f.name}
            style={({ pressed }) => [styles.avatarItem, { opacity: pressed ? 0.6 : 1 }]}
          >
            <View>
              <Image source={f.photo} style={styles.avatarBig} />
              {/* green dot: met today, or (server on) their app is open right now */}
              {String(tag.lastMet[f.id]).startsWith("today") || tag.server.online.includes(f.id) ? <View style={styles.online} /> : null}
            </View>
            <Text style={styles.avatarName} numberOfLines={1}>{f.name}</Text>
          </Pressable>
        ))}
      </ScrollView>

      {/* Empty state: shown only when the search leaves no chats */}
      {friends.length === 0 ? <Text style={styles.empty}>No chats found</Text> : null}

      {/* One row per chat: unread dot · photo · owner · time › · last message */}
      {friends.map((f, i) => {
        // This friend's messages (empty list if none yet).
        const chat = tag.chats[f.id] || [];
        // The last message: position length - 1, because counting starts at 0.
        const last = chat[chat.length - 1];
        // true when there are unread messages -> bold preview and an orange dot.
        const unread = tag.unread[f.id] > 0;
        // true for the bottom row: it gets no separator line under it (iOS style).
        const lastRow = i === friends.length - 1;
        // PopIn delay i * 50: each row appears 50 ms after the one above (a cascading effect).
        // The row's style is a function of { pressed }: light grey (#E5E5EA) while the finger is down.
        return (
          <PopIn key={f.id} delay={i * 50}>
            <Pressable
              onPress={() => {
                buzz("select");
                open(f.id);
              }}
              accessibilityLabel={"Open chat with " + f.ownerName}
              style={({ pressed }) => [styles.row, pressed ? styles.rowPressed : null]}
            >
              {/* The unread dot sits on the left of the photo, like iOS Messages.
                  When read, an empty box of the same size keeps the photos lined up. */}
              <View style={unread ? styles.dot : styles.noDot} />
              <Image source={f.photo} style={styles.avatar} />
              {/* The text column carries the separator line, so the line starts under the text */}
              <View style={[styles.textBox, lastRow ? null : styles.separator]}>
                <View style={styles.topLine}>
                  <Text style={styles.name} numberOfLines={1}>
                    {f.ownerName}
                    <Text style={styles.dog}>{"  · " + f.name}</Text>
                  </Text>
                  <Text style={styles.time}>{last ? last.time : ""}</Text>
                  <Ionicons name="chevron-forward" size={16} color={theme.chevron} />
                </View>
                <Text style={[styles.preview, unread ? styles.previewUnread : null]} numberOfLines={2}>
                  {preview(last)}
                </Text>
              </View>
            </Pressable>
          </PopIn>
        );
      })}
    </ScrollView>
  );
}

// STYLES (iPhone Messages look, white).
const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: theme.card },
  screen: { paddingTop: 54, paddingBottom: 30 },
  // Large title: 34 pt bold, left aligned (the iOS "large title").
  title: { fontSize: 34, fontWeight: "bold", color: theme.text, paddingHorizontal: 16 },
  // Search field: icon + text box in a row on the iOS grey fill. outlineStyle "none" hides the blue focus ring on the web.
  search: { flexDirection: "row", alignItems: "center", gap: 6, backgroundColor: theme.fill, borderRadius: 10, marginHorizontal: 16, marginTop: 8, paddingHorizontal: 8, height: 36 },
  searchInput: { flex: 1, fontSize: 17, color: theme.text, outlineStyle: "none" },
  // Avatar row. `online` = the green dot pinned to the photo's corner with a white ring around it.
  avatars: { paddingHorizontal: 12, paddingVertical: 14, gap: 6 },
  avatarItem: { alignItems: "center", width: 72, gap: 6 },
  avatarBig: { width: 60, height: 60, borderRadius: 30 },
  online: { position: "absolute", right: 1, bottom: 1, width: 16, height: 16, borderRadius: 8, backgroundColor: theme.successLight, borderWidth: 3, borderColor: theme.card },
  avatarName: { fontSize: 12, color: theme.muted },
  empty: { fontSize: 17, color: theme.muted, textAlign: "center", marginTop: 30 },
  // Chat rows. rowPressed = the iOS grey highlight while touched.
  row: { flexDirection: "row", alignItems: "center", paddingLeft: 4 },
  rowPressed: { backgroundColor: "#E5E5EA" },
  // Unread dot (orange, the app's tint) and the empty space used when the chat is read. Both 12 wide.
  dot: { width: 10, height: 10, borderRadius: 5, backgroundColor: theme.tint, marginHorizontal: 1 },
  noDot: { width: 12 },
  avatar: { width: 46, height: 46, borderRadius: 23, marginHorizontal: 10 },
  // The text column: flex 1 = takes the rest of the row. separator = the hairline under it.
  textBox: { flex: 1, paddingVertical: 10, paddingRight: 16, gap: 2 },
  separator: { borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: theme.separator },
  // Name + time + chevron in one line. flexShrink 1 on the name lets it get cut with "…" while the time stays visible.
  topLine: { flexDirection: "row", alignItems: "center", gap: 6 },
  name: { flex: 1, flexShrink: 1, fontSize: 17, fontWeight: "600", color: theme.text },
  dog: { fontSize: 15, fontWeight: "normal", color: theme.muted },
  time: { flexShrink: 0, fontSize: 15, color: theme.muted },
  // Last message: grey 15 pt, up to 2 lines. previewUnread is added on top when there is something new.
  preview: { fontSize: 15, color: theme.muted },
  previewUnread: { color: theme.text },
});
