// screens/MyDogScreen.js — Tab "My Dog": logo, photo, Normal / Lost switch, info, photos, the tag light, tip
//
// WHAT THIS SCREEN SHOWS
//   The home page of the app. From top to bottom: the logo + title with a gear (Settings),
//   a search bar (Tips), the dog's photo card, the Normal / Lost switch, an info card
//   (vaccine, owner, phone) you can edit in place, a strip of photos, the tag card
//   (which colour the real tag shows), the tip of the day, and two buttons (Live map, Tag demo).
//
// HOW THE USER GETS HERE
//   It is the first tab in the bottom tab bar ("My Dog"). It is the first screen of the
//   My Dog "stack" (a pile of screens: Settings, Tips, Lost... open on top of it and
//   "goBack" returns here).
//
// WHAT DATA IT READS / CHANGES
//   Everything comes from the virtual tag (data/tagSimulator.js), a pretend version of the
//   real hardware. The screen READS it with getTag() and CHANGES it by calling functions
//   such as setStatus, setTagMode, setProfile and setDogPhoto.
//
// KEY IDEAS (plain words)
//   - Screen component: a function that returns what to draw (JSX, the HTML-like code).
//   - navigation: an object React Navigation gives every screen; navigation.navigate("Name")
//     opens another screen.
//   - State (useState): a value the screen remembers; when it changes, the screen redraws.
//   - Subscribing to the tag: we keep a copy of the tag in state and ask the tag to call
//     setTag every time it changes, so the screen always shows the latest values.
//   - StyleSheet: all the looks (sizes, colours, spacing) are kept at the bottom in `styles`.

// useEffect = run some code after the screen appears; useState = remember a value
import { useEffect, useState } from "react";
// The basic building blocks from React Native (boxes, text, pictures, scrolling, text boxes)
import { Image, ScrollView, StyleSheet, Text, TextInput, View } from "react-native";
// LinearGradient = a box whose colour fades from one colour to another
import { LinearGradient } from "expo-linear-gradient";
// Ionicons = a ready-made set of small icons (gear, camera, map...)
import { Ionicons } from "@expo/vector-icons";
// theme = the app's shared colours and spacing (one place to change the look)
import { theme } from "../theme";
import { TAG_MODES } from "../data/mock";
// The virtual tag: read it (getTag), listen to it (onTagChange) and change it (the set... functions).
// "setMode as setTagMode" just gives setMode a clearer local name on this screen.
import { getTag, onTagChange, setMode as setTagMode, setStatus, setProfile, setDogPhoto, activeDog } from "../data/tagSimulator";
// Our own reusable pieces (components) that this screen is built from
import { TAG_COLOURS } from "../components/TagScreen";
import TagModePicker from "../components/TagModePicker";
import PhotoStrip from "../components/PhotoStrip";
import pickPhoto from "../components/pickPhoto";
import { DogLogo } from "../components/Brand";
import { BlinkLed, PopIn, PressScale } from "../components/Motion";
import { tipOfTheDay } from "../data/explore";

// What each colour on the tag means (when the tag shows it by itself). Tapping one sends it to the tag now.
const MODE_MEANING = { friend: "Meets a friend", identity: "Every day", lost: "Reported lost", checkin: "Park or vet" };

// Normal / Lost, always at hand under the photo. Lost: the tag flashes red with "I AM LOST" and friends are alerted.
// A small sub-component (a piece of screen with its own function). It gets two "props"
// (inputs) from the parent: `lost` (true/false) and `onChange` (a function to call when tapped).
// It does not change anything itself; it just tells the parent "the user picked normal / lost"
// (data goes down as props, events go up as callbacks).
function StatusSwitch({ lost, onChange }) {
  // Two halves side by side. `lost ? A : B` is a ternary: "if lost, use A, otherwise B".
  // It picks which half is highlighted and which colours the icon and text get.
  return (
    <View style={styles.statusTrack}>
      <PressScale onPress={() => onChange("normal")} accessibilityLabel="Status: normal" scaleTo={0.96} outerStyle={styles.flex} style={[styles.statusItem, lost ? null : styles.statusNormalOn]}>
        <Ionicons name="home" size={17} color={lost ? "#8E8E93" : "#248A3D"} />
        <Text style={lost ? styles.statusText : styles.statusTextNormal}>Normal</Text>
      </PressScale>
      <PressScale onPress={() => onChange("lost")} accessibilityLabel="Status: lost" scaleTo={0.96} haptic="heavy" outerStyle={styles.flex} style={[styles.statusItem, lost ? styles.statusLostOn : null]}>
        <Ionicons name="alert-circle" size={18} color={lost ? "#FFFFFF" : "#FF3B30"} />
        <Text style={lost ? styles.statusTextLost : styles.statusText}>Lost</Text>
      </PressScale>
    </View>
  );
}

