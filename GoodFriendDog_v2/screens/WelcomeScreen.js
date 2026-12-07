// screens/WelcomeScreen.js — splash shown when the app opens:
// the two puzzle dogs click together inside the orange square (= the app logo), the name pops in,
// then the app opens by itself. Tap anywhere to skip.
// App.js shows this screen until onDone is called; it is not part of the tab navigation.
import { useEffect, useState } from "react";
import { Pressable, StyleSheet, Text } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { PuzzleDogs } from "../components/Brand";
import { PopIn } from "../components/Motion";

export default function WelcomeScreen({ onDone }) {
  const [joined, setJoined] = useState(false); // the two dogs click together

  useEffect(() => {
    const t1 = setTimeout(() => setJoined(true), 500);
    const t2 = setTimeout(onDone, 2200); // then open the app
    return () => {
      clearTimeout(t1);
      clearTimeout(t2);
    };
  }, []);

  return (
    <Pressable style={styles.flex} onPress={onDone} accessibilityLabel="Open the app">
      <LinearGradient colors={["#FFF4E6", "#FFE0B8", "#FFC07A"]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.screen}>
        <LinearGradient colors={["#FFC07A", "#E8782F"]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.logo}>
          <PuzzleDogs size={104} joined={joined} />
        </LinearGradient>
        {joined ? (
          <PopIn delay={200}>
            <Text style={styles.name}>Good Friend Dog</Text>
          </PopIn>
        ) : null}
      </LinearGradient>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  screen: { flex: 1, alignItems: "center", justifyContent: "center", gap: 18 },
  logo: {
    width: 150,
    height: 150,
    borderRadius: 36,
    alignItems: "center",
    justifyContent: "center",
    shadowColor: "#E8782F",
    shadowOpacity: 0.45,
    shadowRadius: 24,
    shadowOffset: { width: 0, height: 14 },
  },
  name: { fontSize: 30, fontWeight: "bold", color: "#3A1F0B" },
});
