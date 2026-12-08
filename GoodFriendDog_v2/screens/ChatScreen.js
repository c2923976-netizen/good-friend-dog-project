// screens/ChatScreen.js — Messages › one chat with another dog's owner, like an iPhone Messages conversation.
// Params: id (the friend). Meetings appear in the middle of the chat as small grey notes; my bubbles are
// orange (the app's tint) on the right with white text, theirs light grey on the left next to their dog's photo.
// Type a message or tap a quick reply.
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
// - Pressable with a style function ({ pressed }) => ...: small buttons fade (opacity 0.6) while
//   the finger is on them, like iOS buttons.
// - StyleSheet: looks at the bottom, modelled on Apple's Messages app (iOS style, Dec 2026).
import { useEffect, useRef, useState } from "react";
// KeyboardAvoidingView pushes the content up when the phone keyboard opens, so the box stays visible.
// Platform tells us which system we run on ("ios", "android" or "web").
import { Image, KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { theme } from "../theme";
// FRIENDS = the friends' dogs (they have a dog page); chatPerson(id) = anyone who can chat, incl. Lucky's owner
import { FRIENDS, chatPerson } from "../data/mock";
import { getTag, onTagChange, openChat, sendMessage } from "../data/tagSimulator";
// buzz = a short vibration on the phone (nothing on the web).
import { buzz } from "../components/Haptics";

// Ready-made answers shown as chips above the text box (one tap sends them).
const QUICK = ["👋 Hi!", "🐾 Walk soon?", "📍 Parco Sempione?", "❤️ Thanks"];

// A small helper for the style of tappable icons: 60 % visible while pressed (the iOS fade).
// It gets { pressed } from Pressable and returns a list of styles.
const fade = (style) => ({ pressed }) => [style, { opacity: pressed ? 0.6 : 1 }];

// route = info about how this screen was opened (incl. params); navigation = move between screens.
export default function ChatScreen({ route, navigation }) {
  // find returns the first friend whose id matches the id we were given.
  const friend = chatPerson(route.params.id);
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

  // true when the box is empty (then the button sends a paw instead of the text).
  const empty = text.trim() === "";

  // LAYOUT, top to bottom:
  // 1. Header (light grey bar): blue "‹" back, friend's photo, owner + dog name, orange paw button.
  // 2. The messages (scrollable, white): an intro at the top, then every message.
  // 3. Footer (light grey bar): a row of quick replies, then the rounded text box and the round send button.
  // behavior "padding" is only needed on iPhone; on other systems we pass undefined (= nothing).
  return (
    <KeyboardAvoidingView style={styles.page} behavior={Platform.OS === "ios" ? "padding" : undefined}>
      {/* Header: back · photo · owner and dog · paw opens the dog's page */}
      <View style={styles.header}>
        {/* The back chevron is iOS blue (theme.link), like every iPhone back button */}
        <Pressable
          onPress={() => {
            buzz("light");
            navigation.goBack();
          }}
          accessibilityLabel="Back to chats"
          hitSlop={8}
          style={fade(styles.headerIcon)}
        >
          <Ionicons name="chevron-back" size={28} color={theme.link} />
        </Pressable>
        <Image source={friend.photo} style={styles.headerPhoto} />
        {/* numberOfLines={1} cuts long text with "…" so the header stays one line high */}
        <View style={styles.flex}>
          <Text style={styles.headerName} numberOfLines={1}>{friend.ownerName}</Text>
          {/* Under the name: "Online" when their app is open (server on), else the dog and when we met */}
          <Text style={styles.headerSub} numberOfLines={1}>
            {tag.server.online.includes(friend.id) ? "Online" : friend.name + (tag.lastMet[friend.id] ? " · met " + tag.lastMet[friend.id] : "")}
          </Text>
        </View>
        {/* Paw: jump to the Friends tab and open this dog's page. "screen" + "params" say which
            screen inside that tab; initial: false keeps the Friends list under it, so Back works. */}
        {/* Only friends' dogs have a page (not Lucky, when a teammate's phone chats with Lucky's owner).
            FRIENDS.some(...) = "is this id one of the friends?" */}
        {FRIENDS.some((f) => f.id === friend.id) ? (
          <Pressable
            onPress={() => {
              buzz("light");
              navigation.navigate("Friends", { screen: "FriendDetail", params: { id: friend.id }, initial: false });
            }}
            accessibilityLabel={"Open " + friend.name}
            hitSlop={8}
            style={fade(styles.headerIcon)}
          >
            <Ionicons name="paw" size={24} color={theme.tint} />
          </Pressable>
        ) : null}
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
        {/* Intro at the very top of the chat: big round photo + who this is */}
        <View style={styles.intro}>
          <Image source={friend.photo} style={styles.introPhoto} />
          <Text style={styles.introName}>{friend.ownerName}</Text>
          <Text style={styles.introSub}>{friend.name}'s owner · you met with Good Friend Dog</Text>
        </View>

        {/* One item per message (m). There are 3 kinds, by m.from:
            "event" = a meeting note in the middle (small grey text, like iOS date labels),
            "me" = my orange bubble on the right, "them" = their grey bubble on the left with their dog's photo.
            key={m.id} gives React a unique name for each item so it can track the list. */}
        {chat.map((m) => {
          // A meeting ("Lucky met X"): centred grey note with its time.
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
              {/* failed = the server could not be reached, so the other phone did not get it (red, like iOS) */}
              {m.failed ? <Ionicons name="alert-circle" size={20} color={theme.danger} accessibilityLabel="Not delivered" /> : null}
            </View>
          );
        })}
      </ScrollView>

      {/* Quick replies + the message box */}
      <View style={styles.footer}>
        {/* A sideways-scrolling row of chips; each one sends its text straight away */}
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.quickRow} keyboardShouldPersistTaps="handled">
          {QUICK.map((q) => (
            <Pressable
              key={q}
              onPress={() => {
                buzz("light");
                send(q);
              }}
              accessibilityLabel={"Send " + q}
              style={fade(styles.quick)}
            >
              <Text style={styles.quickText}>{q}</Text>
            </Pressable>
          ))}
        </ScrollView>
        {/* Text box: value = what is in state; onChangeText = save each keystroke in state.
            onSubmitEditing = the keyboard's Send/Enter key sends the message. */}
        <View style={styles.inputRow}>
          <TextInput
            value={text}
            onChangeText={setText}
            placeholder="Message"
            placeholderTextColor={theme.muted}
            style={styles.input}
            onSubmitEditing={() => send(text)}
            returnKeyType="send"
            accessibilityLabel="Message"
          />
          {/* Empty box: send a paw (our version of a "like"). Something typed: the round orange
              send button with a white arrow pointing up, like iPhone Messages. */}
          {/* Both the action and the look use a ternary: empty box -> paw, otherwise -> arrow in a circle */}
          <Pressable
            onPress={() => {
              buzz("light");
              send(empty ? "🐾" : text);
            }}
            accessibilityLabel="Send"
            hitSlop={6}
            style={fade(empty ? styles.pawButton : styles.sendButton)}
          >
            {empty ? <Text style={styles.paw}>🐾</Text> : <Ionicons name="arrow-up" size={20} color="#FFFFFF" />}
          </Pressable>
        </View>
      </View>
    </KeyboardAvoidingView>
  );
}