// Short month names for the tip card's date. getMonth() gives 0..11, so MONTHS[0] = "JAN".
const MONTHS = ["JAN", "FEB", "MAR", "APR", "MAY", "JUN", "JUL", "AUG", "SEP", "OCT", "NOV", "DEC"];

// The info rows on My Dog (icon, colour, label, field). All of them are edited here (Edit → Done):
// the vaccine is saved on the dog, owner and phone on your account (the same as Settings › your account).
// Keeping the rows in a list means the card is drawn with one .map() instead of copying the
// same code three times. `key` is the name of the field in the data.
const INFO = [
  { key: "vaccine", label: "Vaccine", icon: "shield-checkmark-outline", color: "#34A853" },
  { key: "ownerName", label: "Owner", icon: "person-outline", color: "#E8782F" },
  { key: "ownerPhone", label: "Phone", icon: "call-outline", color: "#0A84FF" },
];

// How fast the LED blinks in each mode (milliseconds per blink; 0 = steady)
const LED_SPEED = { friend: 0, identity: 2400, lost: 500, checkin: 900 };

// The leading picture of a card row + its texts
// (A helper for a "picture · texts · arrow" row. It is not used on this screen at the
// moment, but kept so it can be reused.) `small ? <Text/> : null` means: only draw the
// small line if there is one; null = draw nothing.
function RowContent({ left, title, sub, small }) {
  return (
    <View style={styles.row}>
      {left}
      <View style={styles.rowInfo}>
        {small ? <Text style={styles.rowSub}>{small}</Text> : null}
        <Text style={styles.rowTitle}>{title}</Text>
        {sub ? <Text style={styles.rowSub}>{sub}</Text> : null}
      </View>
      <Text style={styles.arrow}>›</Text>
    </View>
  );
}

