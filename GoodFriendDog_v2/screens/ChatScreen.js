// screens/ChatScreen.js — Messages › one chat with another dog's owner, like a Messenger conversation.
// Params: id (the friend). Meetings appear in the middle of the chat; my bubbles are orange on the
// right, theirs grey on the left next to their dog's photo. Type a message or tap a quick reply.
//
// HOW YOU GET HERE: Messages tab › tap a chat row, or "Message <owner>" on Dog result /
// a friend's page. They call navigation.navigate(... "Chat", { id }) so this screen knows WHICH friend.
// The tab bar is hidden on this screen (set up in App.js) so the message box has room.
// DATA: reads FRIENDS (mock data: names, photos) and, from the virtual tag, tag.chats (the
// messages per friend) and tag.lastMet. Changes: openChat(id) marks the chat as read,
// sendMessage(id, text) adds my message (the demo "other owner" answers 1.5 s later).
// KEY IDEAS:
// - Route params: route.params.id is the friend id passed when the screen was opened. We pass
//   only the id and look the friend up in one data source (FRIENDS.find).
// - State: `tag` (the virtual tag) and `text` (what is typed in the box right now).
// - useRef: a "ref" is a handle to a real on-screen element, used here to scroll the list.
// - StyleSheet: looks at the bottom, modelled on Facebook Messenger.
import { useEffect, useRef, useState } from "react";
// KeyboardAvoidingView pushes the content up when the phone keyboard opens, so the box stays visible.
// Platform tells us which system we run on ("ios", "android" or "web").
import { Image, KeyboardAvoidingView, Platform, ScrollView, StyleSheet, Text, TextInput, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { FRIENDS } from "../data/mock";
import { getTag, onTagChange, openChat, sendMessage } from "../data/tagSimulator";
import { PressScale } from "../components/Motion";

// The brand orange, used for my bubbles and the icons.
const ORANGE = "#F2893B";
// Ready-made answers shown as chips above the text box (one tap sends them).
const QUICK = ["👋 Hi!", "🐾 Walk soon?", "📍 Parco Sempione?", "❤️ Thanks"];

// route = info about how this screen was opened (incl. params); navigation = move between screens.
export default function ChatScreen({ route, navigation }) {
  // find returns the first friend whose id matches the id we were given.
  const friend = FRIENDS.find((f) => f.id === route.params.id);
  const [tag, setTag] = useState(getTag());
  // What is typed in the message box (starts empty).
  const [text, setText] = useState("");
  // A handle to the ScrollView, so we can scroll it to the bottom from code.
  const scroll = useRef(null);

  // Runs when the screen appears (and again if the friend id changes):
  // listen to the tag, and tell it which chat is open (so its unread badge is cleared).
  useEffect(() => {
    onTagChange(setTag);
    openChat(friend.id); // this chat is on screen: its messages are read
    // Cleanup when we leave: no chat is open any more, so new answers count as unread again.
    return () => openChat(null);
  }, [friend.id]);

  // This friend's messages. `|| []` = use an empty list if there are none yet (avoids a crash).
  const chat = tag.chats[friend.id] || [];

  // Sends a message. Used by the Send button, the keyboard's Send key and the quick replies.
  function send(words) {
    // trim() removes spaces at the start and end; an empty message is not sent.
    const clean = words.trim();
    if (clean === "") return;
    sendMessage(friend.id, clean);
    // Empty the box after sending.
    setText("");
  }

  // LAYOUT, top to bottom:
  // 1. Header: back arrow, friend's photo, owner + dog name, paw button.
  // 2. The messages (scrollable): an intro card, then every message.
  // 3. Footer: a row of quick replies, then the text box and the send button.
  // behavior "padding" is only needed on iPhone; on other systems we pass undefined (= nothing).
  return (
    <KeyboardAvoidingView style={styles.page} behavior={Platform.OS === "ios" ? "padding" : undefined}>
      {/* Header: back · photo · owner and dog · paw opens the dog's page */}
      <View style={styles.header}>
        <PressScale onPress={() => navigation.goBack()} accessibilityLabel="Back to chats" scaleTo={0.85} style={styles.headerIcon}>
          <Ionicons name="chevron-back" size={28} color={ORANGE} />
        </PressScale>
        <Image source={friend.photo} style={styles.headerPhoto} />
        {/* numberOfLines={1} cuts long text with "…" so the header stays one line high */}
        <View style={styles.flex}>
          <Text style={styles.headerName} numberOfLines={1}>{friend.ownerName}</Text>
          <Text style={styles.headerSub} numberOfLines={1}>
            {friend.name} · met {tag.lastMet[friend.id]}
          </Text>
        </View>
        {/* Paw: jump to the Friends tab and open this dog's page. "screen" + "params" say which
            screen inside that tab; initial: false keeps the Friends list under it, so Back works. */}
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
      {/* onContentSizeChange runs whenever the list grows (a new message). `scroll.current && ...`
          means "only if the ScrollView exists, scroll to the end". */}
      <ScrollView
        ref={scroll}
        style={styles.flex}
        contentContainerStyle={styles.messages}
        onContentSizeChange={() => scroll.current && scroll.current.scrollToEnd({ animated: true })}
      >
        {/* Intro card at the very top of the chat: big photo + who this is */}
        <View style={styles.intro}>
          <Image source={friend.photo} style={styles.introPhoto} />
          <Text style={styles.introName}>{friend.ownerName}</Text>
          <Text style={styles.introSub}>{friend.name}'s owner · you met with Good Friend Dog</Text>
        </View>

        {/* One item per message (m). There are 3 kinds, by m.from:
            "event" = a meeting note in the middle, "me" = my orange bubble on the right,
            "them" = their grey bubble on the left with their dog's photo.
            key={m.id} gives React a unique name for each item so it can track the list. */}
        {chat.map((m) => {
          // A meeting ("Lucky met X"): centred note with its time.
          if (m.from === "event") {
            return (
              <View key={m.id} style={styles.event}>
                <Text style={styles.eventText}>{m.text}</Text>
                <Text style={styles.eventTime}>{m.time}</Text>
              </View>
            );
          }
          // true if I sent it. The ternaries below then pick the right side, colour and photo:
          // mine -> no photo, orange bubble on the right; theirs -> photo, grey bubble on the left.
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
        {/* A sideways-scrolling row of chips; each one sends its text straight away */}
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.quickRow} keyboardShouldPersistTaps="handled">
          {QUICK.map((q) => (
            <PressScale key={q} onPress={() => send(q)} accessibilityLabel={"Send " + q} scaleTo={0.9} style={styles.quick}>
              <Text style={styles.quickText}>{q}</Text>
            </PressScale>
          ))}
        </ScrollView>
        {/* Text box: value = what is in state; onChangeText = save each keystroke in state.
            onSubmitEditing = the keyboard's Send/Enter key sends the message. */}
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
          {/* Both the action and the icon use a ternary: empty box -> paw, otherwise -> send arrow */}
          <PressScale onPress={() => send(text.trim() === "" ? "🐾" : text)} accessibilityLabel="Send" scaleTo={0.85} style={styles.sendButton}>
            {text.trim() === "" ? <Text style={styles.paw}>🐾</Text> : <Ionicons name="send" size={22} color={ORANGE} />}
          </PressScale>
        </View>
      </View>
    </KeyboardAvoidingView>
  );
}

// STYLES (Messenger-like look).
const styles = StyleSheet.create({
  // Whole page white; flex: 1 = fill the space left over (used by the message list).
  page: { flex: 1, backgroundColor: "#FFFFFF" },
  flex: { flex: 1 },
  // Header bar: items in a row, a thin grey line under it. paddingTop leaves room for the status bar.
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
  // The message list and the intro card. borderRadius = half the width makes a circle photo.
  messages: { padding: 12, gap: 4 },
  intro: { alignItems: "center", gap: 4, paddingVertical: 18 },
  introPhoto: { width: 76, height: 76, borderRadius: 38 },
  introName: { fontSize: 19, fontWeight: "bold", color: "#050505", marginTop: 6 },
  introSub: { fontSize: 13, color: "#65676B" },
  // Meeting notes: a centred peach "pill" (borderRadius 999 = fully rounded ends).
  event: { alignItems: "center", marginVertical: 10, gap: 2 },
  eventText: { fontSize: 13, fontWeight: "600", color: "#B4530F", backgroundColor: "#FFF4E6", borderRadius: 999, paddingHorizontal: 12, paddingVertical: 5, overflow: "hidden" },
  eventTime: { fontSize: 11, color: "#8E8E93" },
  // One message line. lineMine pushes my bubbles to the right (justifyContent: "flex-end").
  // Bubbles are at most 75% wide so long messages wrap instead of filling the screen.
  line: { flexDirection: "row", alignItems: "flex-end", gap: 6 },
  lineMine: { justifyContent: "flex-end" },
  small: { width: 28, height: 28, borderRadius: 14 },
  mine: { backgroundColor: ORANGE, borderRadius: 18, paddingHorizontal: 12, paddingVertical: 8, maxWidth: "75%" },
  mineText: { fontSize: 16, color: "#FFFFFF" },
  theirs: { backgroundColor: "#F0F0F0", borderRadius: 18, paddingHorizontal: 12, paddingVertical: 8, maxWidth: "75%" },
  theirsText: { fontSize: 16, color: "#050505" },
  // Footer: quick-reply chips, then the rounded grey text box and the send button.
  // paddingBottom keeps it clear of the iPhone home bar.
  footer: { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: "#DADDE1", paddingBottom: 26, backgroundColor: "#FFFFFF" },
  quickRow: { gap: 6, paddingHorizontal: 12, paddingTop: 8 },
  quick: { borderRadius: 999, borderWidth: 1, borderColor: "#FFD3A1", backgroundColor: "#FFF4E6", paddingHorizontal: 12, height: 32, justifyContent: "center" },
  quickText: { fontSize: 14, fontWeight: "600", color: "#B4530F" },
  inputRow: { flexDirection: "row", alignItems: "center", gap: 8, paddingHorizontal: 12, paddingTop: 8 },
  input: { flex: 1, height: 38, borderRadius: 19, backgroundColor: "#F0F0F2", paddingHorizontal: 14, fontSize: 16, color: "#050505", outlineStyle: "none" },
  sendButton: { width: 40, height: 40, alignItems: "center", justifyContent: "center" },
  paw: { fontSize: 24 },
});
