// screens/CheckInsScreen.js — Tab "Check-ins": two numbers, the walk calendar, a filter and the list
//
// WHAT THIS SCREEN SHOWS (iOS style)
//   A large "Check-ins" title with the dog's name, two white stat cards (number of walks, next vet visit),
//   the walk calendar, an iOS segmented control (Walks / Vet) and the list of check-ins
//   (walks with photos, vet visits with a "Book Appointment" button).
//   Booking happens INSIDE the app, in an iOS sheet that slides up from the bottom (Cancel · title · Book).
//
// WHY THE BOOKING IS IN THE APP NOW (team feedback: "the Vet card disappears after Book Appointment")
//   The old button opened the clinic's web page with Linking.openURL. On an iPhone that leaves the app and
//   jumps to Safari / Google Maps, so the Vet card (and the whole app) vanished from the screen. Now the
//   button opens a sheet on top of this screen: pick a day and a time, tap Book, and the sheet closes with
//   the Vet card still there, showing the new date. The clinic's website is still one row inside the sheet.
//
// HOW THE USER GETS HERE
//   The "Check-ins" tab in the bottom tab bar (also from a friend's "Last walk" card).
//
// WHAT DATA IT READS / CHANGES
//   Reads the dog on show's check-ins and next vet visit from the virtual tag (data/tagSimulator.js).
//   Each of the owner's dogs has its own check-ins: switching dog in Settings changes this whole screen.
//   Changes them with setNextVet (vet visit) and addWalkPhoto (a photo on a walk).
//
// KEY IDEAS (plain words)
//   - State (useState): the chosen filter, whether the booking sheet is open, the day / time picked in it.
//   - Subscribing to the tag: a copy of the tag in state, refreshed by onTagChange.
//   - filter / map: make a shorter list, then draw one row per item.
//   - Animated: the sheet slides up (translateY) and the dark backdrop fades in, driven by one number.

import { useEffect, useRef, useState } from "react";
// Linking = open a web page or another app (only for the clinic's website row in the sheet)
import { Animated, Easing, Image, Linking, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { theme } from "../theme";
import { FRIENDS, VET_URL } from "../data/mock";
import { getTag, onTagChange, setNextVet, addWalkPhoto, activeDog, switchDog } from "../data/tagSimulator";
import Segmented from "../components/Segmented";
import FurCard from "../components/FurCard";
import PillButton from "../components/PillButton";
import { PopIn, PressScale } from "../components/Motion";
import WalkCalendar from "../components/WalkCalendar";
import { buzz } from "../components/Haptics";

// Quick picks for the vet visit: in 1 week, 2 weeks, 1 month, 3 months
const DAY_NAMES = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const MONTH_NAMES = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
// inDays(n): the date n days from today as friendly text, e.g. inDays(7) → "Mon 14 Dec".
// setDate(getDate() + n) moves the date forward; JavaScript handles the end of the month for us.
function inDays(n) {
  const d = new Date();
  d.setDate(d.getDate() + n);
  return DAY_NAMES[d.getDay()] + " " + d.getDate() + " " + MONTH_NAMES[d.getMonth()];
}
const VET_DATE_PICKS = [
  { label: "In 1 week", date: inDays(7) },
  { label: "In 2 weeks", date: inDays(14) },
  { label: "In 1 month", date: inDays(30) },
  { label: "In 3 months", date: inDays(90) },
];
const VET_TIME_PICKS = ["09:00", "11:30", "15:00", "17:30"];

// Only two kinds of check-in, so no "All" (team review)
const FILTERS = [
  { id: "walk", label: "Walks" },
  { id: "vet", label: "Vet" },
];

// How many walks a dog has. The dog on show keeps its check-ins at the top of the tag (tag.checkins);
// every other dog keeps them packed in its own `state` (see switchDog in tagSimulator.js).
// A brand-new dog that was never shown has no state yet, so it has 0 walks.
function walksOf(tag, dog) {
  const list = dog.id === tag.activeDogId ? tag.checkins : dog.state ? dog.state.checkins : [];
  return list.filter((c) => c.type === "walk").length;
}

// MY DOGS strip: every dog the owner has, the same list (names, breeds, how many) as Settings › MY DOGS.
// It reads tag.dogs, so a dog added in Settings shows up here at once. Tap a dog to show ITS walks.
// Props: tag (the live virtual tag).
function MyDogsStrip({ tag }) {
  const count = tag.dogs.length;
  return (
    <View>
      {/* Section header like iOS: "MY DOGS · 2" (the ternary writes "DOG" for exactly one) */}
      <Text style={styles.groupTitle}>{count === 1 ? "MY DOG" : "MY DOGS · " + count}</Text>
      {/* horizontal = a row that scrolls sideways when there are many dogs */}
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.dogStrip}>
        {tag.dogs.map((d) => {
          const on = d.id === tag.activeDogId; // is this the dog on show?
          const walks = walksOf(tag, d);
          return (
            <Pressable
              key={d.id}
              onPress={() => {
                buzz("select");
                switchDog(d.id); // the whole page (walks, calendar, vet) switches to this dog
              }}
              accessibilityLabel={"Show " + d.name + "'s walks"}
              style={({ pressed }) => [styles.dogCard, on ? styles.dogCardOn : null, pressed ? styles.statPressed : null]}
            >
              <Image source={d.photo} style={styles.dogPhoto} />
              <View style={styles.flex}>
                <Text style={styles.dogName} numberOfLines={1}>{d.name}</Text>
                <Text style={styles.dogBreed} numberOfLines={1}>{d.breed}</Text>
                <Text style={styles.dogWalks}>{walks} {walks === 1 ? "walk" : "walks"}</Text>
              </View>
              {/* the orange tick marks the dog on show (like the tick in Settings) */}
              {on ? <Ionicons name="checkmark-circle" size={20} color={theme.tint} /> : null}
            </Pressable>
          );
        })}
      </ScrollView>
    </View>
  );
}

