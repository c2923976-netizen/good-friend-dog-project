// screens/SettingsScreen.js — My Dog › Settings, in the style of iOS:
//   • like Apple's Settings app: large title, profile card at the top, inset grouped lists,
//     small coloured squircle icons, gray values, chevrons, iOS switches
//   • tapping a row turns it light grey while your finger is on it (like a real iPhone list),
//     instead of the row shrinking
//
// WHAT THIS SCREEN SHOWS
//   A "Back to My Dog" link and a big "Settings" title, then grouped white cards:
//   your account, MY DOGS (pick / remove / add a dog), notification switches,
//   tag ID + tag battery, and two demo buttons that fake incoming notifications.
//
// HOW THE USER GETS HERE
//   My Dog tab › the gear at the top right (navigation.navigate("Settings")).
//   It is opened on top of My Dog, so navigation.goBack() returns there.
//
// WHAT DATA IT READS / CHANGES
//   Reads the virtual tag (data/tagSimulator.js): owner name, dogs, chosen dog,
//   notification choices, tag ID, battery. Changes it with setNotify, switchDog,
//   addDog, removeDog and the two demo functions.
//
// KEY IDEAS (plain words)
//   - Screen component: a function that returns the layout (JSX).
//   - navigation: lets us go back or open the Account screen.
//   - State (useState): remembers things like "is the Add a dog form open?".
//   - Subscribing to the tag: a copy of the tag in state, refreshed by onTagChange.
//   - Pressable style function: style={({ pressed }) => ...} gives a different look while the finger
//     is down (grey row background, or a faded link).
//   - StyleSheet: the looks are in `styles` at the bottom.

