// screens/ChatScreen.js — Messages › one chat with another dog's owner, like a Messenger conversation.
// Params: id (the friend). Meetings appear in the middle of the chat; my bubbles are orange on the
// right, theirs grey on the left next to their dog's photo. Type a message or tap a quick reply.
import { useEffect, useRef, useState } from "react";
import { Image, KeyboardAvoidingView, Platform, ScrollView, StyleSheet, Text, TextInput, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { FRIENDS } from "../data/mock";
import { getTag, onTagChange, openChat, sendMessage } from "../data/tagSimulator";
import { PressScale } from "../components/Motion";

const ORANGE = "#F2893B";
const QUICK = ["👋 Hi!", "🐾 Walk soon?", "📍 Parco Sempione?", "❤️ Thanks"];

export default function ChatScreen({ route, navigation }) {
  const friend = FRIENDS.find((f) => f.id === route.params.id);
  const [tag, setTag] = useState(getTag());
  const [text, setText] = useState("");
  const scroll = useRef(null);

  useEffect(() => {
    onTagChange(setTag);
    openChat(friend.id); // this chat is on screen: its messages are read
    return () => openChat(null);
  }, [friend.id]);

  const chat = tag.chats[friend.id] || [];

  function send(words) {
    const clean = words.trim();
    if (clean === "") return;
    sendMessage(friend.id, clean);
    setText("");
  }

  return (
    <KeyboardAvoidingView style={styles.page} behavior={Platform.OS === "ios" ? "padding" : undefined}>
      {/* Header: back · photo · owner and dog · paw opens the dog's page */}
      <View style={styles.header}>
        <PressScale onPress={() => navigation.goBack()} accessibilityLabel="Back to chats" scaleTo={0.85} style={styles.headerIcon}>
          <Ionicons name="chevron-back" size={28} color={ORANGE} />
        </PressScale>
        <Image source={friend.photo} style={styles.headerPhoto} />
        <View style={styles.flex}>
          <Text style={styles.headerName} numberOfLines={1}>{friend.ownerName}</Text>
          <Text style={styles.headerSub} numberOfLines={1}>
            {friend.name} · met {tag.lastMet[friend.id]}
          </Text>
        </View>
        <PressScale
          onPress={() => navigation.navigate("Friends", { screen: "FriendDetail", params: { id: friend.id }, initial: false })}
          accessibilityLabel={"Open " + friend.name}
          scaleTo={0.85}
          style={styles.headerIcon}
        >
          <Ionicons name="paw" size={24} color={ORANGE} />
        </PressScale>
      </View>

      {/* The messages, newest at the bottom (scrolls down by itself) */}
      <ScrollView
        ref={scroll}
        style={styles.flex}
        contentContainerStyle={styles.messages}
        onContentSizeChange={() => scroll.current && scroll.current.scrollToEnd({ animated: true })}
      >
        <View style={styles.intro}>
          <Image source={friend.photo} style={styles.introPhoto} />
          <Text style={styles.introName}>{friend.ownerName}</Text>
          <Text style={styles.introSub}>{friend.name}'s owner · you met with Good Friend Dog</Text>
        </View>

        {chat.map((m) => {
          if (m.from === "event") {
            return (
              <View key={m.id} style={styles.event}>
                <Text style={styles.eventText}>{m.text}</Text>
                <Text style={styles.eventTime}>{m.time}</Text>
              </View>
            );
          }
          const mine = m.from === "me";
          return (
            <View key={m.id} style={[styles.line, mine ? styles.lineMine : null]}>
              {mine ? null : <Image source={friend.photo} style={styles.small} />}
              <View style={mine ? styles.mine : styles.theirs}>
                <Text style={mine ? styles.mineText : styles.theirsText}>{m.text}</Text>
              </View>
            </View>
          );
        })}
      </ScrollView>

      {/* Quick replies + the message box */}
      <View style={styles.footer}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.quickRow} keyboardShouldPersistTaps="handled">
          {QUICK.map((q) => (
            <PressScale key={q} onPress={() => send(q)} accessibilityLabel={"Send " + q} scaleTo={0.9} style={styles.quick}>
              <Text style={styles.quickText}>{q}</Text>
            </PressScale>
          ))}
        </ScrollView>
        <View style={styles.inputRow}>
          <TextInput
            value={text}
            onChangeText={setText}
            placeholder="Aa"
            placeholderTextColor="#8E8E93"
            style={styles.input}
            onSubmitEditing={() => send(text)}
            returnKeyType="send"
            accessibilityLabel="Message"
          />
          {/* Empty box: send a paw, like Messenger's thumbs-up */}
          <PressScale onPress={() => send(text.trim() === "" ? "🐾" : text)} accessibilityLabel="Send" scaleTo={0.85} style={styles.sendButton}>
            {text.trim() === "" ? <Text style={styles.paw}>🐾</Text> : <Ionicons name="send" size={22} color={ORANGE} />}
          </PressScale>
        </View>
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: "#FFFFFF" },
  flex: { flex: 1 },
  header: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    paddingTop: 50,
    paddingBottom: 8,
    paddingHorizontal: 6,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: "#DADDE1",
    backgroundColor: "#FFFFFF",
  },
  headerIcon: { width: 40, height: 40, alignItems: "center", justifyContent: "center" },
  headerPhoto: { width: 38, height: 38, borderRadius: 19 },
  headerName: { fontSize: 17, fontWeight: "bold", color: "#050505" },
  headerSub: { fontSize: 13, color: "#65676B" },
  messages: { padding: 12, gap: 4 },
  intro: { alignItems: "center", gap: 4, paddingVertical: 18 },
  introPhoto: { width: 76, height: 76, borderRadius: 38 },
  introName: { fontSize: 19, fontWeight: "bold", color: "#050505", marginTop: 6 },
  introSub: { fontSize: 13, color: "#65676B" },
  event: { alignItems: "center", marginVertical: 10, gap: 2 },
  eventText: { fontSize: 13, fontWeight: "600", color: "#B4530F", backgroundColor: "#FFF4E6", borderRadius: 999, paddingHorizontal: 12, paddingVertical: 5, overflow: "hidden" },
  eventTime: { fontSize: 11, color: "#8E8E93" },
  line: { flexDirection: "row", alignItems: "flex-end", gap: 6 },
  lineMine: { justifyContent: "flex-end" },
  small: { width: 28, height: 28, borderRadius: 14 },
  mine: { backgroundColor: ORANGE, borderRadius: 18, paddingHorizontal: 12, paddingVertical: 8, maxWidth: "75%" },
  mineText: { fontSize: 16, color: "#FFFFFF" },
  theirs: { backgroundColor: "#F0F0F0", borderRadius: 18, paddingHorizontal: 12, paddingVertical: 8, maxWidth: "75%" },
  theirsText: { fontSize: 16, color: "#050505" },
  footer: { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: "#DADDE1", paddingBottom: 26, backgroundColor: "#FFFFFF" },
  quickRow: { gap: 6, paddingHorizontal: 12, paddingTop: 8 },
  quick: { borderRadius: 999, borderWidth: 1, borderColor: "#FFD3A1", backgroundColor: "#FFF4E6", paddingHorizontal: 12, height: 32, justifyContent: "center" },
  quickText: { fontSize: 14, fontWeight: "600", color: "#B4530F" },
  inputRow: { flexDirection: "row", alignItems: "center", gap: 8, paddingHorizontal: 12, paddingTop: 8 },
  input: { flex: 1, height: 38, borderRadius: 19, backgroundColor: "#F0F0F2", paddingHorizontal: 14, fontSize: 16, color: "#050505", outlineStyle: "none" },
  sendButton: { width: 40, height: 40, alignItems: "center", justifyContent: "center" },
  paw: { fontSize: 24 },
});
