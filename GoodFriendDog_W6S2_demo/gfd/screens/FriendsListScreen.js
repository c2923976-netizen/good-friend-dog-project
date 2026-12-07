// screens/FriendsListScreen.js — Tab "Friends", first screen of the stack
import { FlatList, StyleSheet, Text, View } from "react-native";
import { theme } from "../theme";
import { FRIENDS } from "../data/mock";
import DogCard from "../components/DogCard";

export default function FriendsListScreen({ navigation }) {
  // Empty state (W6S1, slide 27): no data is not an error
  if (FRIENDS.length === 0) {
    return (
      <View style={styles.screen}>
        <Text style={styles.empty}>
          No friends yet. Tap another dog's tag to add one.
        </Text>
      </View>
    );
  }

  return (
    <View style={styles.screen}>
      <FlatList
        data={FRIENDS}
        keyExtractor={(item) => String(item.id)}
        renderItem={({ item }) => (
          <DogCard
            name={item.name}
            breed={item.breed}
            ownerName={item.ownerName}
            // Pass only the id (W6S1, slide 9)
            onPress={() =>
              navigation.navigate("FriendDetail", { id: item.id, name: item.name })
            }
          />
        )}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: theme.background, padding: theme.space },
  empty: { color: theme.muted, fontSize: 16, textAlign: "center", marginTop: 40 },
});
