// screens/CheckInsScreen.js — Tab "Check-ins": two numbers, a filter and the list
import { useEffect, useState } from "react";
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
function inDays(n) {
  const d = new Date();
  d.setDate(d.getDate() + n);
  return DAY_NAMES[d.getDay()] + " " + d.getDate() + " " + MONTH_NAMES[d.getMonth()];
}
const VET_DATE_PICKS = [inDays(7), inDays(14), inDays(30), inDays(90)];
const VET_TIME_PICKS = ["09:00", "11:30", "15:00", "17:30"];

// Only two kinds of check-in, so no "All" (team review)
const FILTERS = [
  { id: "walk", label: "Walks" },
  { id: "vet", label: "Vet" },
];

// One row of the list as a fur card.
// A walk with a friend shows the friend's photo + a small Lucky badge, and the walk's photos;
// a vet visit is blue, with a link to the clinic's page to book the next appointment.
function CheckInRow({ checkin, index, dogPhoto }) {
  const walk = checkin.type === "walk";
  const friend = walk ? FRIENDS.find((f) => checkin.sub.includes(f.name)) : null;
  const photos = checkin.photos || [];
  return (
    <PopIn delay={index * 60}>
      <FurCard fur={friend ? friend.fur : walk ? "#9BD3A8" : "#9CC8F5"} photo={friend ? friend.photo : null}>
        <View style={styles.row}>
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
          <PressScale onPress={() => Linking.openURL(checkin.url || VET_URL)} accessibilityLabel={"Book an appointment at " + checkin.place} scaleTo={0.95} style={styles.book}>
            <Ionicons name="calendar" size={16} color="#FFFFFF" />
            <Text style={styles.bookText}>Book appointment</Text>
          </PressScale>
        )}
      </FurCard>
    </PopIn>
  );
}

export default function CheckInsScreen() {
  const [filter, setFilter] = useState("walk");
  // The check-in log lives in the (virtual) tag: new check-ins appear at the top
  const [tag, setTag] = useState(getTag());
  useEffect(() => {
    onTagChange(setTag);
  }, []);
  const CHECKINS = tag.checkins;

  // Editing the next vet visit (the card at the top right)
  const [editingVet, setEditingVet] = useState(false);
  const [vetDate, setVetDate] = useState("");
  const [vetTime, setVetTime] = useState("");
  const [vetError, setVetError] = useState(false);

  function openVet() {
    setVetDate(tag.nextVet.date);
    setVetTime(tag.nextVet.time);
    setVetError(false);
    setEditingVet(!editingVet);
  }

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
  const walks = CHECKINS.filter((c) => c.type === "walk").length;
  // New check-ins get id = Date.now(), so "made today" = id after midnight
  const now = new Date();
  const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();

  return (
    // The whole page scrolls (ScrollView + map)
    <ScrollView style={styles.page} contentContainerStyle={styles.screen} keyboardShouldPersistTaps="handled">
      <Text style={styles.title}>Check-ins</Text>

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
      <WalkCalendar walkedToday={CHECKINS.some((c) => c.type === "walk" && c.id > startOfToday)} />

      <Segmented options={FILTERS} selected={filter} onSelect={setFilter} />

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

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: theme.background },
  screen: { padding: theme.space, paddingTop: 54, paddingBottom: 30, gap: 12 },
  title: { fontSize: 34, fontWeight: "bold", color: theme.text },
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
