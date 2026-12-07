// screens/AccountScreen.js — Settings › your account (like Apple Account at the top of Settings).
// The owner's own details: name, phone, email. They are saved as you type (setProfile).
// The dog's details are edited on My Dog, not here.
//
// HOW YOU GET HERE: Settings tab › tap the account card at the top. That calls
// navigation.navigate("Account"), which pushes this screen on top of Settings (a "stack").
// DATA: reads tag.profile (owner name, phone, email) and tag.dogs from the virtual tag
// (data/tagSimulator.js). Changes them with setProfile(...).
// KEY IDEAS:
// - Screen component: a function that returns what to draw.
// - navigation: an object React Navigation gives every screen; goBack() returns to Settings.
// - State: `tag` is a copy of the virtual tag kept in this screen; when the tag changes,
//   we get the new copy and the screen redraws.
// - Controlled text boxes: each TextInput shows a value from state and reports every keystroke.
// - Pressable style function: style={({ pressed }) => ...} fades the photo / "Edit" link while pressed (iOS).
// - StyleSheet: all the looks are at the bottom, copied from Apple's grey Settings style.
import { useEffect, useState } from "react";
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from "react-native";
// Functions of the virtual tag: read it, listen for changes, save owner details.
import { getTag, onTagChange, setProfile } from "../data/tagSimulator";
// BackButton = the iOS "‹ Settings" link (chevron + word) used on every pushed screen.
import BackButton from "../components/BackButton";
// buzz = a short vibration on the phone (nothing on the web).
import { buzz } from "../components/Haptics";
// OwnerAvatar = round picture with the owner's initials.
import OwnerAvatar from "../components/OwnerAvatar";
// pickPhoto = opens the photo library (iPhone) or the file picker (web) and returns the chosen picture.
import pickPhoto from "../components/pickPhoto";
// The app's shared iOS colours (theme.js).
import { theme } from "../theme";

// Apple's standard Settings colours, kept in one object so we can reuse them by name (IOS.blue...).
// They come from theme.js, so this screen matches the rest of the app.
const IOS = { bg: theme.background, card: theme.card, label: theme.text, gray: theme.muted, separator: theme.separator, blue: theme.link };

// The editable rows: label, field in tag.profile, keyboard
// Keeping them in an array means we write the row layout once and repeat it with map (below).
// `keyboard` picks which phone keyboard opens: normal letters, a number pad, or one with "@".
const FIELDS = [
  { key: "ownerName", label: "Name", keyboard: "default" },
  { key: "ownerPhone", label: "Phone", keyboard: "phone-pad" },
  { key: "ownerEmail", label: "Email", keyboard: "email-address" },
];

