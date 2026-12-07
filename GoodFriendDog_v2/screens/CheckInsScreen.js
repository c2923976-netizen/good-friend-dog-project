// screens/CheckInsScreen.js — Tab "Check-ins": two numbers, a filter and the list
//
// WHAT THIS SCREEN SHOWS
//   A "Check-ins" title, two stat cards (number of walks, next vet visit), an editor for the
//   vet visit that opens when you tap that card, a walk calendar, a Walks / Vet switch,
//   and the list of check-ins (walks with photos, vet visits with a booking button).
//
// HOW THE USER GETS HERE
//   The "Check-ins" tab in the bottom tab bar (also from a friend's "Last walk" card).
//   This screen receives no navigation props because it opens nothing itself.
//
// WHAT DATA IT READS / CHANGES
//   Reads the check-in log and the next vet visit from the virtual tag (data/tagSimulator.js).
//   Changes them with setNextVet (vet visit) and addWalkPhoto (a photo on a walk).
//   Friend photos and the vet's web address come from data/mock.js.
//
// KEY IDEAS (plain words)
//   - Screen component: a function that returns the layout (JSX).
//   - State (useState): the chosen filter, whether the vet editor is open, what is typed.
//   - Subscribing to the tag: a copy of the tag in state, refreshed by onTagChange, so a new
//     check-in made elsewhere (e.g. in the Tag demo) shows up here at once.
//   - filter / map: make a shorter list, then draw one row per item.
//   - StyleSheet: the looks are in `styles` at the bottom.

import { useEffect, useState } from "react";
// Linking = open a web page or another app (used for the vet's booking page)
import { Image, Linking, ScrollView, StyleSheet, Text, TextInput, View } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { Ionicons } from "@expo/vector-icons";
import { theme } from "../theme";
import { FRIENDS, VET_URL } from "../data/mock";
import { getTag, onTagChange, setNextVet, addWalkPhoto, activeDog } from "../data/tagSimulator";
import Segmented from "../components/Segmented";
import FurCard from "../components/FurCard";
import PillButton from "../components/PillButton";
import { PopIn, PressScale } from "../components/Motion";
import WalkCalendar from "../components/WalkCalendar";

// Quick picks for the next vet visit: in 1 week, 2 weeks, 1 month, 3 months
const DAY_NAMES = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const MONTH_NAMES = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
// inDays(n): the date n days from today as friendly text, e.g. inDays(7) → "Mon 14 Dec".
// setDate(getDate() + n) moves the date forward; JavaScript handles the end of the month for us.
function inDays(n) {
  const d = new Date();
  d.setDate(d.getDate() + n);
  return DAY_NAMES[d.getDay()] + " " + d.getDate() + " " + MONTH_NAMES[d.getMonth()];
}
const VET_DATE_PICKS = [inDays(7), inDays(14), inDays(30), inDays(90)];
const VET_TIME_PICKS = ["09:00", "11:30", "15:00", "17:30"];

// Only two kinds of check-in, so no "All" (team review)
// The options of the Walks / Vet switch: `id` is what we compare with each check-in's type
const FILTERS = [
  { id: "walk", label: "Walks" },
  { id: "vet", label: "Vet" },
];

