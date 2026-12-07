// screens/WelcomeScreen.js — splash shown when the app opens:
// the two puzzle dogs click together inside the orange square (= the app logo), the name pops in,
// then the app opens by itself. Tap anywhere to skip.
// App.js shows this screen until onDone is called; it is not part of the tab navigation.
//
// HOW YOU GET HERE: nobody navigates to it. App.js shows it first, while its `entered`
// state is false. When this screen calls onDone, App.js flips that state and shows the tabs.
// DATA: reads nothing from the virtual tag and changes nothing. It only gets one prop, onDone.
// KEY IDEAS (in plain words):
// - A "screen component" is just a function that returns what to draw (JSX = HTML-like tags).
// - A "prop" is a value the parent passes in, like a function argument. onDone is a
//   "callback prop": a function we call to tell the parent "I'm finished" (data down, events up).
// - "State" (useState) is a value the screen remembers; changing it redraws the screen.
// - useEffect runs code once after the screen first appears (here: start two timers).
// - StyleSheet.create at the bottom keeps all the looks (sizes, colours) in one place.

// Imports: bring in the building blocks this file uses from React, React Native and our own files.
import { useEffect, useState } from "react";
import { Pressable, StyleSheet, Text } from "react-native";
// LinearGradient paints a smooth fade from one colour to another (extra Expo package).
import { LinearGradient } from "expo-linear-gradient";
// PuzzleDogs = our drawing of two dog halves; PopIn = a small "pop into view" animation.
import { PuzzleDogs } from "../components/Brand";
import { PopIn } from "../components/Motion";

// `{ onDone }` pulls the onDone prop out of the props object (this is called destructuring).
export default function WelcomeScreen({ onDone }) {
  // joined starts false (dogs apart). Setting it to true redraws the screen with the dogs together.
  const [joined, setJoined] = useState(false); // the two dogs click together

  // Runs once when the screen appears (the empty [] at the end means "only once").
  useEffect(() => {
    // setTimeout(fn, ms) runs fn once after ms milliseconds. 500 ms = half a second.
    const t1 = setTimeout(() => setJoined(true), 500);
    const t2 = setTimeout(onDone, 2200); // then open the app
    // The function we return is the "cleanup": React runs it when the screen goes away.
    // It cancels the timers, so they don't fire on a screen that no longer exists
    // (for example if the user tapped to skip before 2.2 seconds).
    return () => {
      clearTimeout(t1);
      clearTimeout(t2);
    };
  }, []);

  // LAYOUT (outside to inside):
  // 1. Pressable = the whole screen is one big button; tapping it calls onDone (skip the intro).
  // 2. Outer LinearGradient = the soft peach-to-orange background.
  // 3. Inner LinearGradient = the orange rounded square (the app logo) holding the puzzle dogs.
  // 4. The app name, shown only once the dogs have joined.
  // `joined ? (...) : null` is a ternary: "if joined, draw the name, otherwise draw nothing".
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

// STYLES: all the looks of this screen, created once (StyleSheet.create).
const styles = StyleSheet.create({
  // flex: 1 = "take all the available space", so the tap area fills the whole screen.
  flex: { flex: 1 },
  // Centre everything both ways; gap = space between the logo and the name.
  screen: { flex: 1, alignItems: "center", justifyContent: "center", gap: 18 },
  // The orange logo square: fixed size, rounded corners, and an orange glow (shadow) under it.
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