// One row of the list as a white iOS card.
// A walk with a friend shows the friend's round photo + a small badge of my dog, and the walk's photos;
// a vet visit has a blue icon and a "Book Appointment" button that opens the booking sheet.
// Props: checkin (the item), index (its place, for the pop-in delay), dogPhoto (my dog's photo),
// onBook (opens the booking sheet), nextVet (the booked visit, shown on vet rows).
function CheckInRow({ checkin, index, dogPhoto, onBook, nextVet }) {
  const walk = checkin.type === "walk";
  // A walk: look for a friend whose name appears in the text (find returns the first match, or undefined)
  const friend = walk ? FRIENDS.find((f) => checkin.sub.includes(f.name)) : null;
  const photos = checkin.photos || [];
  return (
    <PopIn delay={index * 60}>
      <FurCard>
        <View style={styles.row}>
          {friend ? (
            <View>
              <Image source={friend.photo} style={styles.thumb} />
              <Image source={dogPhoto} style={styles.badge} />
            </View>
          ) : (
            // iOS-style "squircle" icon: a coloured rounded square with a white symbol
            <View style={[styles.iconBox, { backgroundColor: walk ? "#34C759" : "#007AFF" }]}>
              <Ionicons name={walk ? "paw" : "medkit"} size={22} color="#FFFFFF" />
            </View>
          )}
          <View style={styles.rowInfo}>
            <Text style={styles.place}>{checkin.place}</Text>
            <Text style={styles.rowSub}>{checkin.sub}</Text>
          </View>
        </View>

        {/* Walk: the photos taken on the walk + a tile to add one (a sideways-scrolling row) */}
        {walk ? (
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.photos}>
            {photos.map((p, i) => (
              <Image key={i} source={p} style={styles.walkPhoto} />
            ))}
            <PressScale onPress={() => addWalkPhoto(checkin.id)} accessibilityLabel={"Add a photo to the walk at " + checkin.place} scaleTo={0.9} style={styles.addPhoto}>
              <Ionicons name="camera" size={22} color={theme.tint} />
            </PressScale>
          </ScrollView>
        ) : (
          // Vet: the booked visit (if any) and the button that opens the booking sheet IN the app
          <View style={styles.vetBottom}>
            {nextVet.date !== "" ? (
              <Text style={styles.booked}>
                <Ionicons name="checkmark-circle" size={14} color="#34C759" /> Booked: {nextVet.date}
                {nextVet.time ? ", " + nextVet.time : ""}
              </Text>
            ) : null}
            <Pressable onPress={onBook} accessibilityLabel={"Book an appointment at " + checkin.place} style={({ pressed }) => [styles.book, { opacity: pressed ? 0.6 : 1 }]}>
              <Ionicons name="calendar" size={15} color="#007AFF" />
              <Text style={styles.bookText}>{nextVet.date !== "" ? "Change Appointment" : "Book Appointment"}</Text>
            </Pressable>
          </View>
        )}
      </FurCard>
    </PopIn>
  );
}