// One row of the list as a fur card.
// A walk with a friend shows the friend's photo + a small Lucky badge, and the walk's photos;
// a vet visit is blue, with a link to the clinic's page to book the next appointment.
// Props: checkin (the item to show), index (its place in the list, for the pop-in delay),
// dogPhoto (my dog's photo, passed in because this child component has no `tag` of its own).
function CheckInRow({ checkin, index, dogPhoto }) {
  // Is it a walk? If so, look for a friend whose name appears in the text (find returns
  // the first match, or undefined). A vet visit never has a friend (null).
  const walk = checkin.type === "walk";
  const friend = walk ? FRIENDS.find((f) => checkin.sub.includes(f.name)) : null;
  // The walk's photos, or an empty list if it has none
  const photos = checkin.photos || [];
  // index * 60 = each row pops in 60 ms after the one above it
  return (
    <PopIn delay={index * 60}>
      {/* The card's colour: the friend's fur colour, else green for a walk, else blue for the vet */}
      <FurCard fur={friend ? friend.fur : walk ? "#9BD3A8" : "#9CC8F5"} photo={friend ? friend.photo : null}>
        <View style={styles.row}>
          {/* Left picture: with a friend, the friend's photo with my dog as a small badge;
              without one, a coloured square with a paw (walk) or first-aid kit (vet) */}
          {friend ? (
            <View>
              <Image source={friend.photo} style={styles.thumb} />
              <Image source={dogPhoto} style={styles.badge} />
            </View>
          ) : (
            <View style={[styles.iconBox, { backgroundColor: walk ? "#34A853" : "#0A84FF" }]}>
              <Ionicons name={walk ? "paw" : "medkit"} size={24} color="#FFFFFF" />
            </View>
          )}
          <View style={styles.rowInfo}>
            <Text style={styles.place}>{checkin.place}</Text>
            <Text style={styles.rowSub}>{checkin.sub}</Text>
          </View>
        </View>

        {/* Walk: the photos taken on the walk + a tile to add one */}
        {/* A sideways-scrolling row; photos.map draws one picture per photo
            (the index i is used as the key because photos have no id) */}
        {walk ? (
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.photos}>
            {photos.map((p, i) => (
              <Image key={i} source={p} style={styles.walkPhoto} />
            ))}
            <PressScale onPress={() => addWalkPhoto(checkin.id)} accessibilityLabel={"Add a photo to the walk at " + checkin.place} scaleTo={0.9} style={styles.addPhoto}>
              <Ionicons name="camera" size={22} color="#34A853" />
            </PressScale>
          </ScrollView>
        ) : (
          // Vet: open the clinic's page to book (the booking itself happens there)
          // `checkin.url || VET_URL` = this visit's own link if it has one, else the default clinic
          <PressScale onPress={() => Linking.openURL(checkin.url || VET_URL)} accessibilityLabel={"Book an appointment at " + checkin.place} scaleTo={0.95} style={styles.book}>
            <Ionicons name="calendar" size={16} color="#FFFFFF" />
            <Text style={styles.bookText}>Book appointment</Text>
          </PressScale>
        )}
      </FurCard>
    </PopIn>
  );
}

