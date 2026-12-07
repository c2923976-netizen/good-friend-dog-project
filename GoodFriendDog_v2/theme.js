// theme.js — colours and spacing in one place (W6S1, slide 26)
// Same colours as the canvas design (Apple-inspired: light grey, near black, one blue).
//
// What it is for: instead of typing "#F5F5F7" in twenty screens, every screen writes
// theme.background. If the team wants a new colour later, it is changed here once and the
// whole app follows. Screens and components bring it in with:
//   import { theme } from "../theme";
//
// Key ideas for beginners:
// - "export" makes something in this file available to other files (they "import" it).
// - "const" makes a name that always points to the same thing (here: the theme object).
// - An object { key: value, ... } is a set of labelled values. theme.primary reads one of them.
// - Colours are written as hex codes: "#" + red, green, blue in two letters/numbers each
//   (00 = none, FF = full). "#FFFFFF" is white, "#000000" is black.

// The theme object: colour names (what they are used for) → colour codes
export const theme = {
  primary: "#0071E3", // blue: main buttons, active choices
  link: "#0066CC", // blue: text links
  background: "#F5F5F7", // light grey: screens
  card: "#FFFFFF", // white: cards
  text: "#1D1D1F", // near black: titles and text
  muted: "#6E6E73", // grey: secondary text
  line: "#E8E8ED", // grey: lines and empty tracks
  dark: "#1D1D1F", // dark cards
  darkCard: "#1C1C1E", // cards on a black screen
  darkMuted: "#A1A1A6", // grey text on dark
  black: "#000000", // black screens (Lost, Tap)
  danger: "#D70015", // red: LOST
  dangerLight: "#FF3B30", // red dot and LOST switch
  success: "#248A3D", // green: vaccine, walks
  successLight: "#34C759", // green dot
  successBg: "#E8F5EC", // light green icon box
  infoBg: "#E5F0FC", // light blue icon box
  tagScreen: "#EDEBE3", // the e-paper screen of the tag
  // Sizes (numbers, not colours). In React Native a plain number means "points",
  // a size that looks the same on every phone screen.
  space: 20, // the usual gap / padding around things
  radius: 20, // how round the corners of cards are (borderRadius)
  radiusLarge: 24, // rounder corners for bigger cards
};
