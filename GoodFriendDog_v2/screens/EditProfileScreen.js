// screens/EditProfileScreen.js — My Dog › Edit profile & sync
// Enter / edit the profile and photo, link the tag ID, Save & Sync (flowchart, Tab 1).
// Normal / Lost is the switch on My Dog (feedback: it was too hidden here).
//
// LOOK (iOS, Dec 2026): like editing a contact on an iPhone — a blue "‹ My Dog" back link,
// a big round photo in the middle with a blue "Edit" link under it, then one white grouped list
// with the label on the left and the text box on the right of each row.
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
// - Pressable style function: style={({ pressed }) => ...} fades the photo / links while pressed (iOS).
// - StyleSheet: looks at the bottom, using theme.js colours.
import { useEffect, useState } from "react";
import { Image, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from "react-native";
import { theme } from "../theme";
import { syncProfile, getMyDog, getTag, onTagChange, activeDog, setDogPhoto } from "../data/tagSimulator";
import BackButton from "../components/BackButton";
import PillButton from "../components/PillButton";
// buzz = a short vibration on the phone (nothing on the web)
import { buzz } from "../components/Haptics";
// pickPhoto opens the photo picker. There are two versions (pickPhoto.web.js for the browser,
// pickPhoto.js for the phone); the bundler picks the right one automatically.
import pickPhoto from "../components/pickPhoto";

// One field: a label and a controlled TextInput (W5S2, E1)
// iOS form row: black label on the left, the text box on the right (right-aligned text).
// Props: label (the name shown and the placeholder), value (current text),
// onChangeText (function called on each keystroke), last (true = no line under this row).
function Field({ label, value, onChangeText, last }) {
  // The outer View has paddingLeft 16 and the inner one draws the line, so the hairline
  // starts 16 points from the left edge, like iOS lists.
  return (
    <View style={styles.field}>
      <View style={[styles.fieldInner, last ? null : styles.separator]}>
        <Text style={styles.fieldLabel}>{label}</Text>
        <TextInput
          value={value}
          onChangeText={onChangeText}
          placeholder={label}
          placeholderTextColor="#C7C7CC"
          style={styles.input}
          accessibilityLabel={label}
        />
      </View>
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
  // 2. Header, centred: round photo, a blue "Edit" link, the name, and a green/red dot with Normal/Lost.
  // 3. White grouped list with four rows: Name, Breed, Age, Tag ID.
  // 4. "Save & Sync" button.
  // 5. One status line: Unsaved / ✓ Synced / Sync failed (+ Retry).
  return (
    <ScrollView style={styles.screen} keyboardShouldPersistTaps="handled">
      <View style={styles.content}>
        <BackButton label="My Dog" onPress={() => navigation.goBack()} />

        <View style={styles.header}>
          {/* Tap the photo (or "Edit" under it) to change it. It fades a little while pressed. */}
          <Pressable onPress={changePhoto} onPressIn={() => buzz("light")} accessibilityLabel="Change photo" style={({ pressed }) => ({ opacity: pressed ? 0.6 : 1 })}>
            <Image source={activeDog(tag).photo} style={styles.avatar} />
          </Pressable>
          {/* The blue iOS "Edit" link under the photo (same action as tapping the photo) */}
          <Pressable onPress={changePhoto} onPressIn={() => buzz("light")} accessibilityLabel="Edit photo" style={({ pressed }) => ({ opacity: pressed ? 0.3 : 1 })} hitSlop={8}>
            <Text style={styles.editPhoto}>Edit</Text>
          </Pressable>
          {/* Name updates live while typing; "My dog" if the box is empty. Dot is red when lost. */}
          <Text style={styles.title}>{name === "" ? "My dog" : name}</Text>
          <View style={styles.statusRow}>
            <View style={lost ? styles.dotRed : styles.dotGreen} />
            <Text style={styles.statusText}>{lost ? "Lost" : "Normal"}</Text>
          </View>
        </View>

        {/* Section header (13 pt grey capitals, iOS) above the white group */}
        <Text style={styles.groupTitle}>DOG PROFILE</Text>
        {/* The four fields. change(setName) gives each box its own "save + mark unsaved" function. */}
        <View style={styles.card}>
          <Field label="Name" value={name} onChangeText={change(setName)} />
          <Field label="Breed" value={breed} onChangeText={change(setBreed)} />
          <Field label="Age" value={age} onChangeText={change(setAge)} />
          <Field label="Tag ID" value={tagId} onChangeText={change(setTagId)} last />
        </View>

        <View style={styles.button}>
          <PillButton title="Save & Sync" onPress={saveAndSync} />
        </View>

        {/* Sync status in one short line: unsaved / synced / failed (+ retry) */}
        {/* Two ternaries in a row: if dirty -> "Unsaved", else if failed -> "Sync failed",
            else -> "✓ Synced". The Retry link appears only when the sync failed. */}
        <View style={styles.syncRow}>
          <Text style={sync === "dirty" ? styles.syncDirty : failed ? styles.syncFail : styles.syncOk}>
            {sync === "dirty" ? "Unsaved" : failed ? "Sync failed" : "✓ Synced"}
          </Text>
          {failed ? (
            <Pressable onPress={saveAndSync} accessibilityLabel="Try again" style={({ pressed }) => ({ opacity: pressed ? 0.3 : 1 })}>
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
  content: { padding: theme.space, paddingTop: 44, paddingBottom: 30, gap: 8 },
  // Header: photo, Edit link, name and status, all centred (like editing a contact on iOS).
  header: { alignItems: "center", gap: 4, marginTop: 4, marginBottom: 18 },
  avatar: { width: 100, height: 100, borderRadius: 50 },
  // The blue "Edit" text link (theme.link = iOS blue, only for links)
  editPhoto: { fontSize: 15, color: theme.link, paddingVertical: 4 },
  title: { fontSize: 26, fontWeight: "bold", color: theme.text, marginTop: 4 },
  // Normal / Lost line: a small round dot (8x8 with radius 4) and the word.
  statusRow: { flexDirection: "row", alignItems: "center", gap: 6 },
  dotGreen: { width: 8, height: 8, borderRadius: 4, backgroundColor: theme.successLight },
  dotRed: { width: 8, height: 8, borderRadius: 4, backgroundColor: theme.dangerLight },
  statusText: { fontSize: 13, color: theme.muted },
  // Section header above the group: 13 pt, grey, capitals, lined up with the row text
  groupTitle: { fontSize: 13, color: theme.muted, paddingHorizontal: 16, marginBottom: -2 },
  // The white group (radius 12, no shadow). overflow "hidden" keeps the rows inside the round corners.
  card: { backgroundColor: theme.card, borderRadius: theme.radius, overflow: "hidden" },
  // One row: paddingLeft 16 on the outside, so the hairline (on the inside part) is inset 16 like iOS.
  field: { paddingLeft: 16 },
  fieldInner: { flexDirection: "row", alignItems: "center", gap: 12, minHeight: 48, paddingRight: 16 },
  // hairlineWidth = the thinnest line the screen can draw, in the iOS separator grey.
  separator: { borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: theme.separator },
  // Label: black 17 pt with a fixed width, so all the text boxes start in the same place.
  // flexShrink: 0 stops it being squeezed by long text.
  fieldLabel: { width: 72, flexShrink: 0, fontSize: 17, color: theme.text },
  // minWidth 0: long text stays in the card. outlineStyle "none" hides the web focus ring.
  input: { flex: 1, minWidth: 0, width: "100%", fontSize: 17, color: theme.text, textAlign: "right", paddingVertical: 10, outlineStyle: "none" },
  // A little space between the list and the Save & Sync button
  button: { marginTop: 16 },
  // Sync status line: orange (the tint) = unsaved, green = synced, red = failed (+ blue Retry link).
  syncRow: { flexDirection: "row", justifyContent: "center", alignItems: "center", gap: 10 },
  syncDirty: { fontSize: 14, color: theme.tint },
  syncOk: { fontSize: 14, color: theme.success },
  syncFail: { fontSize: 14, color: theme.danger },
  retry: { fontSize: 14, color: theme.link, padding: 8 },
});