// The screen itself. "export default" lets App.js import it and put it in the tab bar.
// { navigation } is given to us by React Navigation, so we can open other screens.
export default function MyDogScreen({ navigation }) {
  // A copy of the (virtual) tag; it calls setTag at every change
  // useState(getTag()) starts the copy with the tag's current values.
  const [tag, setTag] = useState(getTag());
  // useEffect with [] runs once, when the screen first appears. Here we "subscribe":
  // we hand setTag to the tag, and the tag calls it whenever something changes
  // (another screen, a timer, a demo button...). Calling setTag redraws this screen.
  useEffect(() => {
    onTagChange(setTag);
  }, []);
  // Today's date (for the tip card) and today's tip (a new one each day)
  const today = new Date();
  const tip = tipOfTheDay();

  // Editing Lucky's info on the page: a draft copy while typing, saved with Done
  const [editing, setEditing] = useState(false);
  const dog = activeDog(tag); // the dog chosen in Settings › My dogs
  // the values in the info card: the vaccine is the dog's, owner and phone are the owner's
  // `...tag.profile` (spread) copies every field of the profile into a new object,
  // then we add the dog's vaccine next to them.
  const info = { ...tag.profile, vaccine: dog.vaccine };
  // `editing` = are the text boxes open? `draft` = what the user has typed so far
  // (kept apart so nothing is saved until Done is pressed).
  const [draft, setDraft] = useState(info);
  // Edit pressed: start the draft from the saved values and open the text boxes
  function startEditing() {
    setDraft(info);
    setEditing(true);
  }
  // Done pressed: send the draft to the tag (the "real" data) and close the text boxes
  function saveInfo() {
    // setProfile puts the vaccine on the dog and the owner's name + phone on the account
    setProfile({ vaccine: draft.vaccine, ownerName: draft.ownerName, ownerPhone: draft.ownerPhone });
    setEditing(false);
  }

  // Normal / Lost: Lost opens the Lost screen (map, strangers' taps, Found)
  // `lost` is true when the chosen dog is reported lost
  const lost = dog.status === "lost";
  // Called by the switch. Lost: mark the dog lost (if it is not already) and open the Lost
  // screen. Normal: only change something if the dog was lost (so tapping Normal twice does nothing).
  function changeStatus(status) {
    if (status === "lost") {
      if (!lost) setStatus("lost");
      navigation.navigate("Lost");
    } else if (lost) setStatus("normal");
  }
  // A colour on the tag card: Lost works like the switch; the others light up the tag now (not while lost)
  function chooseMode(id) {
    if (id === "lost") changeStatus("lost");
    else if (!lost) setTagMode(id);
  }

  // A new profile photo: the file picker on the web (the photo library on a phone, see pickPhoto)
  // `async` / `await`: picking a photo takes time (the user is choosing), so we wait for the
  // answer. If the user cancels, `photo` is empty and we change nothing.
  async function changePhoto() {
    const photo = await pickPhoto();
    if (photo) setDogPhoto(photo);
  }

  // What to draw. ScrollView = the page can scroll up and down when it is taller than the phone.
  // PopIn (our Motion helper) makes each section fade/pop in; `delay` staggers them one after another.
  return (
    <ScrollView style={styles.screen}>
      <View style={styles.content}>
        {/* Header: the logo + "My Dog" on the left, the Settings gear on the right */}
        <PopIn style={styles.header}>
          <View style={styles.brand}>
            <DogLogo size={42} />
            <Text style={styles.title}>My Dog</Text>
          </View>
          <View style={styles.headerButtons}>
            {/* Settings: a gear (messages have their own tab) */}
            <PressScale onPress={() => navigation.navigate("Settings")} accessibilityLabel="Settings" scaleTo={0.85} style={styles.gear}>
              <Ionicons name="settings-outline" size={24} color="#3A3A3C" />
            </PressScale>
          </View>
        </PopIn>

        {/* Search bar: opens the Tips screen */}
        <PressScale onPress={() => navigation.navigate("Tips")} accessibilityLabel="Search dog tips" scaleTo={0.98} style={styles.searchBar}>
          <Ionicons name="search" size={18} color="#B4530F" />
          <Text style={styles.searchText}>Search tips</Text>
        </PressScale>

        {/* Photo card with the name on a dark fade; tap to edit the profile */}
        {/* The dark fade (LinearGradient) sits over the bottom of the photo so the white name is readable.
            The age line says "year" for 1 and "years" otherwise (a ternary). */}
        <PopIn delay={80}>
          <PressScale style={styles.photoCard} onPress={() => navigation.navigate("EditProfile")} accessibilityLabel={"Edit " + dog.name + "'s profile"} scaleTo={0.97}>
            <Image source={dog.photo} style={styles.photo} />
            <LinearGradient colors={["rgba(0,0,0,0)", "rgba(0,0,0,0.65)"]} style={styles.photoFade}>
              <View style={styles.photoNames}>
                <Text style={styles.dogName} numberOfLines={1}>{dog.name}</Text>
                <Text style={styles.dogSub} numberOfLines={1}>
                  {dog.breed} · {dog.age} {String(dog.age) === "1" ? "year" : "years"}
                </Text>
              </View>
              <View style={styles.vaccinePill}>
                <Ionicons name="shield-checkmark" size={13} color="#FFFFFF" />
                <Text style={styles.vaccineText} numberOfLines={1}>{dog.vaccine}</Text>
              </View>
            </LinearGradient>
            {/* Change the profile photo (camera button, top right) */}
            <PressScale onPress={changePhoto} accessibilityLabel={"Change " + dog.name + "'s photo"} scaleTo={0.85} outerStyle={styles.cameraSpot} style={styles.camera}>
              <Ionicons name="camera" size={19} color="#FFFFFF" />
            </PressScale>
          </PressScale>
        </PopIn>

        {/* Normal / Lost, one tap away */}
        <PopIn delay={100}>
          <StatusSwitch lost={lost} onChange={changeStatus} />
        </PopIn>

        {/* Lucky's key facts, edited right here (Edit → type → Done) */}
        {/* INFO.map draws one row per item of the INFO list. `i > 0 ? line : null` puts a thin
            line between rows (not above the first). While editing, each row shows a TextInput;
            typing makes a NEW draft object ({ ...draft, [row.key]: t } = copy the draft and
            replace just this one field). Otherwise the row shows the saved value as text.
            The bottom button says Edit or Done and calls startEditing or saveInfo. */}
        <PopIn delay={120} style={styles.whiteGroup}>
          {INFO.map((row, i) => (
            <View key={row.key}>
              {i > 0 ? <View style={styles.line} /> : null}
              <View style={styles.whiteRow}>
                <Ionicons name={row.icon} size={22} color={row.color} />
                <Text style={styles.infoLabel}>{row.label}</Text>
                {editing ? (
                  <TextInput
                    value={draft[row.key]}
                    onChangeText={(t) => setDraft({ ...draft, [row.key]: t })}
                    style={styles.infoInput}
                    accessibilityLabel={row.label}
                    placeholder={row.label}
                    placeholderTextColor="#C7C7CC"
                  />
                ) : (
                  <Text style={styles.infoValue} numberOfLines={1}>{info[row.key]}</Text>
                )}
              </View>
            </View>
          ))}
          <View style={styles.line} />
          <PressScale onPress={editing ? saveInfo : startEditing} accessibilityLabel={editing ? "Save Lucky's info" : "Edit Lucky's info"} scaleTo={0.98} style={styles.editRow}>
            <Text style={styles.editText}>{editing ? "Done" : "Edit"}</Text>
          </PressScale>
        </PopIn>

        {/* Photos: the owner's gallery of this dog (friends can see it too) */}
        {/* `dog.gallery || []` = use the gallery, or an empty list if there is none yet.
            Tapping opens the Gallery screen; we pass only the dog's id (+ the back-link label)
            as params, and the Gallery screen finds the dog itself. */}
        <PopIn delay={140}>
          <PhotoStrip
            photos={dog.gallery || []}
            onPress={() => navigation.navigate("Gallery", { id: dog.id, back: "My Dog" })}
            empty="Add the first photo"
            accessibilityLabel={"Open " + dog.name + "'s photos"}
          />
        </PopIn>

        {/* The real tag on the collar: the light it shows now, what each colour means, tap one to set it */}
        <PopIn delay={160} style={styles.tagCard}>
          {/* Top line: a blinking light in the tag's current colour, "LUCKY'S TAG", and the battery.
              The battery icon is picked with two ternaries: under 10% empty, under 50% half, else full. */}
          <View style={styles.tagTop}>
            <BlinkLed color={tag.led} speed={LED_SPEED[tag.mode]} size={10} />
            <Text style={styles.tagLabel}>{dog.name.toUpperCase()}'S TAG</Text>
            <Ionicons name={tag.battery < 10 ? "battery-dead" : tag.battery < 50 ? "battery-half" : "battery-full"} size={18} color={tag.battery < 10 ? "#D2604F" : "#8E8E93"} />
            <Text style={styles.tagBattery}>{tag.battery}%</Text>
          </View>
          {/* The team's TAG design: icons + a TAG bar that opens at the chosen mode (a lost dog's tag stays Lost) */}
          <TagModePicker selected={tag.mode} onSelect={chooseMode} dimOthers={lost} />
          {/* The current mode's name in its colour + what it means. TAG_MODES.find(...) looks up
              the mode whose id matches tag.mode, to get its label. */}
          <Text style={styles.modeLine}>
            <Text style={[styles.modeLineName, { color: TAG_COLOURS[tag.mode] }]}>{TAG_MODES.find((m) => m.id === tag.mode).label}</Text>
            {"  " + MODE_MEANING[tag.mode]}
          </Text>
          <Text style={styles.tagHint}>Tap a mode to set the light on the tag</Text>
        </PopIn>

        {/* Daily dog tip with today's date (a new tip every day) */}
        {/* Tapping it opens Tips with { query: tip.title }, so the Tips screen starts searched for this tip */}
        <PopIn delay={200}>
          <PressScale onPress={() => navigation.navigate("Tips", { query: tip.title })} accessibilityLabel="Open the daily dog tip" scaleTo={0.97} style={styles.tipShadow}>
            <View style={styles.tipCard}>
              <LinearGradient colors={["#7A4524", "#B4530F"]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.tipDate}>
                <Text style={styles.tipDay}>{today.getDate()}</Text>
                <Text style={styles.tipMonth}>{MONTHS[today.getMonth()]}</Text>
              </LinearGradient>
              <View style={styles.rowInfo}>
                <Text style={styles.tipLabel}>TIP OF THE DAY</Text>
                <Text style={styles.rowTitle}>{tip.title}</Text>
              </View>
            </View>
          </PressScale>
        </PopIn>

        {/* Plain white buttons (no backgrounds): live map, tag demo (Lost is the switch under the photo) */}
        <PopIn delay={240} style={styles.whiteGroup}>
          <PressScale onPress={() => navigation.navigate("LiveMap")} accessibilityLabel="Open the live map" scaleTo={0.98} style={styles.whiteRow}>
            <Ionicons name="map-outline" size={22} color="#34A853" />
            <Text style={styles.whiteText}>Live map</Text>
            <Text style={styles.arrow}>›</Text>
          </PressScale>
          <View style={styles.line} />
          <PressScale onPress={() => navigation.navigate("TagDemo")} accessibilityLabel="Open the virtual tag demo" scaleTo={0.98} style={styles.whiteRow}>
            <BlinkLed color={tag.led} speed={LED_SPEED[tag.mode]} size={14} />
            <Text style={styles.whiteText}>Tag demo</Text>
            <Text style={styles.arrow}>›</Text>
          </PressScale>
        </PopIn>
      </View>
    </ScrollView>
  );
}

