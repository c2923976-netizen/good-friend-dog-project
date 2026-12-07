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
// iOS style (Dec 2026, team request): the colours below are Apple's own iOS system colours (light mode),
// so every screen looks like a real iPhone app. The app's one accent ("tint") is the brand orange.
export const theme = {
  tint: "#E8782F", // the app's accent colour (iOS "tint"): filled buttons, icons, chosen tab, switches
  tintLight: "#FDEBDD", // the tint on a very light background (iOS "tinted" buttons)
  primary: "#007AFF", // iOS system blue: text links, "Back", "Edit" / "Done"
  link: "#007AFF", // iOS system blue: links (phone numbers, emails)
  background: "#F2F2F7", // iOS grouped background: the light grey behind the white lists
  card: "#FFFFFF", // white: list groups and cards
  text: "#000000", // iOS label: titles and text
  muted: "#8A8A8E", // iOS secondary label: subtitles, hints
  line: "#E5E5EA", // grey: thin lines and empty tracks
  separator: "#C6C6C8", // iOS separator: the hairline between list rows
  fill: "#E3E3E8", // iOS fill: search fields, grey buttons, segmented control track
  chevron: "#C4C4C7", // the "›" at the end of a tappable row
  dark: "#1D1D1F", // dark cards
  darkCard: "#1C1C1E", // cards on a black screen
  darkMuted: "#A1A1A6", // grey text on dark
  black: "#000000", // black screens (Lost, Tap)
  danger: "#FF3B30", // iOS system red: LOST, delete
  dangerLight: "#FF3B30", // red dot and LOST switch
  success: "#248A3D", // green text: vaccine, walks
  successLight: "#34C759", // iOS system green: dots, switches
  successBg: "#E8F5EC", // light green icon box
  infoBg: "#E5F0FC", // light blue icon box
  tagScreen: "#EDEBE3", // the e-paper screen of the tag
  // Sizes (numbers, not colours). In React Native a plain number means "points",
  // a size that looks the same on every phone screen.
  space: 16, // iOS side margin: the usual gap / padding around things
  radius: 12, // iOS inset-grouped list corners (borderRadius)
  radiusLarge: 16, // rounder corners for bigger cards
};
