// components/PhoneFrame.js — makes the web preview look like the phone app.
// On a wide browser window (laptop, projector) the app is drawn inside an iPhone-sized frame
// with a status bar, the Dynamic Island and the home indicator, so it never stretches like a website.
// On a real phone (Expo Go, or a phone browser narrower than 500 px) it does nothing: full screen.
//
// WHERE IT APPEARS: App.js wraps the WHOLE app in it: <PhoneFrame ...>{the app}</PhoneFrame>.
//
// KEY IDEAS FOR A BEGINNER
// - Props:
//     children   = the entire app (whatever App.js puts inside <PhoneFrame>)
//     darkStatus = true on dark screens (e.g. Lost): status bar text turns white, the band black
//     band       = true to draw a solid strip behind the status bar, so scrolled content
//                  does not run under the clock and battery icons
// - Platform.OS says where we run ("web", "ios", "android"). useWindowDimensions() gives the window's
//   width and height and makes the component redraw when the window is resized.
// - The status bar, Dynamic Island and home bar drawn here are FAKE (just shapes and text) — they only
//   exist to make the web demo look like an iPhone. "9:41" is the time Apple always shows in its pictures.
import { Platform, StyleSheet, Text, useWindowDimensions, View } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { Ionicons } from "@expo/vector-icons";
// The "safe area" = the part of a real phone screen not covered by the notch / status bar.
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { DogLogo } from "./Brand";

// iPhone 15 screen size in points
// (BEZEL = the black border around the screen; all four are used to size the frame in the styles below)
const SCREEN_W = 393;
const SCREEN_H = 852;
const BEZEL = 12;
const HOME_STRIP = 24; // the bar under the app with the home indicator

export default function PhoneFrame({ children, darkStatus, band }) {
  // { width, height } = destructuring: take these two values out of the object useWindowDimensions() returns.
  const { width, height } = useWindowDimensions();

  // A real phone: no frame, only the top band (as high as the phone's status bar)
  // (|| means "or": not on the web, OR a narrow browser window like a phone's)
  // `band ? <TopBand /> : null` = draw the band only when App.js asks for it.
  if (Platform.OS !== "web" || width < 500) {
    return (
      <View style={styles.full}>
        {children}
        {band ? <TopBand dark={darkStatus} /> : null}
      </View>
    );
  }

  // Shrink the whole phone when the window is short (e.g. a laptop screen)
  // Math.min picks the smallest of: 1 (never bigger than real size), the fit for the height,
  // and the fit for the width (each leaves a 40 px margin). The result is used as a zoom factor.
  const scale = Math.min(1, (height - 40) / (SCREEN_H + BEZEL * 2), (width - 40) / (SCREEN_W + BEZEL * 2));
  // "ink" = the colour of the status bar text and icons: white on dark screens, near-black otherwise.
  const ink = darkStatus ? "#FFFFFF" : "#1D1D1F";

  // The web version: an orange gradient page with (on wide windows) the brand text on the left and
  // the phone on the right. The phone is a black rounded box (bezel) holding the screen; inside the screen,
  // the app is drawn first and the band / status bar are drawn AFTER it with position "absolute",
  // so they float on top. pointerEvents "none" on them lets taps pass through to the app underneath.
  return (
    <LinearGradient colors={["#FFF4E6", "#FFE0B8", "#F7C08A"]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.page}>
      {/* Brand on the left of the phone (only when there is room: a window wider than 900 px) */}
      {width > 900 ? (
        <View style={styles.side}>
          <DogLogo size={64} />
          <Text style={styles.sideTitle}>Good Friend Dog</Text>
          <Text style={styles.sideSub}>Dogs say hello with their tags.{"\n"}Interactive prototype · CPD Group 3</Text>
        </View>
      ) : null}

      <View style={[styles.phone, { transform: [{ scale: scale }] }]}>
        <View style={styles.screen}>
          {/* The app itself, between the status bar overlay and the home strip */}
          <View style={styles.app}>{children}</View>

          {/* Top band behind the status bar, the same colour as the tab bar at the bottom (team review):
              content scrolls under it, so the time and battery stay readable */}
          {band ? <View pointerEvents="none" style={[styles.band, darkStatus ? styles.bandDark : null]} /> : null}

          {/* Status bar: time on the left, signal / wifi / battery on the right */}
          <View pointerEvents="none" style={styles.statusBar}>
            <Text style={[styles.time, { color: ink }]}>9:41</Text>
            <View style={styles.island} />
            <View style={styles.icons}>
              <Ionicons name="cellular" size={15} color={ink} />
              <Ionicons name="wifi" size={16} color={ink} />
              <Ionicons name="battery-full" size={22} color={ink} />
            </View>
          </View>

          {/* Home indicator */}
          <View style={[styles.homeStrip, { backgroundColor: darkStatus ? "#000000" : "#FFFFFF" }]}>
            <View style={[styles.homeBar, { backgroundColor: ink }]} />
          </View>
        </View>
      </View>
    </LinearGradient>
  );
}