// The booking sheet: slides up from the bottom over a dimmed screen, like an iOS "page sheet".
// Props: open (show it?), clinic (the clinic's name), nextVet (the visit already booked), onClose.
// It keeps its own draft (day + time) and only saves when Book is tapped.
function BookingSheet({ open, clinic, nextVet, onClose }) {
  const [date, setDate] = useState(nextVet.date);
  const [time, setTime] = useState(nextVet.time || VET_TIME_PICKS[2]);
  const [other, setOther] = useState(""); // a date typed by hand ("Other date")
  // `shown` keeps the sheet drawn until its closing animation has finished
  const [shown, setShown] = useState(open);
  // One number for the animation: 0 = hidden (sheet below the screen), 1 = fully open
  const slide = useRef(new Animated.Value(0)).current;

  // When `open` changes: reset the draft from the saved visit and slide in, or slide out and then hide.
  useEffect(() => {
    if (open) {
      setDate(nextVet.date);
      setTime(nextVet.time || VET_TIME_PICKS[2]);
      setOther("");
      setShown(true);
      // Slide up smoothly, no bounce (team feedback: the old spring wobbled). timing = a fixed-length move;
      // Easing.out(Easing.cubic) starts fast and slows down gently at the end, like a real iOS sheet.
      Animated.timing(slide, { toValue: 1, duration: 320, easing: Easing.out(Easing.cubic), useNativeDriver: false }).start();
    } else {
      // Slide down: Easing.in(Easing.cubic) starts slowly and speeds up as it leaves the screen
      Animated.timing(slide, { toValue: 0, duration: 240, easing: Easing.in(Easing.cubic), useNativeDriver: false }).start(() => setShown(false));
    }
  }, [open]);

  if (!shown) return null;
  // The chosen day: a typed "Other date" wins over the quick picks
  const day = other.trim() !== "" ? other.trim() : date;
  // Book: save the visit in the tag (the Vet card and the rows update at once), a success haptic, close
  function book() {
    if (day === "") return;
    setNextVet(day, time);
    buzz("success");
    onClose();
  }
  // Remove the booked visit
  function remove() {
    setNextVet("", "");
    onClose();
  }
  // interpolate: slide 0 → the sheet 700 px lower (off screen), 1 → in place; the backdrop 0 → 40 % black
  const y = slide.interpolate({ inputRange: [0, 1], outputRange: [700, 0] });
  const dim = slide.interpolate({ inputRange: [0, 1], outputRange: ["rgba(0,0,0,0)", "rgba(0,0,0,0.4)"] });

  return (
    <View style={StyleSheet.absoluteFill}>
      {/* the dark backdrop: tapping it closes the sheet (like iOS) */}
      <Animated.View style={[StyleSheet.absoluteFill, { backgroundColor: dim }]}>
        <Pressable style={styles.flex} onPress={onClose} accessibilityLabel="Close" />
      </Animated.View>
      <Animated.View style={[styles.sheet, { transform: [{ translateY: y }] }]}>
        {/* the little grabber bar at the top of every iOS sheet */}
        <View style={styles.grabber} />
        {/* the sheet's navigation bar: Cancel · title · Book */}
        <View style={styles.sheetBar}>
          <Pressable onPress={onClose} accessibilityLabel="Cancel booking" hitSlop={8}>
            <Text style={styles.barButton}>Cancel</Text>
          </Pressable>
          <Text style={styles.sheetTitle}>Book Appointment</Text>
          <Pressable onPress={book} accessibilityLabel="Book this appointment" hitSlop={8} disabled={day === ""}>
            <Text style={[styles.barButton, styles.barBold, day === "" ? styles.barOff : null]}>Book</Text>
          </Pressable>
        </View>

        <ScrollView contentContainerStyle={styles.sheetBody} keyboardShouldPersistTaps="handled">
          {/* the clinic, like the header of an iOS form */}
          <View style={styles.clinic}>
            <View style={[styles.iconBox, { backgroundColor: "#007AFF" }]}>
              <Ionicons name="medkit" size={22} color="#FFFFFF" />
            </View>
            <View style={styles.flex}>
              <Text style={styles.place}>{clinic}</Text>
              <Text style={styles.rowSub}>Vet check-up</Text>
            </View>
          </View>

          {/* DAY: an inset-grouped list, a blue tick on the chosen row (iOS "checkmark" list) */}
          <Text style={styles.groupTitle}>DAY</Text>
          <View style={styles.group}>
            {VET_DATE_PICKS.map((p, i) => {
              const on = other.trim() === "" && date === p.date;
              return (
                <Pressable
                  key={p.date}
                  onPress={() => {
                    buzz("select");
                    setDate(p.date);
                    setOther("");
                  }}
                  accessibilityLabel={p.label + ", " + p.date}
                  style={({ pressed }) => [styles.listRow, pressed ? styles.listPressed : null]}
                >
                  <View style={[styles.listInner, styles.listLine]}>
                    <Text style={styles.listLabel}>{p.label}</Text>
                    <Text style={styles.listValue}>{p.date}</Text>
                    <View style={styles.tick}>{on ? <Ionicons name="checkmark" size={20} color="#007AFF" /> : null}</View>
                  </View>
                </Pressable>
              );
            })}
            {/* Other date: type any day */}
            <View style={styles.listRow}>
              <View style={styles.listInner}>
                <Text style={styles.listLabel}>Other</Text>
                <TextInput value={other} onChangeText={setOther} placeholder="e.g. Fri 22 Jan" placeholderTextColor="#C7C7CC" style={styles.otherInput} accessibilityLabel="Other date" />
              </View>
            </View>
          </View>

          {/* TIME: the iOS segmented control */}
          <Text style={styles.groupTitle}>TIME</Text>
          <Segmented options={VET_TIME_PICKS.map((t) => ({ id: t, label: t }))} selected={time} onSelect={setTime} />

          {/* The clinic's website (opens Safari) and, if a visit is booked, Remove */}
          <View style={[styles.group, styles.groupGap]}>
            <Pressable onPress={() => Linking.openURL(VET_URL)} accessibilityLabel="Open the clinic's website" style={({ pressed }) => [styles.listRow, pressed ? styles.listPressed : null]}>
              <View style={[styles.listInner, nextVet.date !== "" ? styles.listLine : null]}>
                <Text style={[styles.listLabel, styles.blue]}>Clinic Website</Text>
                <Ionicons name="open-outline" size={18} color="#007AFF" />
              </View>
            </Pressable>
            {nextVet.date !== "" ? (
              <Pressable onPress={remove} accessibilityLabel="Remove the booked visit" style={({ pressed }) => [styles.listRow, pressed ? styles.listPressed : null]}>
                <View style={styles.listInner}>
                  <Text style={[styles.listLabel, styles.red]}>Remove Appointment</Text>
                </View>
              </Pressable>
            ) : null}
          </View>
          <PillButton title="Book" onPress={book} />
        </ScrollView>
      </Animated.View>
    </View>
  );
}

