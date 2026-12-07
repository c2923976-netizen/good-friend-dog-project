// screens/FriendDetailScreen.js — reads the id and finds the friend in ONE data source (W6S1, E2)
//
// WHAT THIS SCREEN SHOWS
//   One friend (a dog your dog has met): a big photo at the top, the name and breed,
//   a red "is lost" card (only if that dog is lost), Message and Plan a walk buttons,
//   the walk planner (when open), the friend's photos, the Friendship Puzzle,
//   the OWNER's contact details, and the last walk together.
//   iOS style (Dec 2026): grey page, white groups with rounded corners, orange (theme.tint) icons and
//   buttons, like a contact card in the iPhone's Contacts app.
//
// HOW THE USER GETS HERE
//   Friends tab › tap a dog in the list. The list opens this screen with
//   navigation.navigate("FriendDetail", { id }), so only the friend's id is passed;
//   we read it here as route.params.id and look the friend up ourselves.
//
// WHAT DATA IT READS / CHANGES
//   Reads the friend from FRIENDS (data/mock.js), and from the virtual tag the dog on show's walks,
//   (data/tagSimulator.js) for meetings, photos and the lost alert. Changes the tag with
//   meetFriend (Meet again) and friendFound (Found). Plan a walk opens the email app.
//
// KEY IDEAS (plain words)
//   - Screen component: a function that returns the layout (JSX).
//   - route.params: the small package of data the previous screen sent (here, the id).
//   - navigation: open other screens (chat, map, gallery, check-ins) or go back.
//   - State (useState): the tag copy and the walk planner's choices.
//   - Subscribing to the tag: onTagChange(setTag) keeps the puzzle and lost card up to date.
//   - Pressable with a style function ({ pressed }) => ...: buttons fade (opacity 0.6) and rows turn
//     light grey while the finger is on them, like on an iPhone.
//   - StyleSheet: the looks are in `styles` at the bottom.

