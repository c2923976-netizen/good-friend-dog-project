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
//
// iOS STYLE (Dec 2026, team request): like the launch screen of an iPhone app: a plain white page,
// the logo as a flat orange app icon (rounded square, no gradient, no glow) and the name in black.

// Imports: bring in the building blocks this file uses from React, React Native and our own files.
import { useEffect, useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
// theme = the app's shared colours (theme.tint is the brand orange, theme.text is black).
import { theme } from "../theme";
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
  //    It is also the white page itself (styles.screen).
  // 2. The orange rounded square (the app logo, like an app icon) holding the puzzle dogs.
  // 3. The app name, shown only once the dogs have joined.
  // `joined ? (...) : null` is a ternary: "if joined, draw the name, otherwise draw nothing".
  return (
    <Pressable style={styles.screen} onPress={onDone} accessibilityLabel="Open the app">
      <View style={styles.logo}>
        <PuzzleDogs size={104} joined={joined} />
      </View>
      {joined ? (
        <PopIn delay={200}>
          <Text style={styles.name}>Good Friend Dog</Text>
        </PopIn>
      ) : null}
    </Pressable>
  );
}

// STYLES: all the looks of this screen, created once (StyleSheet.create).
const styles = StyleSheet.create({
  // flex: 1 = "take all the available space", so the white page (and the tap area) fills the whole screen.
  // Centre everything both ways; gap = space between the logo and the name.
  screen: { flex: 1, backgroundColor: "#FFFFFF", alignItems: "center", justifyContent: "center", gap: 20 },
  // The logo: a flat orange square with iOS app-icon corners (about 22 % of its size), no shadow.
  logo: {
    width: 150,
    height: 150,
    borderRadius: 34,
    backgroundColor: theme.tint,
    alignItems: "center",
    justifyContent: "center",
  },
  // The app name: 28 pt bold in iOS black, with the small letter spacing Apple uses for big titles.
  name: { fontSize: 28, fontWeight: "700", color: theme.text, letterSpacing: 0.3 },
});
