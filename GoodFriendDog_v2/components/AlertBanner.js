// components/AlertBanner.js — a notification that slides down from the top, like a phone notification.
// Shows the newest entry of tag.alerts (data/tagSimulator.js), e.g. "Lucky met Coco 🐾".
// Tap it to open that friend; it hides by itself after 5 seconds.
// Settings can turn meet notifications off (tag.notify.meet).
//
// WHERE IT APPEARS: App.js puts it once on top of every screen, so a banner can slide in anywhere.
//
// KEY IDEAS FOR A BEGINNER
// - Props: onOpen = a function from App.js; we call it with the alert when the banner is tapped,
//   and App.js opens the right chat / friend page ("events up", W5S2).
// - State (useState) `alert`: which alert is showing. Changing it redraws the banner.
// - Animated.Value `y`: how far up/down the banner is. -180 = hidden above the screen, 0 = visible.
//   Moving it with an animation makes the banner slide instead of jumping.
// - useRef: a box that keeps a value between redraws WITHOUT redrawing when it changes.
//   Good for things the screen does not show: the last alert id seen, and the hide timer.
import { useEffect, useRef, useState } from "react";
import { Animated, Image, StyleSheet, Text, View } from "react-native";
// The virtual tag: getTag() reads its data now; onTagChange(fn) calls fn every time the tag changes.
import { getTag, onTagChange } from "../data/tagSimulator";
// The list of friend dogs, to find the photo of the dog in the alert.
import { FRIENDS } from "../data/mock";
import { DogLogo } from "./Brand";
// PressScale = a button that shrinks a little when pressed (see Motion.js).
import { PressScale } from "./Motion";
import { buzz } from "./Haptics";

// Draws the banner (or nothing, when there is no alert).
export default function AlertBanner({ onOpen }) {
  const [alert, setAlert] = useState(null); // the alert on screen, or null
  // Start hidden, 180 px above the top. .current takes the value out of the ref box.
  const y = useRef(new Animated.Value(-180)).current;
  // the messages already in the inbox when the app opens do not pop up
  // (ternary: if there are alerts, remember the newest one's id, otherwise 0)
  const lastId = useRef(getTag().alerts.length ? getTag().alerts[0].id : 0);
  // Holds the id of the 5-second timer, so we can cancel it if a newer alert arrives.
  const timer = useRef(null);

  // Slide the banner back up out of sight in 250 ms. (useNativeDriver: false so it also works on the web.)
  function hide() {
    Animated.timing(y, { toValue: -180, duration: 250, useNativeDriver: false }).start();
  }

  // A new alert in the tag → slide down (if that kind is switched on); 5 s later → slide up
  // useEffect with [] runs once, after the first draw: here we start listening to the tag.
  useEffect(() => {
    onTagChange((tag) => {
      // alerts[0] is the newest alert.
      const newest = tag.alerts[0];
      // No alert, or one we have already shown? Then do nothing ("return" leaves the function early).
      if (!newest || newest.id === lastId.current) return;
      lastId.current = newest.id;
      // The user switched this kind of notification off in Settings.
      if (tag.notify[newest.kind] === false) return;
      setAlert(newest);
      buzz("success");
      // Spring down to y = 0 (on screen) with a small bounce.
      Animated.spring(y, { toValue: 0, friction: 8, useNativeDriver: false }).start();
      // Cancel the old hide timer (if any) and start a new 5-second one.
      clearTimeout(timer.current);
      timer.current = setTimeout(hide, 5000);
    });
  }, []);

  // Nothing to show yet: returning null draws nothing.
  if (!alert) return null;
  // Find the friend dog this alert is about (for its photo).
  const friend = FRIENDS.find((f) => f.id === alert.friendId);

  // The banner: an Animated.View moved up/down by `y` (translateY = vertical shift),
  // holding a pressable card with the app name, the dog photo, a title and text.
  // The title turns red for "lost" alerts (ternary adds styles.titleLost, or null = nothing extra).
  return (
    <Animated.View style={[styles.wrap, { transform: [{ translateY: y }] }]}>
      <PressScale
        scaleTo={0.97}
        accessibilityLabel={"Notification: " + alert.title}
        onPress={() => {
          hide();
          onOpen(alert);
        }}
        style={styles.card}
      >
        <View style={styles.top}>
          <DogLogo size={20} />
          <Text style={styles.app}>GOOD FRIEND DOG</Text>
          <Text style={styles.time}>now</Text>
        </View>
        <View style={styles.body}>
          <Image source={friend.photo} style={styles.photo} />
          <View style={styles.info}>
            <Text style={[styles.title, alert.kind === "lost" ? styles.titleLost : null]}>{alert.title}</Text>
            <Text style={styles.text} numberOfLines={2}>
              {alert.text}
            </Text>
          </View>
        </View>
      </PressScale>
    </Animated.View>
  );
}

// StyleSheet.create: the looks of each piece (like CSS on a web page).
const styles = StyleSheet.create({
  // position "absolute" + zIndex 50: float above every screen instead of taking a place in the layout.
  wrap: { position: "absolute", top: 48, left: 10, right: 10, zIndex: 50 },
  // The white rounded card with a soft shadow (shadow* = shadow colour, strength, blur and offset).
  card: {
    backgroundColor: "rgba(250,250,250,0.97)",
    borderRadius: 22,
    padding: 12,
    gap: 8,
    shadowColor: "#000000",
    shadowOpacity: 0.22,
    shadowRadius: 18,
    shadowOffset: { width: 0, height: 8 },
  },
  // Top line: logo, app name, "now". flexDirection "row" = place children side by side.
  top: { flexDirection: "row", alignItems: "center", gap: 6 },
  app: { flex: 1, fontSize: 12, fontWeight: "600", color: "#6E6E73", letterSpacing: 0.3 },
  time: { fontSize: 12, color: "#8E8E93" },
  body: { flexDirection: "row", gap: 10, alignItems: "center" },
  photo: { width: 40, height: 40, borderRadius: 10 },
  info: { flex: 1 },
  title: { fontSize: 15, fontWeight: "bold", color: "#1D1D1F" },
  titleLost: { color: "#D70015" },
  text: { fontSize: 13, color: "#3A3A3C" },
});
