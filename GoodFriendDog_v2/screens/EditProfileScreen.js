// screens/EditProfileScreen.js — My Dog › Edit profile & sync
// Enter / edit the profile and photo, link the tag ID, Save & Sync (flowchart, Tab 1).
// Normal / Lost is the switch on My Dog (feedback: it was too hidden here).
//
// HOW YOU GET HERE: My Dog tab › tap the dog's photo. That calls navigation.navigate("EditProfile"),
// which pushes this screen on the My Dog stack. "< My Dog" goes back.
// DATA: starts the text boxes with the active dog's name, breed, age and tag ID (getMyDog()).
// Save & Sync sends them to the virtual tag with syncProfile(...). A new photo is saved at once
// with setDogPhoto(...). Reads the tag to show the current photo and Normal / Lost status.
// KEY IDEAS:
// - A small sub-component (Field) is written once and used four times with different props.
// - State: one useState per text box, plus `sync` (is the profile saved?) and `tag`.
// - Controlled inputs: the box shows the state value; typing updates the state.
// - async / await: wait for the photo picker to finish before using the photo.
// - StyleSheet: looks at the bottom, using theme.js colours.
import { useEffect, useState } from "react";
import { Image, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { theme } from "../theme";
import { syncProfile, getMyDog, getTag, onTagChange, activeDog, setDogPhoto } from "../data/tagSimulator";
import BackButton from "../components/BackButton";
import PillButton from "../components/PillButton";
import { PressScale } from "../components/Motion";
// pickPhoto opens the photo picker. There are two versions (pickPhoto.web.js for the browser,
// pickPhoto.js for the phone); the bundler picks the right one automatically.
import pickPhoto from "../components/pickPhoto";

// One field: a label and a controlled TextInput (W5S2, E1)
// Props: label (the name shown and the placeholder), value (current text),
// onChangeText (function called on each keystroke), last (true = no line under this row).
function Field({ label, value, onChangeText, last }) {
  return (
    <View style={last ? styles.fieldLast : styles.field}>
      <Text style={styles.fieldLabel}>{label}</Text>
      <TextInput
        value={value}
        onChangeText={onChangeText}
        placeholder={label}
        style={styles.input}
        accessibilityLabel={label}
      />
    </View>
  );
}

export default function EditProfileScreen({ navigation }) {
  // All the useState lines first, one per piece of data (W5S1, Rules of Hooks)
  // Each box starts with what the tag already knows about the active dog.
  const [name, setName] = useState(getMyDog().name);
  const [breed, setBreed] = useState(getMyDog().breed);
  const [age, setAge] = useState(getMyDog().age);
  const [tagId, setTagId] = useState(getMyDog().tagId);
  const [sync, setSync] = useState("synced"); // "dirty" | "synced" | "failed"
  // The tag copy: the photo and the Normal / Lost status show here as soon as they change
  const [tag, setTag] = useState(getTag());
  useEffect(() => {
    onTagChange(setTag);
  }, []);

  // Each change marks the profile as not saved
  // change(setName) RETURNS a new function (text) => {...}. That new function is what the
  // text box calls on every keystroke: it stores the text and marks the profile "dirty" (unsaved).
  // Writing it once saves us from repeating the same two lines for all four boxes.
  function change(setter) {
    return (text) => {
      setter(text);
      setSync("dirty");
    };
  }

  // Save & Sync: sends the profile to the (virtual) tag; it answers "synced" or "failed".
  // In W7 the same call goes to Node-RED. Test "failed": Virtual tag › Drain battery.
  // syncProfile returns "synced" or "failed"; we store that answer so the status line updates.
  function saveAndSync() {
    setSync(syncProfile({ name: name, breed: breed, age: age, tagId: tagId }));
  }

  // A new photo: saved at once (like the Photos app), no Save needed
  // `async` + `await`: picking a photo takes time (the user is choosing), so we wait for the answer.
  // If the user cancels, photo is empty and we do nothing.
  async function changePhoto() {
    const photo = await pickPhoto();
    if (photo) setDogPhoto(photo);
  }

  // Short names used in the layout below.
  // activeDog(tag) = the dog currently chosen in Settings (the app supports several dogs).
  const lost = activeDog(tag).status === "lost";
  const failed = sync === "failed";

  // LAYOUT, top to bottom:
  // 1. "< My Dog" back button.
  // 2. Header: round photo with a camera badge, the name, and a green/red dot with Normal/Lost.
  // 3. White card with four fields: Name, Breed, Age, Tag ID.
  // 4. "Save & Sync" button.
  // 5. One status line: Unsaved / ✓ Synced / Sync failed (+ Retry).
  return (
    <ScrollView style={styles.screen}>
      <View style={styles.content}>
        <BackButton label="My Dog" onPress={() => navigation.goBack()} />

        <View style={styles.header}>
          {/* Tap the photo to change it (camera badge) */}
          <PressScale onPress={changePhoto} accessibilityLabel="Change photo" scaleTo={0.92}>
            <Image source={activeDog(tag).photo} style={styles.avatar} />
            <View style={styles.cameraBadge}>
              <Ionicons name="camera" size={14} color="#FFFFFF" />
            </View>
          </PressScale>
          {/* Name updates live while typing; "My dog" if the box is empty. Dot is red when lost. */}
          <View style={styles.headerInfo}>
            <Text style={styles.title}>{name === "" ? "My dog" : name}</Text>
            <View style={styles.statusRow}>
              <View style={lost ? styles.dotRed : styles.dotGreen} />
              <Text style={styles.statusText}>{lost ? "Lost" : "Normal"}</Text>
            </View>
          </View>
        </View>

        {/* The four fields. change(setName) gives each box its own "save + mark unsaved" function. */}
        <View style={styles.card}>
          <Field label="Name" value={name} onChangeText={change(setName)} />
          <Field label="Breed" value={breed} onChangeText={change(setBreed)} />
          <Field label="Age" value={age} onChangeText={change(setAge)} />
          <Field label="Tag ID" value={tagId} onChangeText={change(setTagId)} last />
        </View>

        <PillButton title="Save & Sync" onPress={saveAndSync} />

        {/* Sync status in one short line: unsaved / synced / failed (+ retry) */}
        {/* Two ternaries in a row: if dirty -> "Unsaved", else if failed -> "Sync failed",
            else -> "✓ Synced". The Retry link appears only when the sync failed. */}
        <View style={styles.syncRow}>
          <Text style={sync === "dirty" ? styles.syncDirty : failed ? styles.syncFail : styles.syncOk}>
            {sync === "dirty" ? "Unsaved" : failed ? "Sync failed" : "✓ Synced"}
          </Text>
          {failed ? (
            <Pressable onPress={saveAndSync} accessibilityLabel="Try again">
              <Text style={styles.retry}>Retry</Text>
            </Pressable>
          ) : null}
        </View>
      </View>
    </ScrollView>
  );
}

// STYLES.
const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: theme.background },
  content: { padding: theme.space, paddingTop: 44, gap: 10 },
  // Header: photo on the left, name and status on the right.
  header: { flexDirection: "row", alignItems: "center", gap: 14 },
  avatar: { width: 64, height: 64, borderRadius: 32 },
  // The small orange camera circle, pinned ("absolute") to the photo's bottom-right corner.
  cameraBadge: { position: "absolute", right: -2, bottom: -2, width: 26, height: 26, borderRadius: 13, backgroundColor: "#E8782F", borderWidth: 2, borderColor: theme.background, alignItems: "center", justifyContent: "center" },
  headerInfo: { flex: 1 },
  title: { fontSize: 34, fontWeight: "bold", color: theme.text },
  // Normal / Lost line: a small round dot (8x8 with radius 4) and the word.
  statusRow: { flexDirection: "row", alignItems: "center", gap: 6, marginTop: 4 },
  dotGreen: { width: 8, height: 8, borderRadius: 4, backgroundColor: theme.successLight },
  dotRed: { width: 8, height: 8, borderRadius: 4, backgroundColor: theme.dangerLight },
  statusText: { fontSize: 13, color: theme.muted },
  // The white card and its rows. `field` has a line under it; `fieldLast` (the final row) does not.
  card: { backgroundColor: theme.card, borderRadius: theme.radius },
  field: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    minHeight: 46,
    paddingHorizontal: 16,
    borderBottomWidth: 1,
    borderBottomColor: theme.line,
  },
  fieldLast: { flexDirection: "row", alignItems: "center", gap: 12, minHeight: 46, paddingHorizontal: 16 },
  fieldLabel: { flexShrink: 0, fontSize: 15, color: theme.muted },
  input: { flex: 1, minWidth: 0, width: "100%", fontSize: 17, color: theme.text, textAlign: "right", padding: 8 }, // minWidth 0: long text stays in the card
  // statusCard ... stepFail: left over from an older step-by-step sync display; not used now.
  statusCard: { backgroundColor: theme.card, borderRadius: theme.radius, padding: 16, gap: 10 },
  hint: { fontSize: 14, color: theme.text },
  hintMuted: { fontSize: 14, color: theme.muted },
  tagText: { backgroundColor: theme.tagScreen, fontSize: 13 },
  steps: { flexDirection: "row", gap: 6 },
  step: { flex: 1, gap: 6 },
  barGrey: { height: 5, borderRadius: 3, backgroundColor: theme.line },
  barGreen: { height: 5, borderRadius: 3, backgroundColor: theme.successLight },
  barRed: { height: 5, borderRadius: 3, backgroundColor: theme.dangerLight },
  stepOn: { fontSize: 12, fontWeight: "bold", color: theme.text },
  stepOff: { fontSize: 12, color: theme.muted },
  stepFail: { fontSize: 12, fontWeight: "bold", color: theme.danger },
  // Sync status line: orange = unsaved, green = synced, red = failed (+ bold Retry link).
  syncRow: { flexDirection: "row", justifyContent: "center", alignItems: "center", gap: 10 },
  syncDirty: { fontSize: 14, color: "#C93400" },
  syncOk: { fontSize: 14, color: theme.success },
  syncFail: { fontSize: 14, color: theme.danger },
  retry: { fontSize: 14, fontWeight: "bold", color: theme.danger, padding: 8 },
});
