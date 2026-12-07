// screens/FriendsListScreen.js — Tab "Friends": search + list of friends (FlatList, W5S2)
// Friends are DOGS: the dogs yours has met with the tag. Their owners are reached through them (Messages).
//
// HOW YOU GET HERE: the "Friends" tab in the bottom bar (its first screen, "FriendsList").
// DATA: reads FRIENDS (mock data) and the active dog's name (getMyDog()). Changes nothing.
// KEY IDEAS:
// - State: `search` holds what is typed in the search box.
// - filter: build a NEW, shorter list from FRIENDS each time the screen draws (FRIENDS itself
//   is never changed).
// - FlatList: an efficient scrolling list that draws one row per item.
// - Navigation with params: tapping a row opens FriendDetail with only the dog's id.
// - StyleSheet: looks at the bottom.
import { useState } from "react";
import { FlatList, Pressable, StyleSheet, Text, TextInput, View } from "react-native";
import { theme } from "../theme";
import { FRIENDS } from "../data/mock";
import { getMyDog } from "../data/tagSimulator";
// DogRow = one list row (photo, name, subtitle) on a card in the dog's fur colour.
import DogRow from "../components/DogRow";
// RoundButton = round orange button that holds an icon.
import RoundButton from "../components/RoundButton";
import { Ionicons } from "@expo/vector-icons";

export default function FriendsListScreen({ navigation }) {
  // Controlled search field (W5S2, E1)
  const [search, setSearch] = useState("");

  // filter: only the friends whose name contains the search text
  // toLowerCase() on both sides makes the search ignore capitals ("bel" finds "Bella");
  // trim() ignores spaces typed at the start or end. An empty search matches every name.
  const shown = FRIENDS.filter((f) => f.name.toLowerCase().includes(search.trim().toLowerCase()));

  // LAYOUT, top to bottom:
  // 1. Header: "Friends" title + "n dogs Lucky has met", and a round "+" button on the right.
  // 2. Search box.
  // 3. The list of dogs (or "No match" when the search finds nothing).
  return (
    <View style={styles.screen}>
      <View style={styles.header}>
        <View>
          <Text style={styles.title}>Friends</Text>
          <Text style={styles.sub}>{FRIENDS.length} dogs {getMyDog().name} has met</Text>
        </View>
        {/* Add a friend = tap their tag: open the Tap tab */}
        <RoundButton onPress={() => navigation.navigate("Tap")} accessibilityLabel="Add a friend by tapping their tag">
          <Ionicons name="add" size={26} color="#3A1F0B" />
        </RoundButton>
      </View>

      <TextInput
        placeholder="Search"
        value={search}
        onChangeText={setSearch}
        style={styles.search}
        accessibilityLabel="Search friends"
      />

      {/* Empty state (W6S1, slide 27): say what the user can do */}
      {/* flex: 1 takes the free space between the search and the hint (W4S2, E5) */}
      {/* Ternary: no results -> the "No match" text; otherwise -> the FlatList.
          FlatList needs: data (the array), keyExtractor (a unique text key per item, so React
          can keep track of rows), renderItem (how to draw one item; { item } is that friend). */}
      <View style={styles.list}>
      {shown.length === 0 ? (
        <Text style={styles.empty}>No match</Text>
      ) : (
        <FlatList
          data={shown}
          keyExtractor={(item) => String(item.id)}
          renderItem={({ item }) => (
            <DogRow
              photo={item.photo}
              fur={item.fur}
              name={item.name}
              sub={item.breed + " · " + item.ownerName + "'s dog"}
              // Pass only the id (W6S1, slide 9)
              onPress={() => navigation.navigate("FriendDetail", { id: item.id })}
            />
          )}
        />
      )}
      </View>
    </View>
  );
}

// STYLES.
const styles = StyleSheet.create({
  // Whole screen; paddingTop leaves room for the phone's status bar.
  screen: { flex: 1, backgroundColor: theme.background, padding: theme.space, paddingTop: 54, gap: 12 },
  // Title block on the left, "+" button on the right.
  header: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  title: { fontSize: 34, fontWeight: "bold", color: theme.text },
  sub: { fontSize: 15, color: theme.muted, marginTop: 4 },
  // addButton / addText: the old "+" button, replaced by RoundButton; not used now.
  addButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: theme.primary,
    justifyContent: "center",
    alignItems: "center",
  },
  addText: { color: "#FFFFFF", fontSize: 26, fontWeight: "bold" },
  // Grey rounded search box.
  search: {
    backgroundColor: theme.line,
    borderRadius: 12,
    height: 44,
    paddingHorizontal: 12,
    fontSize: 17,
    color: theme.text,
  },
  // The list area fills the rest of the screen; "No match" is centred grey text.
  list: { flex: 1 },
  empty: { color: theme.muted, fontSize: 16, textAlign: "center", marginTop: 40 },
  // hintCard ... hintText: an old dark hint card under the list; not used now.
  hintCard: {
    flexDirection: "row",
    alignItems: "center",
    gap: 14,
    backgroundColor: theme.dark,
    borderRadius: theme.radius,
    padding: 18,
  },
  hintIcon: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: theme.primary,
    justifyContent: "center",
    alignItems: "center",
  },
  hintIconText: { color: "#FFFFFF", fontSize: 12, fontWeight: "bold" },
  hintText: { flex: 1, color: "#F5F5F7", fontSize: 15 },
});