// STYLES (iPhone Messages look).
const styles = StyleSheet.create({
  // Whole page white; flex: 1 = fill the space left over (used by the message list).
  page: { flex: 1, backgroundColor: theme.card },
  flex: { flex: 1 },
  // Header bar: items in a row, light grey (#F9F9F9, the iOS bar colour) with a hairline under it.
  // paddingTop leaves room for the status bar.
  header: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    paddingTop: 50,
    paddingBottom: 8,
    paddingHorizontal: 6,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: theme.separator,
    backgroundColor: "#F9F9F9",
  },
  headerIcon: { width: 40, height: 40, alignItems: "center", justifyContent: "center" },
  headerPhoto: { width: 36, height: 36, borderRadius: 18 },
  headerName: { fontSize: 17, fontWeight: "600", color: theme.text },
  headerSub: { fontSize: 13, color: theme.muted },
  // The message list and the intro. borderRadius = half the width makes a circle photo.
  messages: { paddingHorizontal: 12, paddingVertical: 12, gap: 4 },
  intro: { alignItems: "center", gap: 2, paddingVertical: 18 },
  introPhoto: { width: 76, height: 76, borderRadius: 38 },
  introName: { fontSize: 20, fontWeight: "600", color: theme.text, marginTop: 8 },
  introSub: { fontSize: 13, color: theme.muted, textAlign: "center" },
  // Meeting notes: small centred grey text (12 pt), like the date / time labels in iPhone Messages.
  event: { alignItems: "center", marginVertical: 10, gap: 1 },
  eventText: { fontSize: 12, fontWeight: "600", color: theme.muted, textAlign: "center" },
  eventTime: { fontSize: 12, color: theme.muted },
  // One message line. lineMine pushes my bubbles to the right (justifyContent: "flex-end").
  // Bubbles are at most 75% wide so long messages wrap instead of filling the screen.
  // Corner radius 18 = the round iMessage bubble.
  line: { flexDirection: "row", alignItems: "flex-end", gap: 6 },
  lineMine: { justifyContent: "flex-end" },
  small: { width: 28, height: 28, borderRadius: 14 },
  mine: { backgroundColor: theme.tint, borderRadius: 18, paddingHorizontal: 12, paddingVertical: 7, maxWidth: "75%" },
  mineText: { fontSize: 17, color: "#FFFFFF" },
  theirs: { backgroundColor: "#E9E9EB", borderRadius: 18, paddingHorizontal: 12, paddingVertical: 7, maxWidth: "75%" },
  theirsText: { fontSize: 17, color: theme.text },
  // Footer: the iOS input bar — light grey (#F9F9F9) with a hairline on top. Inside: quick-reply chips,
  // then the rounded text box and the send button. paddingBottom keeps it clear of the iPhone home bar.
  footer: { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: theme.separator, paddingBottom: 26, backgroundColor: "#F9F9F9" },
  quickRow: { gap: 6, paddingHorizontal: 12, paddingTop: 8 },
  // Quick-reply chip: a white capsule with a hairline border and orange text.
  quick: { borderRadius: 16, borderWidth: StyleSheet.hairlineWidth, borderColor: theme.separator, backgroundColor: theme.card, paddingHorizontal: 12, height: 32, justifyContent: "center" },
  quickText: { fontSize: 15, color: theme.tint },
  inputRow: { flexDirection: "row", alignItems: "center", gap: 8, paddingHorizontal: 12, paddingTop: 8 },
  // The text box: white, corner radius 18, a hairline border. outlineStyle "none" hides the web focus ring.
  input: { flex: 1, height: 36, borderRadius: 18, borderWidth: StyleSheet.hairlineWidth, borderColor: theme.separator, backgroundColor: theme.card, paddingHorizontal: 14, fontSize: 17, color: theme.text, outlineStyle: "none" },
  // Send button: an orange circle (32 pt, borderRadius = half). The paw version has no circle.
  sendButton: { width: 32, height: 32, borderRadius: 16, backgroundColor: theme.tint, alignItems: "center", justifyContent: "center" },
  pawButton: { width: 32, height: 32, alignItems: "center", justifyContent: "center" },
  paw: { fontSize: 24 },
});