// `{ navigation }` takes the navigation object out of the props React Navigation passes in.
export default function AccountScreen({ navigation }) {
  // Start with the current state of the virtual tag.
  const [tag, setTag] = useState(getTag());
  // Once, when the screen appears: ask the tag to call setTag whenever it changes.
  // So typing a name -> setProfile -> tag changes -> setTag -> this screen redraws with the new name.
  useEffect(() => {
    onTagChange(setTag);
  }, []);

  // Choose a new photo of yourself. pickPhoto() waits for the user ("await") and gives back the picture,
  // or null if they cancelled. Only a real picture is saved.
  async function choosePhoto() {
    const photo = await pickPhoto();
    if (photo) setProfile({ ownerPhoto: photo });
  }

  // LAYOUT, top to bottom:
  // 1. "< Settings" back link.
  // 2. Big avatar, the owner's name and "Dog owner · n dogs".
  // 3. PERSONAL INFORMATION: a white card with one row per field (Name, Phone, Email).
  // 4. A small grey note under the card.
  // ScrollView lets the page scroll when the keyboard covers part of it.
  // keyboardShouldPersistTaps="handled" lets a tap on a button work even while the keyboard is open.
  return (
    <ScrollView style={styles.page} contentContainerStyle={styles.screen} keyboardShouldPersistTaps="handled">
      {/* Back link: goBack() removes this screen from the stack and shows Settings again.
          BackButton tells screen readers "Back to Settings". */}
      <BackButton label="Settings" onPress={() => navigation.goBack()} />

      {/* Big avatar + name, centred like the Apple Account page */}
      {/* `ownerName || "Your name"` shows "Your name" when the name is empty. */}
      {/* The ternary picks "dog" for exactly 1 dog, otherwise "dogs". */}
      {/* Tap the picture (or "Edit") to choose your photo: pickPhoto opens the photo library on the iPhone
          (the file picker on the web) and setProfile saves it in tag.profile.ownerPhoto. Every OwnerAvatar
          in the app reads that same field, so they all change at once. */}
      {/* Both fade a little while pressed (opacity), like iOS, instead of shrinking. */}
      <View style={styles.head}>
        <Pressable onPress={choosePhoto} onPressIn={() => buzz("light")} accessibilityLabel="Choose your photo" style={({ pressed }) => [styles.avatarBox, { opacity: pressed ? 0.6 : 1 }]}>
          <OwnerAvatar name={tag.profile.ownerName} photo={tag.profile.ownerPhoto} size={96} />
        </Pressable>
        <Pressable onPress={choosePhoto} onPressIn={() => buzz("light")} accessibilityLabel="Edit your photo" style={({ pressed }) => ({ opacity: pressed ? 0.3 : 1 })} hitSlop={8}>
          <Text style={styles.editPhoto}>{tag.profile.ownerPhoto ? "Edit" : "Add Photo"}</Text>
        </Pressable>
        <Text style={styles.name}>{tag.profile.ownerName || "Your name"}</Text>
        <Text style={styles.sub}>Dog owner · {tag.dogs.length} {tag.dogs.length === 1 ? "dog" : "dogs"}</Text>
      </View>

      <Text style={styles.groupTitle}>PERSONAL INFORMATION</Text>
      {/* The white card. FIELDS.map turns each field into one row (f = the field, i = its position). */}
      {/* Every row except the last gets a thin line under it (the separator style). */}
      {/* In the text box: value shows the saved text; onChangeText saves every keystroke. */}
      {/* `{ [f.key]: t }` builds an object whose key is the field name, e.g. { ownerPhone: "333..." }. */}
      {/* Email gets autoCapitalize "none" so the phone does not turn the first letter into a capital. */}
      <View style={styles.group}>
        {FIELDS.map((f, i) => (
          <View key={f.key} style={styles.row}>
            <View style={[styles.rowInner, i < FIELDS.length - 1 ? styles.separator : null]}>
              <Text style={styles.label}>{f.label}</Text>
              <TextInput
                value={tag.profile[f.key]}
                onChangeText={(t) => setProfile({ [f.key]: t })}
                placeholder={f.label}
                placeholderTextColor="#C7C7CC"
                keyboardType={f.keyboard}
                autoCapitalize={f.key === "ownerEmail" ? "none" : "words"}
                style={styles.input}
                accessibilityLabel={"Your " + f.label.toLowerCase()}
              />
            </View>
          </View>
        ))}
      </View>
      <Text style={styles.foot}>Friends see your name and phone when your dogs meet.</Text>
    </ScrollView>
  );
}

// STYLES (Apple Settings look).
const styles = StyleSheet.create({
  // Page: light grey background; padding keeps content away from the edges and the status bar.
  page: { flex: 1, backgroundColor: IOS.bg },
  screen: { paddingHorizontal: 16, paddingTop: 50, paddingBottom: 30 },
  // Header: avatar, name and subtitle centred.
  head: { alignItems: "center", gap: 6, marginTop: 10, marginBottom: 26 },
  avatarBox: { borderRadius: 48 },
  // "Edit" / "Add Photo": a blue iOS text link
  editPhoto: { fontSize: 15, color: IOS.blue, paddingVertical: 2 },
  name: { fontSize: 26, fontWeight: "bold", color: IOS.label, marginTop: 6 },
  sub: { fontSize: 15, color: IOS.gray },
  // The grouped white card and its rows. overflow "hidden" clips the rows to the rounded corners.
  // Section header: 13 pt grey capitals (iOS).
  groupTitle: { fontSize: 13, color: IOS.gray, paddingHorizontal: 16, marginBottom: 6 },
  group: { backgroundColor: IOS.card, borderRadius: 12, overflow: "hidden" },
  // paddingLeft 16 on the row (not the inner part) makes the separator line start 16 from the left, like iOS.
  row: { paddingLeft: 16 },
  rowInner: { flexDirection: "row", alignItems: "center", minHeight: 48, paddingRight: 16, gap: 12 },
  // hairlineWidth = the thinnest line the screen can draw.
  separator: { borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: IOS.separator },
  // flexShrink: 0 stops the label being squeezed; minWidth: 0 on the input lets long text
  // scroll inside the box instead of pushing out of the card. outlineStyle "none" hides the web focus ring.
  label: { width: 64, flexShrink: 0, fontSize: 17, color: IOS.label },
  input: { flex: 1, minWidth: 0, width: "100%", fontSize: 17, color: IOS.label, textAlign: "right", paddingVertical: 10, outlineStyle: "none" },
  foot: { fontSize: 13, color: IOS.gray, paddingHorizontal: 16, marginTop: 8 },
});