// The screen itself
export default function CheckInsScreen() {
  // Which list is shown: "walk" or "vet" (starts on walks)
  const [filter, setFilter] = useState("walk");
  // The check-in log lives in the (virtual) tag: new check-ins appear at the top
  // Subscribe: keep a copy of the tag and let the tag call setTag on every change
  // (useEffect with [] = run once when the screen appears)
  const [tag, setTag] = useState(getTag());
  useEffect(() => {
    onTagChange(setTag);
  }, []);
  // A short name for the list of check-ins
  const CHECKINS = tag.checkins;

  // Editing the next vet visit (the card at the top right)
  const [editingVet, setEditingVet] = useState(false);
  const [vetDate, setVetDate] = useState("");
  const [vetTime, setVetTime] = useState("");
  // vetDate / vetTime = what is typed in the editor; vetError = show "Pick a date"?
  const [vetError, setVetError] = useState(false);

  // Tap on the vet card: fill the editor with the saved visit and open it
  // (or close it if it is already open: !editingVet flips true/false)
  function openVet() {
    setVetDate(tag.nextVet.date);
    setVetTime(tag.nextVet.time);
    setVetError(false);
    setEditingVet(!editingVet);
  }

  // Save pressed: a date is required (show the error and stop if it is empty);
  // otherwise save the visit in the tag and close the editor
  function saveVet() {
    if (vetDate.trim() === "") {
      setVetError(true);
      return;
    }
    setNextVet(vetDate.trim(), vetTime.trim());
    setEditingVet(false);
  }

  // filter makes a new array: only walks or only vet (W5S2)
  const shown = CHECKINS.filter((c) => c.type === filter);
  // How many walks in total (for the orange number card); .length = how many items
  const walks =CHECKINS.filter((c) => c.type === "walk").length;
  // New check-ins get id = Date.now(), so "made today" = id after midnight
  const now = new Date();
  const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();

  return (
    // The whole page scrolls (ScrollView + map)
    <ScrollView style={styles.page} contentContainerStyle={styles.screen} keyboardShouldPersistTaps="handled">
      <Text style={styles.title}>Check-ins</Text>

      {/* The two stat cards side by side: orange "Walks" number, white "Next vet" card */}
      <View style={styles.stats}>
        <LinearGradient colors={["#FFC07A", "#F2893B", "#E8782F"]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.statDark}>
          <Text style={styles.statNumber}>{walks}</Text>
          <Text style={styles.statLabelDark}>Walks</Text>
        </LinearGradient>
        {/* Next vet visit: tap to set or change it */}
        <View style={styles.half}>
        <PressScale onPress={openVet} accessibilityLabel="Change the next vet visit" scaleTo={0.96} style={[styles.statLight, editingVet ? styles.statLightOn : null]}>
          <View style={styles.vetTop}>
            <Ionicons name="medkit" size={18} color="#0A84FF" />
            <Ionicons name={editingVet ? "close" : "pencil"} size={15} color="#8E8E93" />
          </View>
          {/* No date saved: "Not set". Otherwise the date, plus the time only if there is one.
              <> ... </> is an empty wrapper that groups two texts without adding a box. */}
          {tag.nextVet.date === "" ? (
            <Text style={styles.statEmpty}>Not set</Text>
          ) : (
            <>
              <Text style={styles.statDate} numberOfLines={2}>{tag.nextVet.date}</Text>
              {tag.nextVet.time !== "" ? <Text style={styles.statTime}>{tag.nextVet.time}</Text> : null}
            </>
          )}
          <Text style={styles.statLabel}>Next vet</Text>
        </PressScale>
        </View>
      </View>

      {/* The editor opens under the cards */}
      {/* Only drawn while editingVet is true. For the date and the time: a text box to type in,
          then a row of quick-pick chips (map draws one chip per pick; the chosen one is blue).
          Typing or picking a date also hides the error. Below: Save, Cancel, and Remove
          (Remove only shows when a visit is already saved; it saves an empty date). */}
      {editingVet ? (
        <PopIn style={styles.vetEditor}>
          <Text style={styles.formLabel}>Date</Text>
          <View style={[styles.inputBox, vetError ? styles.inputBoxError : null]}>
            <Ionicons name="calendar-outline" size={17} color="#0A84FF" />
            <TextInput value={vetDate} onChangeText={(t) => { setVetDate(t); setVetError(false); }} placeholder="Date" placeholderTextColor="#B0B0B5" style={styles.input} accessibilityLabel="Vet visit date" />
          </View>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.picks}>
            {VET_DATE_PICKS.map((p) => (
              <PressScale key={p} onPress={() => { setVetDate(p); setVetError(false); }} accessibilityLabel={"Vet date " + p} scaleTo={0.9} style={vetDate === p ? styles.pickOn : styles.pick}>
                <Text style={vetDate === p ? styles.pickTextOn : styles.pickText}>{p}</Text>
              </PressScale>
            ))}
          </ScrollView>
          {vetError ? <Text style={styles.error}>Pick a date</Text> : null}

          <Text style={styles.formLabel}>Time</Text>
          <View style={styles.inputBox}>
            <Ionicons name="time-outline" size={17} color="#0A84FF" />
            <TextInput value={vetTime} onChangeText={setVetTime} placeholder="Time" placeholderTextColor="#B0B0B5" style={styles.input} accessibilityLabel="Vet visit time" />
          </View>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.picks}>
            {VET_TIME_PICKS.map((p) => (
              <PressScale key={p} onPress={() => setVetTime(p)} accessibilityLabel={"Vet time " + p} scaleTo={0.9} style={vetTime === p ? styles.pickOn : styles.pick}>
                <Text style={vetTime === p ? styles.pickTextOn : styles.pickText}>{p}</Text>
              </PressScale>
            ))}
          </ScrollView>

          <PillButton title="Save" onPress={saveVet} />
          <View style={styles.vetLinks}>
            <PressScale onPress={() => setEditingVet(false)} accessibilityLabel="Cancel" scaleTo={0.95}>
              <Text style={styles.cancel}>Cancel</Text>
            </PressScale>
            {tag.nextVet.date !== "" ? (
              <PressScale onPress={() => { setNextVet("", ""); setEditingVet(false); }} accessibilityLabel="Remove the vet visit" scaleTo={0.95}>
                <Text style={styles.remove}>Remove</Text>
              </PressScale>
            ) : null}
          </View>
        </PopIn>
      ) : null}

      {/* Walk calendar: today is walked once a walk check-in was made today */}
      {/* .some(...) = true if at least one check-in is a walk made after midnight today */}
      <WalkCalendar walkedToday={CHECKINS.some((c) => c.type === "walk" && c.id > startOfToday)} />

      {/* The Walks / Vet switch: tapping one calls setFilter, which redraws the list below */}
      <Segmented options={FILTERS} selected={filter} onSelect={setFilter} />

      {/* The list: an empty message if there is nothing, else one CheckInRow per check-in
          (map over the filtered list; `key` helps React tell the rows apart) */}
      <View>
        {shown.length === 0 ? (
          <Text style={styles.empty}>Nothing yet</Text>
        ) : (
          shown.map((item, index) => <CheckInRow key={item.id} checkin={item} index={index} dogPhoto={activeDog(tag).photo} />)
        )}
      </View>
    </ScrollView>
  );
}