// The screen itself
export default function CheckInsScreen() {
  // Which list is shown: "walk" or "vet" (starts on walks)
  const [filter, setFilter] = useState("walk");
  // Subscribe: keep a copy of the tag and let the tag call setTag on every change
  const [tag, setTag] = useState(getTag());
  useEffect(() => {
    onTagChange(setTag);
  }, []);
  // The dog on show and ITS check-ins (each dog has its own)
  const dog = activeDog(tag);
  const CHECKINS = tag.checkins;
  // Is the booking sheet open?
  const [booking, setBooking] = useState(false);

  // filter makes a new array: only walks or only vet (W5S2)
  const shown = CHECKINS.filter((c) => c.type === filter);
  // How many walks in total (.length = how many items)
  const walks = CHECKINS.filter((c) => c.type === "walk").length;
  // The clinic for the sheet: the newest vet check-in's place, or the usual clinic
  const lastVet = CHECKINS.find((c) => c.type === "vet");
  const clinic = lastVet ? lastVet.place : "Clinica Veterinaria Città Studi";
  // New check-ins get id = Date.now(), so "made today" = id after midnight
  const now = new Date();
  const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();

  // The page scrolls; the booking sheet is drawn on top of it (outside the ScrollView, so it stays put)
  return (
    <View style={styles.page}>
      <ScrollView style={styles.page} contentContainerStyle={styles.screen}>
        <Text style={styles.title}>Check-ins</Text>
        <Text style={styles.sub}>{dog.name}'s walks and vet visits</Text>

        {/* All my dogs (same as Settings › MY DOGS); tap one to see its walks */}
        <MyDogsStrip tag={tag} />

        {/* The two stat cards side by side (white, iOS Health style): Walks, Next vet (tap → booking sheet) */}
        <View style={styles.stats}>
          <View style={styles.stat}>
            <View style={styles.statTop}>
              <Ionicons name="paw" size={16} color={theme.tint} />
              <Text style={[styles.statLabel, { color: theme.tint }]}>Walks</Text>
            </View>
            <Text style={styles.statNumber}>{walks}</Text>
          </View>
          <Pressable onPress={() => setBooking(true)} accessibilityLabel="Book or change the next vet visit" style={({ pressed }) => [styles.stat, pressed ? styles.statPressed : null]}>
            <View style={styles.statTop}>
              <Ionicons name="medkit" size={16} color="#007AFF" />
              <Text style={[styles.statLabel, { color: "#007AFF" }]}>Next Vet</Text>
              <Ionicons name="chevron-forward" size={15} color={theme.chevron} style={styles.statChevron} />
            </View>
            {/* No date saved: "Not booked". Otherwise the date, plus the time only if there is one. */}
            {tag.nextVet.date === "" ? (
              <Text style={styles.statEmpty}>Not booked</Text>
            ) : (
              <>
                <Text style={styles.statDate} numberOfLines={1}>{tag.nextVet.date}</Text>
                {tag.nextVet.time !== "" ? <Text style={styles.statTime}>{tag.nextVet.time}</Text> : null}
              </>
            )}
          </Pressable>
        </View>

        {/* Walk calendar: today is walked once a walk check-in was made today.
            demo = only a dog with walk history (the first dog) shows the demo days. */}
        <WalkCalendar walkedToday={CHECKINS.some((c) => c.type === "walk" && c.id > startOfToday)} demo={dog.walkHistory === true} />

        {/* The Walks / Vet switch (iOS segmented control) */}
        <Segmented options={FILTERS} selected={filter} onSelect={setFilter} />

        {/* The list: an empty message if there is nothing, else one CheckInRow per check-in.
            For a vet filter with no visits yet, the empty state still offers to book. */}
        <View>
          {shown.length === 0 ? (
            <View style={styles.emptyBox}>
              <Ionicons name={filter === "walk" ? "paw-outline" : "medkit-outline"} size={38} color="#C7C7CC" />
              <Text style={styles.emptyTitle}>{filter === "walk" ? "No Walks Yet" : "No Vet Visits Yet"}</Text>
              <Text style={styles.empty}>{filter === "walk" ? "Tap " + dog.name + "'s tag at the park to check in." : "Book the first check-up."}</Text>
              {filter === "vet" ? (
                <Pressable onPress={() => setBooking(true)} accessibilityLabel="Book a vet appointment" style={({ pressed }) => [styles.book, styles.bookCentre, { opacity: pressed ? 0.6 : 1 }]}>
                  <Ionicons name="calendar" size={15} color="#007AFF" />
                  <Text style={styles.bookText}>Book Appointment</Text>
                </Pressable>
              ) : null}
            </View>
          ) : (
            shown.map((item, index) => <CheckInRow key={item.id} checkin={item} index={index} dogPhoto={dog.photo} onBook={() => setBooking(true)} nextVet={tag.nextVet} />)
          )}
        </View>
      </ScrollView>

      <BookingSheet open={booking} clinic={clinic} nextVet={tag.nextVet} onClose={() => setBooking(false)} />
    </View>
  );
}