// All the looks of this screen in one place. StyleSheet.create checks them and lets us
// write style={styles.title} in the JSX above. Numbers are sizes in points (like pixels).
// flexDirection "row" = children side by side; gap = space between children;
// flex: 1 = take all the space left over.
// Note: a few styles below (badge..., mode..., led..., tagScreen, thumb, mapIcon, tagIcon, day...)
// are left over from earlier designs and are not used by the JSX right now.
const styles = StyleSheet.create({
  // Page and header
  screen: { flex: 1, backgroundColor: theme.background },
  content: { padding: theme.space, paddingTop: 54, gap: 12, paddingBottom: 30 },
  header: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  brand: { flexDirection: "row", alignItems: "center", gap: 10 },
  title: { fontSize: 34, fontWeight: "bold", color: theme.text },
  gear: { width: 40, height: 40, borderRadius: 20, backgroundColor: "#FFFFFF", alignItems: "center", justifyContent: "center" },
  headerButtons: { flexDirection: "row", gap: 8 },
  badgeDot: { position: "absolute", top: -3, right: -3, minWidth: 18, height: 18, borderRadius: 9, backgroundColor: "#FF3B30", alignItems: "center", justifyContent: "center", paddingHorizontal: 4, borderWidth: 2, borderColor: "#F5F5F7" },
  badgeText: { fontSize: 10, fontWeight: "bold", color: "#FFFFFF" },
  // White cards with rows (the info card and the bottom buttons)
  whiteGroup: { backgroundColor: "#FFFFFF", borderRadius: theme.radius },
  whiteRow: { flexDirection: "row", alignItems: "center", gap: 14, minHeight: 56, paddingHorizontal: 16 },
  whiteText: { flex: 1, fontSize: 17, fontWeight: "600", color: theme.text },
  redText: { color: "#FF3B30" },
  // the label keeps its size; the value / text box takes the rest and never grows past the card (minWidth 0)
  infoLabel: { flexShrink: 0, width: 78, fontSize: 17, fontWeight: "600", color: theme.text },
  infoValue: { flex: 1, minWidth: 0, fontSize: 17, color: "#8E8E93", textAlign: "right" },
  infoInput: { flex: 1, minWidth: 0, width: "100%", fontSize: 17, color: theme.text, textAlign: "right", paddingVertical: 6, borderBottomWidth: 1, borderBottomColor: "#FFD3A1", outlineStyle: "none" },
  editRow: { minHeight: 48, alignItems: "center", justifyContent: "center" },
  editText: { fontSize: 17, fontWeight: "600", color: "#E8782F" },
  // the thin grey line between rows (hairlineWidth = the thinnest line the screen can draw)
  line: { height: StyleSheet.hairlineWidth, backgroundColor: "#D1D1D6", marginLeft: 52 },
  // Search bar: a white pill (borderRadius 999 = fully round ends)
  searchBar: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    height: 44,
    borderRadius: 999,
    paddingHorizontal: 14,
    backgroundColor: "#FFFFFF",
    borderWidth: 2,
    borderColor: "#FFD3A1",
  },
  searchText: { flex: 1, fontSize: 15, color: "#B9A08A" },
  // Tip of the day card (shadow on the outside, the date square on the left)
  tipShadow: { borderRadius: theme.radius, shadowColor: "#50280A", shadowOpacity: 0.1, shadowRadius: 14, shadowOffset: { width: 0, height: 8 } },
  tipCard: { flexDirection: "row", alignItems: "center", gap: 14, backgroundColor: "#FFF4E6", borderRadius: theme.radius, padding: 12, borderWidth: 1, borderColor: "#FFE0B8" },
  tipDate: { width: 58, height: 64, borderRadius: 16, alignItems: "center", justifyContent: "center" },
  tipDay: { fontSize: 26, fontWeight: "bold", color: "#FFFFFF" },
  tipMonth: { fontSize: 11, fontWeight: "bold", color: "#FFE0B8", letterSpacing: 1 },
  tipLabel: { fontSize: 11, fontWeight: "bold", color: "#E8782F", letterSpacing: 0.5, marginBottom: 2 },
  // Photo card: overflow "hidden" cuts the photo to the rounded corners;
  // photoFade uses position "absolute" to sit on top of the photo, stuck to its bottom edge
  photoCard: {
    height: 200,
    borderRadius: theme.radiusLarge,
    overflow: "hidden",
    backgroundColor: theme.line,
    shadowColor: "#50280A",
    shadowOpacity: 0.18,
    shadowRadius: 16,
    shadowOffset: { width: 0, height: 10 },
  },
  photo: { width: "100%", height: "100%" },
  photoFade: {
    position: "absolute",
    left: 0,
    right: 0,
    bottom: 0,
    paddingTop: 50,
    padding: 16,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-end",
  },
  dogName: { fontSize: 28, fontWeight: "bold", color: "#FFFFFF" },
  dogSub: { fontSize: 15, color: "#F5F5F7" },
  photoNames: { flexShrink: 1, minWidth: 0, marginRight: 10 },
  vaccinePill: { flexDirection: "row", alignItems: "center", gap: 5, maxWidth: "50%", backgroundColor: "rgba(255,255,255,0.25)", borderRadius: 999, paddingHorizontal: 10, paddingVertical: 6 },
  vaccineText: { flexShrink: 1, fontSize: 12, fontWeight: "bold", color: "#FFFFFF" },
  // Tag card (top line with light + battery, the mode line, the hint)
  tagCard: { backgroundColor: theme.card, borderRadius: theme.radiusLarge, padding: 14, gap: 10 },
  tagTop: { flexDirection: "row", alignItems: "center", gap: 8, paddingHorizontal: 2 },
  tagLabel: { flex: 1, fontSize: 13, fontWeight: "bold", color: "#8E8E93", letterSpacing: 0.3 },
  tagBattery: { fontSize: 13, fontWeight: "600", color: "#8E8E93" },
  modeLine: { fontSize: 15, color: theme.muted, textAlign: "center" },
  modeLineName: { fontWeight: "bold" },
  tagHint: { fontSize: 12, color: "#8E8E93", textAlign: "center" },
  // the four colours, two a row
  modeGrid: { flexDirection: "row", flexWrap: "wrap", marginHorizontal: -4 },
  modeCell: { width: "50%", padding: 4 },
  mode: { flexDirection: "row", alignItems: "center", gap: 10, minHeight: 52, paddingHorizontal: 12, borderRadius: 14, borderWidth: 1.5, borderColor: "#3A3A3C", backgroundColor: "#2C2C2E" },
  modeOff: { opacity: 0.35 },
  modeDot: { width: 14, height: 14, borderRadius: 7 },
  modeName: { fontSize: 15, fontWeight: "bold", color: "#F5F5F7" },
  modeMeaning: { fontSize: 12, color: theme.darkMuted, marginTop: 1 },
  flex: { flex: 1 },
  // Normal / Lost switch: white track, the chosen side green-white (Normal) or red (Lost)
  statusTrack: { flexDirection: "row", gap: 4, padding: 4, borderRadius: 999, backgroundColor: "#FFFFFF" },
  statusItem: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 7, height: 44, borderRadius: 999 },
  statusNormalOn: { backgroundColor: "#E8F5EC" },
  statusLostOn: { backgroundColor: "#FF3B30" },
  statusText: { fontSize: 16, fontWeight: "600", color: "#8E8E93" },
  statusTextNormal: { fontSize: 16, fontWeight: "bold", color: "#248A3D" },
  statusTextLost: { fontSize: 16, fontWeight: "bold", color: "#FFFFFF" },
  // The round camera button, pinned to the photo's top-right corner
  cameraSpot: { position: "absolute", top: 12, right: 12 },
  camera: { width: 38, height: 38, borderRadius: 19, backgroundColor: "rgba(0,0,0,0.35)", alignItems: "center", justifyContent: "center", borderWidth: 1, borderColor: "rgba(255,255,255,0.5)" },
  ledRow: { flexDirection: "row", alignItems: "center", gap: 8 },
  ledText: { fontSize: 13, color: theme.darkMuted },
  tagScreen: { backgroundColor: theme.tagScreen, color: "#1C1C1E", borderRadius: 12, padding: 14, fontSize: 15, fontWeight: "bold" },
  row: { flexDirection: "row", alignItems: "center", gap: 14 },
  rowInfo: { flex: 1 },
  rowTitle: { fontSize: 17, fontWeight: "bold", color: theme.text },
  rowSub: { fontSize: 13, color: theme.muted },
  arrow: { fontSize: 28, color: "#AEAEB2" },
  thumb: { width: 52, height: 52, borderRadius: 14 },
  badge: { position: "absolute", right: -6, bottom: -6, width: 26, height: 26, borderRadius: 13, borderWidth: 2, borderColor: "#FFFFFF" },
  mapIcon: { width: 52, height: 52, borderRadius: 14, backgroundColor: "#34A853", alignItems: "center", justifyContent: "center" },
  tagIcon: { width: 52, height: 52, borderRadius: 16, backgroundColor: "#F2893B", alignItems: "center", justifyContent: "center" },
  dayShadow: {
    borderRadius: theme.radius,
    marginBottom: 12,
    shadowColor: "#E8782F",
    shadowOpacity: 0.35,
    shadowRadius: 14,
    shadowOffset: { width: 0, height: 8 },
  },
  dayCard: { flexDirection: "row", alignItems: "center", gap: 14, borderRadius: theme.radius, paddingHorizontal: 16, minHeight: 70 },
  dayIcon: { fontSize: 30 },
  dayTitle: { fontSize: 18, fontWeight: "bold", color: "#FFFFFF" },
  daySub: { fontSize: 13, color: "#FFF4E6" },
  dayArrow: { fontSize: 28, color: "#FFF4E6" },
});
