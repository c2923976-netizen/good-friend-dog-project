// screens/SettingsScreen.js — My Dog › Settings, in the style of iOS:
//   • like Apple's Settings app: large title, profile card at the top, inset grouped lists,
//     small coloured squircle icons, gray values, chevrons, iOS switches
import { useEffect, useRef, useState } from "react";
import { Animated, Image, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { getTag, onTagChange, setNotify, friendMeetsLucky, friendGoesLost, switchDog, addDog, removeDog } from "../data/tagSimulator";
import { PressScale } from "../components/Motion";
import OwnerAvatar from "../components/OwnerAvatar";

const IOS = {
  bg: "#F2F2F7", // iOS grouped background
  card: "#FFFFFF",
  label: "#000000",
  gray: "#8E8E93",
  separator: "#C6C6C8",
  blue: "#007AFF",
  green: "#34C759",
};

// iOS switch, drawn like the system one: a fat 51 × 31 pill, system blue when on,
// a white knob inside that slides across (Animated, W-lifted rule)
function IosSwitch({ value, onChange, label }) {
  const x = useRef(new Animated.Value(value ? 1 : 0)).current;
  useEffect(() => {
    Animated.spring(x, { toValue: value ? 1 : 0, friction: 7, tension: 140, useNativeDriver: false }).start();
  }, [value]);
  const knobX = x.interpolate({ inputRange: [0, 1], outputRange: [2, 22] });
  const track = x.interpolate({ inputRange: [0, 1], outputRange: ["#E9E9EA", IOS.blue] });
  return (
    <Pressable onPress={() => onChange(!value)} accessibilityRole="switch" accessibilityState={{ checked: value }} accessibilityLabel={label}>
      <Animated.View style={[styles.switchTrack, { backgroundColor: track }]}>
        <Animated.View style={[styles.switchKnob, { transform: [{ translateX: knobX }] }]} />
      </Animated.View>
    </Pressable>
  );
}

// One row of a grouped list: squircle icon · label · value / control · chevron
function Row({ icon, color, label, value, right, onPress, last }) {
  const body = (
    <View style={styles.row}>
      <View style={[styles.icon, { backgroundColor: color }]}>
        <Ionicons name={icon} size={18} color="#FFFFFF" />
      </View>
      <View style={[styles.rowRight, last ? null : styles.separator]}>
        <Text style={styles.label}>{label}</Text>
        {value ? <Text style={styles.value}>{value}</Text> : null}
        {right}
        {onPress ? <Ionicons name="chevron-forward" size={17} color="#C4C4C7" /> : null}
      </View>
    </View>
  );
  if (!onPress) return body;
  return (
    <PressScale onPress={onPress} accessibilityLabel={label} scaleTo={0.99} haptic="select">
      {body}
    </PressScale>
  );
}

export default function SettingsScreen({ navigation }) {
  const [tag, setTag] = useState(getTag());
  useEffect(() => {
    onTagChange(setTag);
  }, []);
  const low = tag.battery < 10;

  // My dogs: edit mode (remove) and the inline "Add a dog" form
  const [editingDogs, setEditingDogs] = useState(false);
  const [adding, setAdding] = useState(false);
  const [newName, setNewName] = useState("");
  const [newBreed, setNewBreed] = useState("");
  function saveNewDog() {
    if (newName.trim() === "") return;
    addDog(newName.trim(), newBreed.trim());
    setNewName("");
    setNewBreed("");
    setAdding(false);
  }

  return (
    <ScrollView style={styles.page} contentContainerStyle={styles.screen}>
      {/* iOS navigation bar: blue back link */}
      <PressScale onPress={() => navigation.goBack()} accessibilityLabel="Back to My Dog" scaleTo={0.95} style={styles.back}>
        <Ionicons name="chevron-back" size={24} color={IOS.blue} />
        <Text style={styles.backText}>My Dog</Text>
      </PressScale>
      <Text style={styles.title}>Settings</Text>

      {/* Your account (like Apple Account): your own name, phone, email → Account screen */}
      <PressScale onPress={() => navigation.navigate("Account")} accessibilityLabel="Your account" scaleTo={0.99} style={styles.group}>
        <View style={styles.profile}>
          <OwnerAvatar name={tag.profile.ownerName} size={60} />
          <View style={styles.flex}>
            <Text style={styles.name}>{tag.profile.ownerName || "Your name"}</Text>
            <Text style={styles.sub} numberOfLines={1}>
              Phone, email
            </Text>
          </View>
          <Ionicons name="chevron-forward" size={17} color="#C4C4C7" />
        </View>
      </PressScale>

      {/* My dogs: tap one to show it in the app (blue tick); Edit → red minus to remove; + Add a dog */}
      <View>
        <View style={styles.groupHead}>
          <Text style={styles.groupTitle}>MY DOGS</Text>
          {tag.dogs.length > 1 ? (
            <PressScale onPress={() => setEditingDogs(!editingDogs)} accessibilityLabel={editingDogs ? "Done editing dogs" : "Edit dogs"} scaleTo={0.92}>
              <Text style={styles.groupLink}>{editingDogs ? "Done" : "Edit"}</Text>
            </PressScale>
          ) : null}
        </View>
        <View style={styles.group}>
          {tag.dogs.map((d) => {
            const shown = d.id === tag.activeDogId;
            return (
              <PressScale key={d.id} onPress={() => (editingDogs ? null : switchDog(d.id))} accessibilityLabel={"Show " + d.name} scaleTo={0.99} haptic="select">
                <View style={styles.dogRow}>
                  {editingDogs && tag.dogs.length > 1 ? (
                    <PressScale onPress={() => removeDog(d.id)} accessibilityLabel={"Remove " + d.name} scaleTo={0.85}>
                      <Ionicons name="remove-circle" size={24} color="#FF3B30" />
                    </PressScale>
                  ) : null}
                  <Image source={d.photo} style={styles.dogPhoto} />
                  <View style={[styles.dogRight, styles.separator]}>
                    <View style={styles.flex}>
                      <Text style={styles.dogName}>{d.name}</Text>
                      <Text style={styles.dogSub}>
                        {d.breed} · Tag {d.tagId}
                      </Text>
                    </View>
                    {shown && !(editingDogs && tag.dogs.length > 1) ?<Ionicons name="checkmark" size={22} color={IOS.blue} /> : null}
                  </View>
                </View>
              </PressScale>
            );
          })}

          {/* Add a dog: name + breed, inline */}
          {adding ? (
            <View style={styles.addForm}>
              <TextInput value={newName} onChangeText={setNewName} placeholder="Name" placeholderTextColor={IOS.gray} style={styles.addInput} accessibilityLabel="New dog's name" />
              <TextInput value={newBreed} onChangeText={setNewBreed} placeholder="Breed" placeholderTextColor={IOS.gray} style={styles.addInput} accessibilityLabel="New dog's breed" />
              <View style={styles.addButtons}>
                <PressScale onPress={() => setAdding(false)} accessibilityLabel="Cancel adding" scaleTo={0.95}>
                  <Text style={styles.cancel}>Cancel</Text>
                </PressScale>
                <PressScale onPress={saveNewDog} accessibilityLabel="Add this dog" scaleTo={0.95} style={[styles.addButton, newName.trim() === "" ? styles.addButtonOff : null]}>
                  <Text style={styles.addButtonText}>Add</Text>
                </PressScale>
              </View>
            </View>
          ) : (
            <PressScale onPress={() => { setAdding(true); setEditingDogs(false); }} accessibilityLabel="Add a dog" scaleTo={0.99}>
              <View style={styles.addRow}>
                <Ionicons name="add-circle" size={24} color={IOS.blue} />
                <Text style={styles.addText}>Add a dog</Text>
              </View>
            </PressScale>
          )}
        </View>
      </View>
      <View style={styles.group}>
        <Row icon="paw" color="#34C759" label="Dog meets" right={<IosSwitch value={tag.notify.meet} onChange={(on) => setNotify("meet", on)} label="Dog meets notifications" />} />
        <Row icon="alert" color="#FF3B30" label="Lost dogs" right={<IosSwitch value={tag.notify.lost} onChange={(on) => setNotify("lost", on)} label="Lost dog notifications" />} last />
      </View>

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

      <View style={styles.group}>
        {/* Demo: another owner taps Lucky's tag → this phone receives the notification */}
        <Row icon="notifications" color="#FF2D55" label="Test notification" onPress={friendMeetsLucky} />
        {/* Demo: a friend's dog is reported lost → this phone gets the alert */}
        <Row icon="alert" color="#FF3B30" label="Test lost alert" onPress={friendGoesLost} last />
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: IOS.bg },
  screen: { paddingHorizontal: 16, paddingTop: 50, paddingBottom: 30, gap: 20 },
  back: { flexDirection: "row", alignItems: "center", marginLeft: -8, alignSelf: "flex-start" },
  backText: { fontSize: 17, color: IOS.blue },
  title: { fontSize: 34, fontWeight: "bold", color: IOS.label, marginTop: -12, marginBottom: -6 },
  group: { backgroundColor: IOS.card, borderRadius: 12, overflow: "hidden" },
  profile: { flexDirection: "row", alignItems: "center", gap: 14, paddingHorizontal: 16, paddingVertical: 12 },
  avatar: { width: 60, height: 60, borderRadius: 30 },
  flex: { flex: 1 },
  name: { fontSize: 22, fontWeight: "600", color: IOS.label },
  sub: { fontSize: 14, color: IOS.gray, marginTop: 2 },
  row: { flexDirection: "row", alignItems: "center", paddingLeft: 16 },
  icon: { width: 29, height: 29, borderRadius: 7, alignItems: "center", justifyContent: "center", marginRight: 14 },
  rowRight: { flex: 1, flexDirection: "row", alignItems: "center", gap: 8, minHeight: 44, paddingRight: 16 },
  separator: { borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: IOS.separator },
  label: { flex: 1, fontSize: 17, color: IOS.label },
  // iOS switch: 51 × 31 pill with a 27 px white knob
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
  groupHead: { flexDirection: "row", justifyContent: "space-between", alignItems: "flex-end", paddingHorizontal: 16, marginBottom: 6 },
  groupTitle: { fontSize: 13, color: IOS.gray, letterSpacing: 0.2 },
  groupLink: { fontSize: 15, color: IOS.blue },
  dogRow: { flexDirection: "row", alignItems: "center", gap: 12, paddingLeft: 16 },
  dogPhoto: { width: 44, height: 44, borderRadius: 22 },
  dogRight: { flex: 1, flexDirection: "row", alignItems: "center", gap: 8, minHeight: 64, paddingRight: 16 },
  dogName: { fontSize: 17, fontWeight: "600", color: IOS.label },
  dogSub: { fontSize: 13, color: IOS.gray, marginTop: 1 },
  addRow: { flexDirection: "row", alignItems: "center", gap: 12, paddingLeft: 26, minHeight: 50 },
  addText: { fontSize: 17, color: IOS.blue },
  addForm: { padding: 16, gap: 10 },
  addInput: { height: 42, borderRadius: 10, backgroundColor: IOS.bg, paddingHorizontal: 12, fontSize: 17, color: IOS.label, outlineStyle: "none" },
  addButtons: { flexDirection: "row", justifyContent: "flex-end", alignItems: "center", gap: 18 },
  cancel: { fontSize: 17, color: IOS.blue },
  addButton: { backgroundColor: IOS.blue, borderRadius: 999, paddingHorizontal: 20, height: 36, justifyContent: "center" },
  addButtonOff: { opacity: 0.4 },
  addButtonText: { fontSize: 16, fontWeight: "bold", color: "#FFFFFF" },
  appCard: { padding: 16, gap: 16 },
  appTop: { flexDirection: "row", alignItems: "center", gap: 14 },
  appName: { fontSize: 20, fontWeight: "bold", color: IOS.label },
  appSub: { fontSize: 14, color: IOS.gray, marginTop: 2 },
  getPill: { alignSelf: "flex-start", marginTop: 8, backgroundColor: "#EEEEF0", borderRadius: 999, paddingHorizontal: 14, paddingVertical: 5 },
  getText: { fontSize: 14, fontWeight: "bold", color: IOS.blue },
  strip: { flexDirection: "row", borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: IOS.separator, paddingTop: 12 },
  info: { flex: 1, alignItems: "center", gap: 2 },
  infoLine: { borderRightWidth: StyleSheet.hairlineWidth, borderRightColor: IOS.separator },
  infoTop: { fontSize: 10, fontWeight: "600", color: IOS.gray, letterSpacing: 0.3 },
  infoBig: { fontSize: 20, fontWeight: "bold", color: "#3C3C43" },
  infoBottom: { fontSize: 11, color: IOS.gray },
});
