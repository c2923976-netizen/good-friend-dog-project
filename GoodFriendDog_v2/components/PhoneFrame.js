// components/PhoneFrame.js — makes the web preview look like the phone app.
// On a wide browser window (laptop, projector) the app is drawn inside an iPhone-sized frame
// with a status bar, the Dynamic Island and the home indicator, so it never stretches like a website.
// On a real phone (Expo Go, or a phone browser narrower than 500 px) it does nothing: full screen.
import { Platform, StyleSheet, Text, useWindowDimensions, View } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { Ionicons } from "@expo/vector-icons";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { DogLogo } from "./Brand";

// iPhone 15 screen size in points
const SCREEN_W = 393;
const SCREEN_H = 852;
const BEZEL = 12;
const HOME_STRIP = 24; // the bar under the app with the home indicator

export default function PhoneFrame({ children, darkStatus, band }) {
  const { width, height } = useWindowDimensions();

  // A real phone: no frame, only the top band (as high as the phone's status bar)
  if (Platform.OS !== "web" || width < 500) {
    return (
      <View style={styles.full}>
        {children}
        {band ? <TopBand dark={darkStatus} /> : null}
      </View>
    );
  }

  // Shrink the whole phone when the window is short (e.g. a laptop screen)
  const scale = Math.min(1, (height - 40) / (SCREEN_H + BEZEL * 2), (width - 40) / (SCREEN_W + BEZEL * 2));
  const ink = darkStatus ? "#FFFFFF" : "#1D1D1F";

  return (
    <LinearGradient colors={["#FFF4E6", "#FFE0B8", "#F7C08A"]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.page}>
      {/* Brand on the left of the phone (only when there is room) */}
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
function TopBand({ dark }) {
  const insets = useSafeAreaInsets();
  if (insets.top === 0) return null;
  return <View pointerEvents="none" style={[styles.band, { height: insets.top }, dark ? styles.bandDark : null]} />;
}

const styles = StyleSheet.create({
  full: { flex: 1 },
  band: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    height: 50,
    zIndex: 10, // under the notification banner (zIndex 50)
    backgroundColor: "rgba(255,255,255,0.95)", // = the tab bar
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: "rgba(0,0,0,0.06)",
  },
  bandDark: { backgroundColor: "#000000", borderBottomColor: "rgba(255,255,255,0.08)" },
  page: { flex: 1, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 70, overflow: "hidden" },
  side: { width: 260, gap: 12 },
  sideTitle: { fontSize: 34, fontWeight: "bold", color: "#3A1F0B" },
  sideSub: { fontSize: 16, lineHeight: 24, color: "#7A4524" },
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
  screen: { flex: 1, borderRadius: 52, overflow: "hidden", backgroundColor: "#F5F5F7" },
  app: { height: SCREEN_H - HOME_STRIP },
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
  island: { width: 120, height: 34, borderRadius: 17, backgroundColor: "#000000", marginTop: 4 },
  icons: { flexDirection: "row", alignItems: "center", gap: 5, width: 70, justifyContent: "flex-end" },
  homeStrip: { height: HOME_STRIP, alignItems: "center", justifyContent: "center" },
  homeBar: { width: 134, height: 5, borderRadius: 3, opacity: 0.85 },
});