// The looks of this screen (iOS sizes and system colours)
const styles = StyleSheet.create({
  flex: { flex: 1 },
  page: { flex: 1, backgroundColor: theme.background },
  screen: { padding: theme.space, paddingTop: 54, paddingBottom: 30, gap: 12 },
  title: { fontSize: 34, fontWeight: "bold", color: theme.text, letterSpacing: 0.4 },
  sub: { fontSize: 15, color: theme.muted, marginTop: -10 },
  // The two stat cards
  stats: { flexDirection: "row", gap: 12 },
  stat: { flex: 1, minHeight: 104, backgroundColor: theme.card, borderRadius: theme.radius, padding: 12, gap: 4 },
  statPressed: { backgroundColor: "#E5E5EA" },
  // MY DOGS strip: white cards side by side; the dog on show gets an orange outline
  dogStrip: { gap: 10, paddingTop: 6, paddingBottom: 2 },
  dogCard: { flexDirection: "row", alignItems: "center", gap: 10, backgroundColor: theme.card, borderRadius: 12, padding: 10, paddingRight: 12, minWidth: 170, borderWidth: 2, borderColor: "transparent" },
  dogCardOn: { borderColor: theme.tint },
  dogPhoto: { width: 44, height: 44, borderRadius: 22 },
  dogName: { fontSize: 15, fontWeight: "600", color: theme.text },
  dogBreed: { fontSize: 13, color: theme.muted },
  dogWalks: { fontSize: 13, color: theme.tint },
  statTop: { flexDirection: "row", alignItems: "center", gap: 5 },
  statLabel: { fontSize: 15, fontWeight: "600" },
  statChevron: { marginLeft: "auto" },
  statNumber: { fontSize: 40, fontWeight: "bold", color: theme.text, marginTop: 2 },
  statDate: { fontSize: 20, fontWeight: "bold", color: theme.text, marginTop: 6 },
  statTime: { fontSize: 15, color: theme.muted },
  statEmpty: { fontSize: 20, fontWeight: "bold", color: "#C7C7CC", marginTop: 6 },
  // Empty list
  emptyBox: { alignItems: "center", gap: 6, marginTop: 24, paddingHorizontal: 24 },
  emptyTitle: { fontSize: 20, fontWeight: "bold", color: theme.text },
  empty: { color: theme.muted, fontSize: 15, textAlign: "center" },
  // One check-in row
  row: { flexDirection: "row", alignItems: "center", gap: 12, minHeight: 48 },
  thumb: { width: 48, height: 48, borderRadius: 24 },
  badge: { position: "absolute", right: -4, bottom: -4, width: 24, height: 24, borderRadius: 12, borderWidth: 2, borderColor: "#FFFFFF" },
  iconBox: { width: 44, height: 44, borderRadius: 10, justifyContent: "center", alignItems: "center" },
  rowInfo: { flex: 1 },
  place: { fontSize: 17, fontWeight: "600", color: theme.text },
  rowSub: { fontSize: 15, color: theme.muted, marginTop: 1 },
  photos: { gap: 8, paddingTop: 12 },
  walkPhoto: { width: 64, height: 64, borderRadius: 10 },
  addPhoto: { width: 64, height: 64, borderRadius: 10, backgroundColor: theme.tintLight, alignItems: "center", justifyContent: "center" },
  vetBottom: { marginTop: 10, gap: 8 },
  booked: { fontSize: 15, color: theme.text },
  // iOS "tinted" small button: light blue capsule with blue text
  book: { flexDirection: "row", alignItems: "center", gap: 6, alignSelf: "flex-start", backgroundColor: "#E5F0FF", borderRadius: 999, paddingHorizontal: 14, height: 34 },
  bookCentre: { alignSelf: "center", marginTop: 6 },
  bookText: { fontSize: 15, fontWeight: "600", color: "#007AFF" },
  // The booking sheet
  sheet: { position: "absolute", left: 0, right: 0, bottom: 0, top: 70, backgroundColor: theme.background, borderTopLeftRadius: 12, borderTopRightRadius: 12, overflow: "hidden" },
  grabber: { alignSelf: "center", width: 36, height: 5, borderRadius: 3, backgroundColor: "#C7C7CC", marginTop: 6 },
  sheetBar: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingHorizontal: 16, height: 44 },
  sheetTitle: { fontSize: 17, fontWeight: "600", color: theme.text },
  barButton: { fontSize: 17, color: "#007AFF" },
  barBold: { fontWeight: "600" },
  barOff: { color: "#C7C7CC" },
  sheetBody: { padding: 16, paddingTop: 4, gap: 8, paddingBottom: 40 },
  clinic: { flexDirection: "row", alignItems: "center", gap: 12, backgroundColor: theme.card, borderRadius: theme.radius, padding: 12 },
  groupTitle: { fontSize: 13, color: theme.muted, marginLeft: 16, marginTop: 14 },
  group: { backgroundColor: theme.card, borderRadius: theme.radius, overflow: "hidden" },
  groupGap: { marginTop: 24, marginBottom: 12 },
  listRow: { paddingLeft: 16, backgroundColor: theme.card },
  listPressed: { backgroundColor: "#D1D1D6" },
  listInner: { flexDirection: "row", alignItems: "center", minHeight: 44, paddingRight: 12, gap: 8 },
  listLine: { borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: theme.separator },
  listLabel: { flex: 1, fontSize: 17, color: theme.text },
  listValue: { fontSize: 17, color: theme.muted },
  tick: { width: 22, alignItems: "center" },
  otherInput: { flex: 1, fontSize: 17, color: theme.text, textAlign: "right", paddingVertical: 10, outlineStyle: "none" },
  blue: { color: "#007AFF" },
  red: { color: "#FF3B30" },
});