// On a real phone: the band is as tall as the status bar (safe-area inset; 0 in a phone browser)
// A small helper component, only used above. Prop: dark = black band instead of white.
// It is its own component because useSafeAreaInsets is a hook, and hooks must be called at the top
// of a component (not inside an if), so it cannot sit inside PhoneFrame's phone-only branch.
function TopBand({ dark }) {
  // insets.top = how many points the status bar / notch covers at the top of this phone.
  const insets = useSafeAreaInsets();
  // Nothing covers the top (e.g. a phone browser): no band needed.
  if (insets.top === 0) return null;
  return <View pointerEvents="none" style={[styles.band, { height: insets.top }, dark ? styles.bandDark : null]} />;
}

// The looks (StyleSheet.create works like CSS).
const styles = StyleSheet.create({
  // flex 1 = fill the whole screen
  full: { flex: 1 },
  // The strip behind the status bar, floating on top of the app (position absolute, pinned to the top).
  band: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    height: 50,
    zIndex: 10, // under the notification banner (zIndex 50)
    backgroundColor: "#F9F9F9", // the same light grey as the iOS tab bar at the bottom
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: "rgba(0,0,0,0.06)",
  },
  bandDark: { backgroundColor: "#000000", borderBottomColor: "rgba(255,255,255,0.08)" },
  // Web page around the phone: brand text and phone side by side, centred, 70 px apart.
  page: { flex: 1, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 70, overflow: "hidden" },
  side: { width: 260, gap: 12 },
  sideTitle: { fontSize: 34, fontWeight: "bold", color: "#3A1F0B" },
  sideSub: { fontSize: 16, lineHeight: 24, color: "#7A4524" },
  // The phone body: screen size + the bezel on both sides, dark grey, very rounded, with a big soft shadow.
  phone: {
    width: SCREEN_W + BEZEL * 2,
    height: SCREEN_H + BEZEL * 2,
    padding: BEZEL,
    borderRadius: 64,
    backgroundColor: "#1D1D1F",
    borderWidth: 2,
    borderColor: "#4A4A4F",
    shadowColor: "#50280A",
    shadowOpacity: 0.35,
    shadowRadius: 40,
    shadowOffset: { width: 0, height: 24 },
  },
  // The glass: overflow "hidden" cuts the app to the rounded screen corners.
  screen: { flex: 1, borderRadius: 52, overflow: "hidden", backgroundColor: "#F5F5F7" },
  // The app gets the screen height minus the home strip at the bottom.
  app: { height: SCREEN_H - HOME_STRIP },
  // Fake status bar: time | Dynamic Island | icons, spread across the top.
  statusBar: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    height: 50,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 30,
  },
  time: { fontSize: 16, fontWeight: "bold", width: 70 },
  // The Dynamic Island: a black pill shape in the middle of the status bar.
  island: { width: 120, height: 34, borderRadius: 17, backgroundColor: "#000000", marginTop: 4 },
  icons: { flexDirection: "row", alignItems: "center", gap: 5, width: 70, justifyContent: "flex-end" },
  homeStrip: { height: HOME_STRIP, alignItems: "center", justifyContent: "center" },
  homeBar: { width: 134, height: 5, borderRadius: 3, opacity: 0.85 },
});