import { useEffect, useState } from "react";
import { Image, Linking, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { theme } from "../theme";
import { FRIENDS } from "../data/mock";
import { getTag, onTagChange, meetFriend, friendFound, activeDog, dogGallery } from "../data/tagSimulator";
// buzz = a short vibration on the phone (nothing on the web).
import { buzz } from "../components/Haptics";
import PhotoStrip from "../components/PhotoStrip";

// Quick picks for "Plan a walk"
const WALK_DAYS = ["Today", "Tomorrow", "Saturday", "Sunday"];
const WALK_TIMES = ["09:00", "18:00", "19:30"];
const WALK_PLACES = ["Parco Sempione", "Parco Lambro", "Giardini Montanelli"];

// A row of choice chips with a small label (orange when picked)
// Props: label ("Day"), options (the list of choices), value (the one picked now),
// onPick (called with the tapped choice). options.map draws one chip per choice;
// `value === o ? on : off` picks the orange style for the chosen chip.
// iOS look: plain capsules — the chosen one is orange with white text, the others light grey with black text.
function Chips({ label, options, value, onPick }) {
  return (
    <View style={styles.chipBlock}>
      <Text style={styles.chipLabel}>{label}</Text>
      <View style={styles.chipRow}>
        {options.map((o) => (
          <Pressable
            key={o}
            onPress={() => {
              buzz("select");
              onPick(o);
            }}
            accessibilityLabel={label + " " + o}
            style={({ pressed }) => [value === o ? styles.chipOn : styles.chip, { opacity: pressed ? 0.6 : 1 }]}
          >
            <Text style={value === o ? styles.chipTextOn : styles.chipText}>{o}</Text>
          </Pressable>
        ))}
      </View>
    </View>
  );
}
// More imports (they work the same here as at the top: JavaScript moves all imports to the start)
import BackButton from "../components/BackButton";
import InfoRow from "../components/InfoRow";
import PuzzleBoard from "../components/PuzzleBoard";
import PillButton from "../components/PillButton";
import { PopIn } from "../components/Motion";
import { Ionicons } from "@expo/vector-icons";

// One action button, like the buttons at the top of an iPhone contact card:
// a light-orange tile with rounded corners (radius 12), an orange icon and a small orange label inside.
// Props: icon (Ionicons name), label (text under the icon), onPress (what the tap does)
// While pressed it fades to 60 % (the iOS highlight) and the phone gives a light tap.
function Action({ icon, label, onPress }) {
  return (
    <Pressable
      onPress={() => {
        buzz("light");
        onPress();
      }}
      accessibilityLabel={label}
      style={({ pressed }) => [styles.action, { opacity: pressed ? 0.6 : 1 }]}
    >
      <Ionicons name={icon} size={22} color={theme.tint} />
      <Text style={styles.actionLabel}>{label}</Text>
    </Pressable>
  );
}

// The screen itself. { route } holds the params sent by the Friends list; { navigation } opens screens.
export default function FriendDetailScreen({ route, navigation }) {
  // Find the friend whose id matches the one we were sent (find returns the first match)
  const friend = FRIENDS.find((f) => f.id === route.params.id);

  // The virtual tag keeps the meetings (puzzle pieces)
  // Subscribe: a copy in state, and the tag calls setTag on every change (once, thanks to [])
  const [tag, setTag] = useState(getTag());
  useEffect(() => {
    onTagChange(setTag);
  }, []);

  // The last walk with this friend: the dog on show's check-ins whose text has the friend's name (filter, W5S2).
  // tag.checkins belongs to the dog on show, so switching dog changes this card too.
  const walks = tag.checkins.filter((c) => c.type === "walk" && c.sub.includes(friend.name));
  // Open this dog's chat. The chat lives in another tab, so we go to the "Messages" tab and
  // tell it which inner screen to show ("Chat") with which params ({ id }).
  // initial: false keeps the Messages list underneath, so Back from the chat goes to the list.
  const openChat = () => navigation.navigate("Messages", { screen: "Chat", params: { id: friend.id }, initial: false });

  // Plan a walk (team review): day, time, place → an email to the other owner
  const [planning, setPlanning] = useState(false);
  const [day, setDay] = useState(WALK_DAYS[1]);
  const [time, setTime] = useState(WALK_TIMES[1]);
  const [place, setPlace] = useState(WALK_PLACES[0]);
  // "Send email" pressed: write the subject and the message, then open the email app.
  // A "mailto:" link opens a new email to that address; encodeURIComponent makes spaces,
  // "&" and line breaks (\n) safe to put inside a link. split(" ")[0] = the owner's first name.
  function sendInvite() {
    const subject = "Walk: " + activeDog(tag).name + " & " + friend.name;
    const body =
      "Hi " + friend.ownerName.split(" ")[0] + ",\n\nShall we walk " + activeDog(tag).name + " and " + friend.name + " together?\n\n" +
      "Day: " + day + "\nTime: " + time + "\nPlace: " + place + "\n\n" + tag.profile.ownerName;
    Linking.openURL("mailto:" + friend.ownerEmail + "?subject=" + encodeURIComponent(subject) + "&body=" + encodeURIComponent(body));
    setPlanning(false);
  }

  // The layout: one scrolling page, photo on top, then the content column
  return (
    <ScrollView style={styles.screen}>
      {/* Hero photo across the full width at the top (a plain photo, no fade: iOS style) */}
      <Image source={friend.photo} style={styles.hero} />
      <View style={styles.content}>
        <BackButton label="Friends" onPress={() => navigation.goBack()} />

        <PopIn>
          <Text style={styles.title}>{friend.name}</Text>
          {/* the friend is the dog; the owner is who you message */}
          <Text style={styles.sub}>
            {friend.breed} · {(tag.meets[friend.id] || 0) > 0 ? activeDog(tag).name + "'s friend since " + friend.friendsSince : "Not met by " + activeDog(tag).name + " yet"}
          </Text>
        </PopIn>

        {/* This friend's dog is lost: a red card with the map */}
        {/* Only drawn when tag.lostFriend is this friend's id. Map jumps to the My Dog tab's
            LiveMap screen; Found tells the tag the dog is safe (the card then disappears). */}
        {tag.lostFriend === friend.id ? (
          <PopIn style={styles.lostCard}>
            <View style={styles.lostTop}>
              <Ionicons name="alert-circle" size={22} color="#FFFFFF" />
              <Text style={styles.lostTitle}>{friend.name} is lost</Text>
            </View>
            <Text style={styles.lostText}>Last seen near Parco Sempione</Text>
            <View style={styles.lostButtons}>
              {/* Two small white capsule buttons; they fade while pressed */}
              <Pressable
                onPress={() => {
                  buzz("light");
                  navigation.navigate("My Dog", { screen: "LiveMap", initial: false });
                }}
                accessibilityLabel="Open the map"
                style={({ pressed }) => [styles.lostButton, { opacity: pressed ? 0.6 : 1 }]}
              >
                <Ionicons name="map" size={16} color={theme.danger} />
                <Text style={styles.lostButtonText}>Map</Text>
              </Pressable>
              <Pressable
                onPress={() => {
                  buzz("light");
                  friendFound();
                }}
                accessibilityLabel={friend.name + " is found"}
                style={({ pressed }) => [styles.lostButton, { opacity: pressed ? 0.6 : 1 }]}
              >
                <Ionicons name="checkmark" size={16} color={theme.danger} />
                <Text style={styles.lostButtonText}>Found</Text>
              </Pressable>
            </View>
          </PopIn>
        ) : null}

        {/* Message: this dog's chat in the Messages tab; Plan a walk: an email to the owner */}
        <PopIn delay={80} style={styles.actions}>
          <Action icon="chatbubble" label="Message" onPress={openChat} />
          <Action icon="walk" label="Plan a walk" onPress={() => setPlanning(!planning)} />
        </PopIn>

        {/* Plan a walk: pick day, time and place → the email app opens with the invitation written */}
        {/* `planning ? card : null` = the card shows only after "Plan a walk" is tapped (it toggles) */}
        {planning ? (
          <PopIn style={styles.planCard}>
            <Chips label="Day" options={WALK_DAYS} value={day} onPick={setDay} />
            <Chips label="Time" options={WALK_TIMES} value={time} onPick={setTime} />
            <Chips label="Place" options={WALK_PLACES} value={place} onPick={setPlace} />
            <PillButton title="Send email" onPress={sendInvite} />
          </PopIn>
        ) : null}

        {/* The photos this dog's owner shared */}
        {/* Tapping opens the Gallery with the friend's id and the back-link label */}
        <PhotoStrip
          photos={dogGallery(tag, friend.id)}
          onPress={() => navigation.navigate("Gallery", { id: friend.id, back: friend.name })}
          empty="No photos yet"
          accessibilityLabel={"Open " + friend.name + "'s photos"}
        />

        {/* Friendship Puzzle: one piece per meeting */}
        {/* tag.meets[friend.id] = how many times the dogs met; "Meet again" adds one (demo) */}
        <View style={styles.funCard}>
          <PuzzleBoard photo={friend.photo} name={friend.name} pieces={tag.meets[friend.id] || 0} size={44} />
          <PillButton title="Meet again" kind="light" onPress={() => meetFriend(friend.id)} />
        </View>

        {/* The owner's contact details (the last row has no line under it) */}
        <Text style={styles.groupTitle}>OWNER</Text>
        <View style={styles.card}>
          <InfoRow label="Name" value={friend.ownerName} />
          <InfoRow label="Phone" value={friend.ownerPhone} valueColor={theme.link} />
          <InfoRow label="Email" value={friend.ownerEmail} valueColor={theme.link} last />
        </View>

        {/* Last walk: nothing if they never walked together; otherwise the first walk in
            the list (walks[0], the newest). It is one white iOS row (green icon, text, "›");
            tapping it opens the Check-ins tab. The row turns grey while pressed. */}
        {walks.length === 0 ? null : (
          <Pressable
            onPress={() => {
              buzz("light");
              navigation.navigate("Check-ins");
            }}
            accessibilityLabel="Open check-ins"
            style={({ pressed }) => [styles.walkRow, pressed ? styles.rowPressed : null]}
          >
            <View style={styles.walkIcon}>
              <Ionicons name="paw" size={18} color="#FFFFFF" />
            </View>
            <View style={styles.walkInfo}>
              <Text style={styles.walkLabel}>Last walk</Text>
              <Text style={styles.walkPlace}>{walks[0].place}</Text>
            </View>
            <Ionicons name="chevron-forward" size={18} color={theme.chevron} />
          </Pressable>
        )}
      </View>
    </ScrollView>
  );
}

// The looks of this screen (used as style={styles.name} above)
const styles = StyleSheet.create({
  // Page (iOS grouped grey) and the top photo
  screen: { flex: 1, backgroundColor: theme.background },
  hero: { width: "100%", height: 300 },
  content: { padding: theme.space, gap: 14 },
  // Large title: 34 pt bold, left aligned (iOS)
  title: { fontSize: 34, fontWeight: "bold", color: theme.text },
  sub: { fontSize: 15, color: theme.muted, marginTop: 4 },
  // Message / Plan a walk tiles side by side (flex: 1 = equal widths, gap = space between)
  actions: { flexDirection: "row", gap: 10 },
  action: { flex: 1, height: 58, borderRadius: theme.radius, backgroundColor: theme.tintLight, alignItems: "center", justifyContent: "center", gap: 3 },
  actionLabel: { fontSize: 12, fontWeight: "500", color: theme.tint },
  // White group (radius 12, no shadow) and the grey 13 pt uppercase header above it
  card: { backgroundColor: theme.card, borderRadius: theme.radius, overflow: "hidden" },
  groupTitle: { fontSize: 13, color: theme.muted, letterSpacing: 0.2, marginBottom: -8, marginLeft: 16 },
  // Friendship Puzzle card: white, rounded, flat (no shadow)
  funCard: { backgroundColor: theme.card, borderRadius: theme.radius, padding: 16, gap: 10 },
  // Last walk row: a white group with one row (min 44 tall); rowPressed = the iOS grey highlight
  walkRow: { flexDirection: "row", alignItems: "center", gap: 12, minHeight: 60, paddingHorizontal: 16, paddingVertical: 8, backgroundColor: theme.card, borderRadius: theme.radius },
  rowPressed: { backgroundColor: "#E5E5EA" },
  // The small green rounded square behind the paw (like an iOS Settings icon)
  walkIcon: {
    width: 30,
    height: 30,
    borderRadius: 7,
    backgroundColor: theme.successLight,
    justifyContent: "center",
    alignItems: "center",
  },
  walkInfo: { flex: 1 },
  walkLabel: { fontSize: 13, color: theme.muted },
  walkPlace: { fontSize: 17, color: theme.text },
  // Red "is lost" card and its white buttons
  lostCard: { backgroundColor: theme.danger, borderRadius: theme.radius, padding: 16, gap: 6 },
  lostTop: { flexDirection: "row", alignItems: "center", gap: 8 },
  lostTitle: { fontSize: 17, fontWeight: "600", color: "#FFFFFF" },
  lostText: { fontSize: 15, color: "#FFE5E3" },
  lostButtons: { flexDirection: "row", gap: 8, marginTop: 6 },
  lostButton: { flexDirection: "row", alignItems: "center", gap: 6, backgroundColor: "#FFFFFF", borderRadius: 999, paddingHorizontal: 14, height: 34 },
  lostButtonText: { fontSize: 15, fontWeight: "600", color: theme.danger },
  // Walk planner card and its chips (flexWrap lets chips continue on the next line)
  planCard: { backgroundColor: theme.card, borderRadius: theme.radius, padding: 16, gap: 14 },
  chipBlock: { gap: 6 },
  // Small grey label above each row of chips, shown in CAPITALS like an iOS section header
  // (textTransform only changes how it looks; the label itself stays "Day", "Time", "Place").
  chipLabel: { fontSize: 13, color: theme.muted, textTransform: "uppercase" },
  chipRow: { flexDirection: "row", flexWrap: "wrap", gap: 6 },
  // Capsules: unpicked = iOS grey fill with black text; picked = orange with white text
  chip: { height: 32, paddingHorizontal: 14, borderRadius: 16, backgroundColor: theme.fill, justifyContent: "center" },
  chipOn: { height: 32, paddingHorizontal: 14, borderRadius: 16, backgroundColor: theme.tint, justifyContent: "center" },
  chipText: { fontSize: 15, color: theme.text },
  chipTextOn: { fontSize: 15, fontWeight: "600", color: "#FFFFFF" },
});