// useRef = keep a value that survives redraws without causing one (used for the switch animation)
import { useEffect, useRef, useState } from "react";
// Animated = React Native's tool for smooth movement (the switch knob sliding)
import { Animated, Image, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
// The virtual tag: read it, listen to it, and the functions this screen can call
import { getTag, onTagChange, setNotify, friendMeetsLucky, friendGoesLost, switchDog, addDog, removeDog, connectServer, disconnectServer } from "../data/tagSimulator";
// Everyone who can chat (for "I am" in the Server section)
import { CHAT_PEOPLE, chatPerson } from "../data/mock";
import OwnerAvatar from "../components/OwnerAvatar";
// BackButton = the iOS "‹ My Dog" link at the top left
import BackButton from "../components/BackButton";
// buzz = a short vibration on the phone (nothing on the web)
import { buzz } from "../components/Haptics";
// The app's shared iOS colours (theme.tint is the orange accent, theme.link the iOS blue)
import { theme } from "../theme";

// The colours Apple uses in its own Settings app, kept in one object so they are easy to reuse.
// Most of them come from theme.js, so this screen matches the rest of the app.
const IOS = {
  bg: theme.background, // iOS grouped background (light grey)
  card: theme.card, // white groups
  label: theme.text, // black text
  gray: theme.muted, // grey values and hints
  separator: theme.separator, // hairline between rows
  blue: theme.link, // iOS blue: only for text links (Back, Edit, Done, Cancel)
  tint: theme.tint, // the app's orange accent: ticks, "Add a dog", the filled Add button
  green: "#34C759", // iOS system green: the switch when on
  highlight: "#E5E5EA", // the grey a row turns while it is pressed
};

// iOS switch, drawn like the system one: a fat 51 × 31 pill, system green when on,
// a white knob inside that slides across (Animated, W-lifted rule)
// Props: value (on/off), onChange (called with the new on/off), label (for screen readers).
function IosSwitch({ value, onChange, label }) {
  // x is a moving number: 0 = off, 1 = on. useRef keeps the same Animated.Value across redraws.
  const x = useRef(new Animated.Value(value ? 1 : 0)).current;
  // Every time `value` changes ([value] at the end), spring x towards 0 or 1.
  // useNativeDriver: false so the animation also works on the web.
  useEffect(() => {
    Animated.spring(x, { toValue: value ? 1 : 0, friction: 7, tension: 140, useNativeDriver: false }).start();
  }, [value]);
  // interpolate turns x (0..1) into something we can draw: the knob's position (2..22)
  // and the track colour (grey..green), so both move together with x.
  const knobX = x.interpolate({ inputRange: [0, 1], outputRange: [2, 22] });
  const track = x.interpolate({ inputRange: [0, 1], outputRange: ["#E9E9EA", IOS.green] });
  // Tapping sends the opposite value (!value) up to the parent; the parent saves it in the tag.
  return (
    <Pressable onPress={() => onChange(!value)} accessibilityRole="switch" accessibilityState={{ checked: value }} accessibilityLabel={label}>
      <Animated.View style={[styles.switchTrack, { backgroundColor: track }]}>
        <Animated.View style={[styles.switchKnob, { transform: [{ translateX: knobX }] }]} />
      </Animated.View>
    </Pressable>
  );
}

// The grey "pressed" look shared by every tappable row:
// ({ pressed }) => ... is called by Pressable; while the finger is down `pressed` is true.
const rowHighlight = ({ pressed }) => (pressed ? styles.pressed : null);
// The faded "pressed" look for small text links (Edit / Done / Cancel): 0.3 opacity like iOS.
const linkFade = ({ pressed }) => ({ opacity: pressed ? 0.3 : 1 });

// One row of a grouped list: squircle icon · label · value / control · chevron
// Props: icon + color (the small square), label, value (grey text on the right),
// right (any extra thing, e.g. a switch), onPress (makes the row tappable), last (no line under it).
function Row({ icon, color, label, value, right, onPress, last }) {
  // The look of the row, stored in a variable so we can use it twice below.
  // `value ? <Text/> : null` = draw the grey value only if there is one; same for the chevron (›).
  const body = (
    <View style={styles.row}>
      <View style={[styles.icon, { backgroundColor: color }]}>
        <Ionicons name={icon} size={18} color="#FFFFFF" />
      </View>
      <View style={[styles.rowRight, last ? null : styles.separator]}>
        <Text style={styles.label}>{label}</Text>
        {value ? <Text style={styles.value}>{value}</Text> : null}
        {right}
        {onPress ? <Ionicons name="chevron-forward" size={17} color={theme.chevron} /> : null}
      </View>
    </View>
  );
  // No onPress: a plain row (nothing to tap). Otherwise wrap it in a Pressable that turns grey
  // while pressed, with a small "select" vibration when the finger touches it.
  if (!onPress) return body;
  return (
    <Pressable onPress={onPress} onPressIn={() => buzz("select")} accessibilityLabel={label} style={rowHighlight}>
      {body}
    </Pressable>
  );
}

// What each server status looks like: words + dot colour (iOS green / orange / red / grey)
const SERVER_LOOK = {
  online: { text: "Connected", color: "#34C759" },
  connecting: { text: "Connecting…", color: "#FF9500" },
  offline: { text: "Not reachable", color: "#FF3B30" },
  off: { text: "Off (demo chats)", color: "#8E8E93" },
};

// SERVER: connect this phone to the Node-RED server on the laptop, so owners can really chat.
// The address and "I am" are drafts kept here; Connect sends them to the tag (connectServer).
// Props: tag (the live virtual tag).
function ServerSection({ tag }) {
  const s = tag.server;
  // drafts: what is typed / picked before pressing Connect
  const [url, setUrl] = useState(s.url);
  const [me, setMe] = useState(s.me);
  const look = SERVER_LOOK[s.status];
  const on = s.status !== "off";
  // Pick who this phone is. If already connected, reconnect at once as that person.
  function pickMe(id) {
    setMe(id);
    if (on) connectServer(s.url, id);
  }
  // The names of the other owners whose app is open now (e.g. "Ma Wenjun, Yu Haoyang")
  const onlineNames = s.online.map((id) => (chatPerson(id) ? chatPerson(id).ownerName : "?")).join(", ");
  return (
    <View>
      <View style={styles.groupHead}>
        <Text style={styles.groupTitle}>SERVER</Text>
      </View>
      <View style={styles.group}>
        {/* Status row: a coloured dot + words, like iOS "Connected" in Wi-Fi settings */}
        <Row
          icon="cloud"
          color="#5856D6"
          label="Server"
          right={
            <View style={styles.statusBox}>
              <View style={[styles.statusDot, { backgroundColor: look.color }]} />
              <Text style={styles.value}>{look.text}</Text>
            </View>
          }
        />
        {/* Address: the laptop's IPv4 address + :1880 (ipconfig on the laptop shows the IPv4) */}
        <View style={styles.row}>
          <View style={[styles.rowRight, styles.separator, styles.noIcon]}>
            <Text style={styles.fieldLabel}>Address</Text>
            <TextInput
              value={url}
              onChangeText={setUrl}
              placeholder="192.168.1.20:1880"
              placeholderTextColor="#C7C7CC"
              autoCapitalize="none"
              autoCorrect={false}
              keyboardType="url"
              style={styles.fieldInput}
              accessibilityLabel="Server address"
            />
          </View>
        </View>
        {/* I am: who this phone is. Each person = an owner and their dog (CHAT_PEOPLE in mock.js) */}
        {CHAT_PEOPLE.map((p) => (
          <Pressable key={p.id} onPress={() => pickMe(p.id)} onPressIn={() => buzz("select")} accessibilityLabel={"I am " + p.ownerName} style={rowHighlight}>
            <View style={styles.dogRow}>
              <Image source={p.photo} style={styles.personPhoto} />
              <View style={[styles.personRight, styles.separator]}>
                <Text style={styles.label} numberOfLines={1}>
                  {p.ownerName}
                  <Text style={styles.value}>{"  · " + p.name}</Text>
                </Text>
                {me === p.id ? <Ionicons name="checkmark" size={22} color={IOS.tint} /> : null}
              </View>
            </View>
          </Pressable>
        ))}
        {/* Connect (blue, like an iOS action row) or Disconnect (red) */}
        <Pressable
          onPress={() => (on ? disconnectServer() : connectServer(url, me))}
          onPressIn={() => buzz("light")}
          accessibilityLabel={on ? "Disconnect from the server" : "Connect to the server"}
          style={rowHighlight}
        >
          <View style={styles.actionRow}>
            <Text style={[styles.actionText, on ? { color: theme.danger } : null]}>{on ? "Disconnect" : "Connect"}</Text>
          </View>
        </Pressable>
      </View>
      {/* Grey footnote under the group (iOS style): who is online, or how to start the server */}
      <Text style={styles.foot}>
        {s.status === "online"
          ? onlineNames !== ""
            ? "Online now: " + onlineNames
            : "Connected. Open the app on a second phone as another owner to chat."
          : "On the laptop: server folder → npm start. Phones must be on the same Wi-Fi as the laptop."}
      </Text>
    </View>
  );
}

// The screen itself; { navigation } comes from React Navigation.
export default function SettingsScreen({ navigation }) {
  // Subscribe to the virtual tag: a copy in state, and the tag calls setTag on every change
  // (useEffect with [] = do this once, when the screen appears)
  const [tag, setTag] = useState(getTag());
  useEffect(() => {
    onTagChange(setTag);
  }, []);
  // true when the battery is under 10% (used for the red empty-battery icon)
  const low = tag.battery < 10;

  // My dogs: edit mode (remove) and the inline "Add a dog" form
  const [editingDogs, setEditingDogs] = useState(false);
  const [adding, setAdding] = useState(false);
  const [newName, setNewName] = useState("");
  const [newBreed, setNewBreed] = useState("");
  // "Add" pressed: ignore it if the name is empty (trim() removes spaces at the ends),
  // otherwise add the dog to the tag, clear the two boxes and close the form.
  function saveNewDog() {
    if (newName.trim() === "") return;
    addDog(newName.trim(), newBreed.trim());
    setNewName("");
    setNewBreed("");
    setAdding(false);
  }

  // The layout: one scrolling page with a back link, the title and several white groups
  return (
    <ScrollView style={styles.page} contentContainerStyle={styles.screen}>
      {/* iOS navigation bar: blue back link (goBack = close this screen, show the one under it).
          BackButton already says "Back to My Dog" to screen readers. */}
      <BackButton label="My Dog" onPress={() => navigation.goBack()} />
      <Text style={styles.title}>Settings</Text>

      {/* Your account (like Apple Account): your own name, phone, email → Account screen */}
      {/* `ownerName || "Your name"` shows a placeholder when no name has been typed yet */}
      {/* The white group stays still; only the row inside turns grey while pressed. */}
      <View style={styles.group}>
        <Pressable onPress={() => navigation.navigate("Account")} onPressIn={() => buzz("light")} accessibilityLabel="Your account" style={rowHighlight}>
          <View style={styles.profile}>
            <OwnerAvatar name={tag.profile.ownerName} photo={tag.profile.ownerPhoto} size={60} />
            <View style={styles.flex}>
              <Text style={styles.name}>{tag.profile.ownerName || "Your name"}</Text>
              <Text style={styles.sub} numberOfLines={1}>
                Phone, email
              </Text>
            </View>
            <Ionicons name="chevron-forward" size={17} color={theme.chevron} />
          </View>
        </Pressable>
      </View>

      {/* My dogs: tap one to show it in the app (orange tick); Edit → red minus to remove; + Add a dog */}
      <View>
        {/* Group heading "MY DOGS" + an Edit / Done link (only when there is more than one dog,
            because the last dog can never be removed) */}
        <View style={styles.groupHead}>
          <Text style={styles.groupTitle}>MY DOGS</Text>
          {tag.dogs.length > 1 ? (
            <Pressable onPress={() => setEditingDogs(!editingDogs)} onPressIn={() => buzz("light")} accessibilityLabel={editingDogs ? "Done editing dogs" : "Edit dogs"} style={linkFade} hitSlop={8}>
              <Text style={styles.groupLink}>{editingDogs ? "Done" : "Edit"}</Text>
            </Pressable>
          ) : null}
        </View>
        <View style={styles.group}>
          {/* tag.dogs.map draws one row per dog. `shown` = is this the dog shown in the app?
              Tapping a row switches to that dog (but does nothing while editing).
              While editing, a red minus appears on the left to remove the dog.
              The orange tick (the app's tint) is drawn only for the shown dog, and not while editing. */}
          {tag.dogs.map((d) => {
            const shown = d.id === tag.activeDogId;
            return (
              <Pressable key={d.id} onPress={() => (editingDogs ? null : switchDog(d.id))} onPressIn={() => buzz("select")} accessibilityLabel={"Show " + d.name} style={rowHighlight}>
                <View style={styles.dogRow}>
                  {editingDogs && tag.dogs.length > 1 ? (
                    <Pressable onPress={() => removeDog(d.id)} onPressIn={() => buzz("light")} accessibilityLabel={"Remove " + d.name} style={({ pressed }) => ({ opacity: pressed ? 0.6 : 1 })} hitSlop={6}>
                      <Ionicons name="remove-circle" size={24} color={theme.danger} />
                    </Pressable>
                  ) : null}
                  <Image source={d.photo} style={styles.dogPhoto} />
                  <View style={[styles.dogRight, styles.separator]}>
                    <View style={styles.flex}>
                      <Text style={styles.dogName}>{d.name}</Text>
                      <Text style={styles.dogSub}>
                        {d.breed} · Tag {d.tagId}
                      </Text>
                    </View>
                    {shown && !(editingDogs && tag.dogs.length > 1) ? <Ionicons name="checkmark" size={22} color={IOS.tint} /> : null}
                  </View>
                </View>
              </Pressable>
            );
          })}

          {/* Add a dog: name + breed, inline */}
          {/* `adding ? form : button`: when adding, show the two text boxes with Cancel / Add
              (Add is faded while the name is empty); otherwise show the "+ Add a dog" row,
              which opens the form and leaves edit mode. */}
          {adding ? (
            <View style={styles.addForm}>
              <TextInput value={newName} onChangeText={setNewName} placeholder="Name" placeholderTextColor={IOS.gray} style={styles.addInput} accessibilityLabel="New dog's name" />
              <TextInput value={newBreed} onChangeText={setNewBreed} placeholder="Breed" placeholderTextColor={IOS.gray} style={styles.addInput} accessibilityLabel="New dog's breed" />
              <View style={styles.addButtons}>
                {/* Cancel: a blue text link (iOS uses blue for Cancel) */}
                <Pressable onPress={() => setAdding(false)} onPressIn={() => buzz("light")} accessibilityLabel="Cancel adding" style={linkFade} hitSlop={8}>
                  <Text style={styles.cancel}>Cancel</Text>
                </Pressable>
                {/* Add: a small filled orange capsule; it fades to 0.6 while pressed */}
                <Pressable
                  onPress={saveNewDog}
                  onPressIn={() => buzz("light")}
                  accessibilityLabel="Add this dog"
                  style={({ pressed }) => [styles.addButton, newName.trim() === "" ? styles.addButtonOff : pressed ? { opacity: 0.6 } : null]}
                >
                  <Text style={styles.addButtonText}>Add</Text>
                </Pressable>
              </View>
            </View>
          ) : (
            <Pressable onPress={() => { setAdding(true); setEditingDogs(false); }} onPressIn={() => buzz("light")} accessibilityLabel="Add a dog" style={rowHighlight}>
              <View style={styles.addRow}>
                <Ionicons name="add-circle" size={24} color={IOS.tint} />
                <Text style={styles.addText}>Add a dog</Text>
              </View>
            </Pressable>
          )}
        </View>
      </View>
      {/* Notifications: two switches. Each one saves its on/off in the tag with setNotify
          ("meet" = a dog meets yours, "lost" = a friend's dog is lost). */}
      <View style={styles.group}>
        <Row icon="paw" color="#34C759" label="Dog meets" right={<IosSwitch value={tag.notify.meet} onChange={(on) => setNotify("meet", on)} label="Dog meets notifications" />} />
        <Row icon="alert" color="#FF3B30" label="Lost dogs" right={<IosSwitch value={tag.notify.lost} onChange={(on) => setNotify("lost", on)} label="Lost dog notifications" />} last />
      </View>

      {/* The tag: its ID and battery level (information only, no tapping) */}
      <View style={styles.group}>
        <Row icon="pricetag" color="#FF9500" label="Tag" value={tag.tagId} />
        {/* The level the tag reports (read only; the Tag demo has the low-battery test) */}
        <Row
          icon={low ? "battery-dead" : tag.battery < 50 ? "battery-half" : "battery-full"}
          color={low ? "#FF3B30" : "#34C759"}
          label="Tag battery"
          value={tag.battery + "%"}
          last
        />
      </View>

      {/* Server: real chats between phones (Node-RED on the laptop) */}
      <ServerSection tag={tag} />

      {/* Demo buttons, so the team can show notifications without a second phone */}
      <View style={styles.group}>
        {/* Demo: another owner taps Lucky's tag → this phone receives the notification */}
        <Row icon="notifications" color="#FF2D55" label="Test notification" onPress={friendMeetsLucky} />
        {/* Demo: a friend's dog is reported lost → this phone gets the alert */}
        <Row icon="alert" color="#FF3B30" label="Test lost alert" onPress={friendGoesLost} last />
      </View>
    </ScrollView>
  );
}

// The looks of this screen. StyleSheet.create lets the JSX use style={styles.name}.
const styles = StyleSheet.create({
  // Page, title, white groups (the back link is drawn by BackButton)
  page: { flex: 1, backgroundColor: IOS.bg },
  screen: { paddingHorizontal: 16, paddingTop: 50, paddingBottom: 30, gap: 20 },
  // Large title: 34 bold, left aligned (iOS). The negative margins pull it close to the back link.
  title: { fontSize: 34, fontWeight: "bold", color: IOS.label, marginTop: -12, marginBottom: -6 },
  // White group: rounded 12, no shadow; overflow "hidden" keeps the grey press highlight inside the corners.
  group: { backgroundColor: IOS.card, borderRadius: 12, overflow: "hidden" },
  // The grey a tappable row turns while the finger is on it
  pressed: { backgroundColor: IOS.highlight },
  profile: { flexDirection: "row", alignItems: "center", gap: 14, paddingHorizontal: 16, paddingVertical: 12 },
  flex: { flex: 1 },
  name: { fontSize: 22, fontWeight: "600", color: IOS.label },
  sub: { fontSize: 14, color: IOS.gray, marginTop: 2 },
  // One Row: icon square on the left, the rest (label, value, chevron) on the right with a thin line under it
  row: { flexDirection: "row", alignItems: "center", paddingLeft: 16 },
  icon: { width: 29, height: 29, borderRadius: 7, alignItems: "center", justifyContent: "center", marginRight: 14 },
  rowRight: { flex: 1, flexDirection: "row", alignItems: "center", gap: 8, minHeight: 44, paddingRight: 16 },
  separator: { borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: IOS.separator },
  label: { flex: 1, fontSize: 17, color: IOS.label },
  // iOS switch: 51 × 31 pill with a 27 px white knob (the knob's tiny shadow is part of the real iOS switch)
  switchTrack: { width: 51, height: 31, borderRadius: 16, justifyContent: "center" },
  switchKnob: {
    width: 27,
    height: 27,
    borderRadius: 14,
    backgroundColor: "#FFFFFF",
    shadowColor: "#000000",
    shadowOpacity: 0.2,
    shadowRadius: 3,
    shadowOffset: { width: 0, height: 2 },
  },
  value: { fontSize: 17, color: IOS.gray },
  // MY DOGS: heading, dog rows, the "+ Add a dog" row and the add form
  // Section header: 13 pt, grey, capitals (iOS)
  groupHead: { flexDirection: "row", justifyContent: "space-between", alignItems: "flex-end", paddingHorizontal: 16, marginBottom: 6 },
  groupTitle: { fontSize: 13, color: IOS.gray, letterSpacing: 0.2 },
  groupLink: { fontSize: 15, color: IOS.blue },
  dogRow: { flexDirection: "row", alignItems: "center", gap: 12, paddingLeft: 16 },
  dogPhoto: { width: 44, height: 44, borderRadius: 22 },
  dogRight: { flex: 1, flexDirection: "row", alignItems: "center", gap: 8, minHeight: 64, paddingRight: 16 },
  dogName: { fontSize: 17, fontWeight: "600", color: IOS.label },
  dogSub: { fontSize: 13, color: IOS.gray, marginTop: 1 },
  addRow: { flexDirection: "row", alignItems: "center", gap: 12, paddingLeft: 26, minHeight: 50 },
  addText: { fontSize: 17, color: IOS.tint },
  addForm: { padding: 16, gap: 10 },
  // Text boxes in the form: iOS grey fill, radius 10
  addInput: { height: 42, borderRadius: 10, backgroundColor: IOS.bg, paddingHorizontal: 12, fontSize: 17, color: IOS.label, outlineStyle: "none" },
  addButtons: { flexDirection: "row", justifyContent: "flex-end", alignItems: "center", gap: 18 },
  cancel: { fontSize: 17, color: IOS.blue },
  // Filled orange capsule (the app's tint); faded to 0.4 while the name is empty
  addButton: { backgroundColor: IOS.tint, borderRadius: 999, paddingHorizontal: 20, height: 36, justifyContent: "center" },
  addButtonOff: { opacity: 0.4 },
  addButtonText: { fontSize: 16, fontWeight: "600", color: "#FFFFFF" },
  // SERVER section
  statusBox: { flexDirection: "row", alignItems: "center", gap: 6 },
  statusDot: { width: 9, height: 9, borderRadius: 5 },
  noIcon: { marginLeft: 0 },
  fieldLabel: { width: 80, flexShrink: 0, fontSize: 17, color: IOS.label },
  // minWidth 0 lets a long address scroll inside the box; outlineStyle "none" hides the web focus ring
  fieldInput: { flex: 1, minWidth: 0, fontSize: 17, color: IOS.label, textAlign: "right", paddingVertical: 10, outlineStyle: "none" },
  personPhoto: { width: 32, height: 32, borderRadius: 16 },
  personRight: { flex: 1, flexDirection: "row", alignItems: "center", gap: 8, minHeight: 48, paddingRight: 16 },
  actionRow: { minHeight: 46, justifyContent: "center", paddingHorizontal: 16 },
  actionText: { fontSize: 17, color: IOS.blue },
  foot: { fontSize: 13, color: IOS.gray, paddingHorizontal: 16, marginTop: 6 },
});