// The looks of this screen (used as style={styles.name} above).
// A few (section, list, hint) are not used right now and are left from earlier versions.
const styles = StyleSheet.create({
  // Page and title
  page: { flex: 1, backgroundColor: theme.background },
  screen: { padding: theme.space, paddingTop: 54, paddingBottom: 30, gap: 12 },
  title: { fontSize: 34, fontWeight: "bold", color: theme.text },
  // The two stat cards (Walks, Next vet)
  stats: { flexDirection: "row", gap: 12 },
  statDark: { flex: 1, borderRadius: theme.radius, padding: 16, shadowColor: "#E8782F", shadowOpacity: 0.35, shadowRadius: 14, shadowOffset: { width: 0, height: 8 } },
  statLight: { flex: 1, minHeight: 128, backgroundColor: theme.card, borderRadius: theme.radius, padding: 16, shadowColor: "#50280A", shadowOpacity: 0.08, shadowRadius: 12, shadowOffset: { width: 0, height: 6 } },
  statNumber: { fontSize: 44, fontWeight: "bold", color: "#FFFFFF" },
  half: { flex: 1 },
  statLightOn: { borderWidth: 2, borderColor: "#0A84FF" },
  vetTop: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  statDate: { fontSize: 20, lineHeight: 24, fontWeight: "bold", color: "#0A84FF", marginTop: 6 },
  statTime: { fontSize: 15, fontWeight: "600", color: "#0A84FF" },
  statEmpty: { fontSize: 22, fontWeight: "bold", color: "#C7C7CC", marginTop: 6 },
  statLabelDark: { fontSize: 13, color: "#FFF4E6", marginTop: 8 },
  statLabel: { fontSize: 12, color: theme.muted, marginTop: 6 },
  // The vet editor: text boxes, quick-pick chips, error, Cancel / Remove links
  vetEditor: { backgroundColor: theme.card, borderRadius: theme.radius, padding: 14, gap: 8, borderWidth: 1, borderColor: "#D6E8FB" },
  formLabel: { fontSize: 13, fontWeight: "600", color: theme.muted },
  inputBox: { flexDirection: "row", alignItems: "center", gap: 8, height: 44, paddingHorizontal: 12, borderRadius: 12, backgroundColor: "#FFFFFF", borderWidth: 1, borderColor: "#E0E0E5" },
  inputBoxError: { borderColor: theme.dangerLight },
  input: { flex: 1, height: 42, fontSize: 16, color: theme.text, outlineStyle: "none" },
  picks: { gap: 6, paddingRight: 6 },
  pick: { height: 30, paddingHorizontal: 12, borderRadius: 15, backgroundColor: "#E5F0FC", justifyContent: "center" },
  pickOn: { height: 30, paddingHorizontal: 12, borderRadius: 15, backgroundColor: "#0A84FF", justifyContent: "center" },
  pickText: { fontSize: 13, fontWeight: "600", color: "#0A6ACC" },
  pickTextOn: { fontSize: 13, fontWeight: "bold", color: "#FFFFFF" },
  error: { fontSize: 12, color: theme.danger },
  vetLinks: { flexDirection: "row", justifyContent: "center", gap: 28 },
  cancel: { fontSize: 15, color: theme.muted, padding: 4 },
  remove: { fontSize: 15, color: theme.danger, padding: 4 },
  section: { fontSize: 13, fontWeight: "bold", color: theme.muted, marginTop: 6 },
  list: { flex: 1 },
  empty: { color: theme.muted, fontSize: 16, textAlign: "center", marginTop: 20 },
  // One check-in row (picture, texts, walk photos, the blue "Book appointment" pill)
  row: { flexDirection: "row", alignItems: "center", gap: 14, minHeight: 52 },
  thumb: { width: 52, height: 52, borderRadius: 14 },
  badge: { position: "absolute", right: -6, bottom: -6, width: 26, height: 26, borderRadius: 13, borderWidth: 2, borderColor: "#FFFFFF" },
  iconBox: { width: 52, height: 52, borderRadius: 14, justifyContent: "center", alignItems: "center" },
  rowInfo: { flex: 1 },
  place: { fontSize: 17, fontWeight: "bold", color: theme.text },
  rowSub: { fontSize: 14, color: theme.muted, marginTop: 2 },
  hint: { fontSize: 13, color: theme.muted },
  photos: { gap: 8, paddingTop: 12 },
  walkPhoto: { width: 64, height: 64, borderRadius: 12 },
  addPhoto: { width: 64, height: 64, borderRadius: 12, borderWidth: 2, borderStyle: "dashed", borderColor: "#9BD3A8", backgroundColor: "#FFFFFF", alignItems: "center", justifyContent: "center" },
  book: { flexDirection: "row", alignItems: "center", gap: 6, alignSelf: "flex-start", marginTop: 12, backgroundColor: "#0A84FF", borderRadius: 999, paddingHorizontal: 14, height: 34 },
  bookText: { fontSize: 14, fontWeight: "bold", color: "#FFFFFF" },
});
