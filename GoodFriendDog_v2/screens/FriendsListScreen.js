// screens/FriendsListScreen.js — Tab "Friends": search + list of friends (FlatList, W5S2)
// Friends are DOGS: the dogs yours has met with the tag. Their owners are reached through them (Messages).
import { useState } from "react";
import { FlatList, Pressable, StyleSheet, Text, TextInput, View } from "react-native";
import { theme } from "../theme";
import { FRIENDS } from "../data/mock";
import { getMyDog } from "../data/tagSimulator";
import DogRow from "../components/DogRow";
import RoundButton from "../components/RoundButton";
import { Ionicons } from "@expo/vector-icons";

export default function FriendsListScreen({ navigation }) {
  // Controlled search field (W5S2, E1)
  const [search, setSearch] = useState("");

  // filter: only the friends whose name contains the search text
  const shown = FRIENDS.filter((f) => f.name.toLowerCase().includes(search.trim().toLowerCase()));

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

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: theme.background, padding: theme.space, paddingTop: 54, gap: 12 },
  header: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  title: { fontSize: 34, fontWeight: "bold", color: theme.text },
  sub: { fontSize: 15, color: theme.muted, marginTop: 4 },
  addButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: theme.primary,
    justifyContent: "center",
    alignItems: "center",
  },
  addText: { color: "#FFFFFF", fontSize: 26, fontWeight: "bold" },
  search: {
    backgroundColor: theme.line,
    borderRadius: 12,
    height: 44,
    paddingHorizontal: 12,
    fontSize: 17,
    color: theme.text,
  },
  list: { flex: 1 },
  empty: { color: theme.muted, fontSize: 16, textAlign: "center", marginTop: 40 },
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
