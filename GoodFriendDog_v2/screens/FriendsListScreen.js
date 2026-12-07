// screens/FriendsListScreen.js — Tab "Friends": search + list of friends (FlatList, W5S2)
// Friends are DOGS: the dogs yours has met with the tag. Their owners are reached through them (Messages).
// iOS style: large title, a grey search field, and one white inset-grouped list with thin separators.
//
// HOW YOU GET HERE: the "Friends" tab in the bottom bar (its first screen, "FriendsList").
// DATA: reads the friends of the dog on show (myFriends(tag): every dog it has met) from the virtual tag.
//   Each of the owner's dogs has its own friends, so switching dog in Settings changes this list.
// KEY IDEAS:
// - State: `search` holds what is typed in the search box; `tag` is our copy of the virtual tag.
// - Subscribing: onTagChange(setTag) redraws the list when the dog on show changes or a new friend is met.
// - filter: build a NEW, shorter list each time the screen draws (the friends list itself is never changed).
// - FlatList: an efficient scrolling list that draws one row per item.
// - Navigation with params: tapping a row opens FriendDetail with only the dog's id.
// - StyleSheet: looks at the bottom.
import { useEffect, useState } from "react";
import { FlatList, StyleSheet, Text, TextInput, View } from "react-native";
import { theme } from "../theme";
import { getTag, onTagChange, activeDog, myFriends } from "../data/tagSimulator";
// DogRow = one list row (photo, name, subtitle, chevron), iOS style.
import DogRow from "../components/DogRow";
import { PressScale } from "../components/Motion";
import { Ionicons } from "@expo/vector-icons";

export default function FriendsListScreen({ navigation }) {
  // Controlled search field (W5S2, E1)
  const [search, setSearch] = useState("");
  // Subscribe to the tag (W5S1): the friends belong to the dog on show
  const [tag, setTag] = useState(getTag());
  useEffect(() => {
    onTagChange(setTag);
  }, []);
  const dog = activeDog(tag);
  const friends = myFriends(tag);

  // filter: only the friends whose name contains the search text
  // toLowerCase() on both sides makes the search ignore capitals ("bel" finds "Bella");
  // trim() ignores spaces typed at the start or end. An empty search matches every name.
  const shown = friends.filter((f) => f.name.toLowerCase().includes(search.trim().toLowerCase()));

  // LAYOUT, top to bottom:
  // 1. Header: "Friends" large title with a "+" on the right (iOS: a plain tint-coloured icon button).
  // 2. "n dogs Lucky has met", then the search field.
  // 3. The list of dogs (or an empty message).
  return (
    <View style={styles.screen}>
      <View style={styles.header}>
        <Text style={styles.title}>Friends</Text>
        {/* Add a friend = tap their tag: open the Tap tab */}
        <PressScale onPress={() => navigation.navigate("Tap")} accessibilityLabel="Add a friend by tapping their tag" scaleTo={0.85} style={styles.add}>
          <Ionicons name="add-circle" size={30} color={theme.tint} />
        </PressScale>
      </View>
      <Text style={styles.sub}>
        {friends.length === 1 ? "1 dog " : friends.length + " dogs "}
        {dog.name} has met
      </Text>

      {/* iOS search field: grey rounded box with a magnifying glass */}
      <View style={styles.search}>
        <Ionicons name="search" size={17} color={theme.muted} />
        <TextInput
          placeholder="Search"
          placeholderTextColor={theme.muted}
          value={search}
          onChangeText={setSearch}
          style={styles.searchInput}
          accessibilityLabel="Search friends"
        />
      </View>

      {/* Empty state (W6S1, slide 27): say what the user can do.
          No friends at all (a new dog) → how to make one; friends but no search match → "No results". */}
      <View style={styles.list}>
        {shown.length === 0 ? (
          <View style={styles.emptyBox}>
            <Ionicons name={friends.length === 0 ? "paw-outline" : "search"} size={40} color="#C7C7CC" />
            <Text style={styles.emptyTitle}>{friends.length === 0 ? "No friends yet" : "No Results"}</Text>
            <Text style={styles.empty}>
              {friends.length === 0 ? "Tap another dog's tag to make " + dog.name + "'s first friend." : "Try another name."}
            </Text>
          </View>
        ) : (
          <FlatList
            data={shown}
            keyExtractor={(item) => String(item.id)}
            // contentContainerStyle: the white rounded group around all the rows (iOS inset grouped list)
            contentContainerStyle={styles.group}
            renderItem={({ item, index }) => (
              <DogRow
                photo={item.photo}
                name={item.name}
                sub={item.breed + " · " + item.ownerName + "'s dog"}
                last={index === shown.length - 1}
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

// STYLES (iOS sizes: large title 34 bold, body 17, footnote 13).
const styles = StyleSheet.create({
  // Whole screen; paddingTop leaves room for the phone's status bar.
  screen: { flex: 1, backgroundColor: theme.background, paddingHorizontal: theme.space, paddingTop: 54, gap: 10 },
  header: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  title: { fontSize: 34, fontWeight: "bold", color: theme.text, letterSpacing: 0.4 },
  add: { padding: 2 },
  sub: { fontSize: 15, color: theme.muted, marginTop: -6 },
  // iOS search field
  search: { flexDirection: "row", alignItems: "center", gap: 6, backgroundColor: theme.fill, borderRadius: 10, height: 36, paddingHorizontal: 8 },
  searchInput: { flex: 1, height: 36, fontSize: 17, color: theme.text, outlineStyle: "none" },
  list: { flex: 1 },
  // the white group around the rows; its corners are rounded and it clips the rows inside
  group: { backgroundColor: theme.card, borderRadius: theme.radius, overflow: "hidden", marginBottom: 20 },
  emptyBox: { alignItems: "center", marginTop: 50, gap: 6, paddingHorizontal: 30 },
  emptyTitle: { fontSize: 20, fontWeight: "bold", color: theme.text },
  empty: { color: theme.muted, fontSize: 15, textAlign: "center" },
});
