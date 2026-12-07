// screens/AccountScreen.js — Settings › your account (like Apple Account at the top of Settings).
// The owner's own details: name, phone, email. They are saved as you type (setProfile).
// The dog's details are edited on My Dog, not here.
import { useEffect, useState } from "react";
import { ScrollView, StyleSheet, Text, TextInput, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { getTag, onTagChange, setProfile } from "../data/tagSimulator";
import { PressScale } from "../components/Motion";
import OwnerAvatar from "../components/OwnerAvatar";

const IOS = { bg: "#F2F2F7", card: "#FFFFFF", label: "#000000", gray: "#8E8E93", separator: "#C6C6C8", blue: "#007AFF" };

// The editable rows: label, field in tag.profile, keyboard
const FIELDS = [
  { key: "ownerName", label: "Name", keyboard: "default" },
  { key: "ownerPhone", label: "Phone", keyboard: "phone-pad" },
  { key: "ownerEmail", label: "Email", keyboard: "email-address" },
];

export default function AccountScreen({ navigation }) {
  const [tag, setTag] = useState(getTag());
  useEffect(() => {
    onTagChange(setTag);
  }, []);

  return (
    <ScrollView style={styles.page} contentContainerStyle={styles.screen} keyboardShouldPersistTaps="handled">
      <PressScale onPress={() => navigation.goBack()} accessibilityLabel="Back to Settings" scaleTo={0.95} style={styles.back}>
        <Ionicons name="chevron-back" size={24} color={IOS.blue} />
        <Text style={styles.backText}>Settings</Text>
      </PressScale>

      {/* Big avatar + name, centred like the Apple Account page */}
      <View style={styles.head}>
        <OwnerAvatar name={tag.profile.ownerName} size={96} />
        <Text style={styles.name}>{tag.profile.ownerName || "Your name"}</Text>
        <Text style={styles.sub}>Dog owner · {tag.dogs.length} {tag.dogs.length === 1 ? "dog" : "dogs"}</Text>
      </View>

      <Text style={styles.groupTitle}>PERSONAL INFORMATION</Text>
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

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: IOS.bg },
  screen: { paddingHorizontal: 16, paddingTop: 50, paddingBottom: 30 },
  back: { flexDirection: "row", alignItems: "center", marginLeft: -8, alignSelf: "flex-start" },
  backText: { fontSize: 17, color: IOS.blue },
  head: { alignItems: "center", gap: 6, marginTop: 10, marginBottom: 26 },
  name: { fontSize: 26, fontWeight: "bold", color: IOS.label, marginTop: 6 },
  sub: { fontSize: 15, color: IOS.gray },
  groupTitle: { fontSize: 13, color: IOS.gray, paddingHorizontal: 16, marginBottom: 6 },
  group: { backgroundColor: IOS.card, borderRadius: 12, overflow: "hidden" },
  row: { paddingLeft: 16 },
  rowInner: { flexDirection: "row", alignItems: "center", minHeight: 48, paddingRight: 16, gap: 12 },
  separator: { borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: IOS.separator },
  label: { width: 64, flexShrink: 0, fontSize: 17, color: IOS.label },
  input: { flex: 1, minWidth: 0, width: "100%", fontSize: 17, color: IOS.label, textAlign: "right", paddingVertical: 10, outlineStyle: "none" },
  foot: { fontSize: 13, color: IOS.gray, paddingHorizontal: 16, marginTop: 8 },
});
