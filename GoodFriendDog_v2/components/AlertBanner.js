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
import { Animated, Image, Pressable, StyleSheet, Text, View } from "react-native";
// The virtual tag: getTag() reads its data now; onTagChange(fn) calls fn every time the tag changes.
import { getTag, onTagChange } from "../data/tagSimulator";
// The list of friend dogs, to find the photo of the dog in the alert.
// chatPerson(id) finds any owner who can chat, including Lucky's owner (a teammate's phone, server on)
import { chatPerson } from "../data/mock";
import { DogLogo } from "./Brand";
// buzz = a short vibration on the phone (nothing on the web).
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
  const friend = chatPerson(alert.friendId);

  // The banner: an Animated.View moved up/down by `y` (translateY = vertical shift),
  // holding a pressable card like an iOS notification: the small app icon on the left,
  // then a bold title with "now" on the right, and the message under it. The friend's photo sits on the right.
  // While pressed the card fades a little (opacity 0.8), like tapping a real iPhone notification.
  // The title turns red for "lost" alerts (ternary adds styles.titleLost, or null = nothing extra).
  return (
    <Animated.View style={[styles.wrap, { transform: [{ translateY: y }] }]}>
      <Pressable
        accessibilityLabel={"Notification: " + alert.title}
        onPressIn={() => buzz("light")}
        onPress={() => {
          hide();
          onOpen(alert);
        }}
        style={({ pressed }) => [styles.card, { opacity: pressed ? 0.8 : 1 }]}
      >
        {/* The app icon: our logo in a small rounded square (iOS app icons are rounded squares) */}
        <View style={styles.icon}>
          <DogLogo size={38} />
        </View>
        <View style={styles.info}>
          {/* Title line: bold title on the left, "now" in grey on the right */}
          <View style={styles.top}>
            <Text style={[styles.title, alert.kind === "lost" ? styles.titleLost : null]} numberOfLines={1}>
              {alert.title}
            </Text>
            <Text style={styles.time}>now</Text>
          </View>
          <Text style={styles.text} numberOfLines={2}>
            {alert.text}
          </Text>
        </View>
        {/* The friend's photo, small, on the right (like a photo attached to an iOS notification) */}
        <Image source={friend.photo} style={styles.photo} />
      </Pressable>
    </Animated.View>
  );
}

// StyleSheet.create: the looks of each piece (like CSS on a web page).
const styles = StyleSheet.create({
  // position "absolute" + zIndex 50: float above every screen instead of taking a place in the layout.
  wrap: { position: "absolute", top: 48, left: 8, right: 8, zIndex: 50 },
  // The iOS notification card: white at 95 % (0.95 = very slightly see-through), corner radius 22,
  // and a soft shadow (real iOS banners have one, so they stand out from the screen behind).
  // shadow* = shadow colour, strength, blur and offset.
  card: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    backgroundColor: "rgba(255,255,255,0.95)",
    borderRadius: 22,
    paddingVertical: 12,
    paddingHorizontal: 14,
    shadowColor: "#000000",
    shadowOpacity: 0.15,
    shadowRadius: 16,
    shadowOffset: { width: 0, height: 6 },
  },
  // The app icon: a rounded square (radius 9) that clips the logo inside it
  icon: { width: 38, height: 38, borderRadius: 9, overflow: "hidden" },
  // The text column takes the free space between the icon and the photo
  info: { flex: 1 },
  // Title line: title and "now" side by side (flexDirection "row")
  top: { flexDirection: "row", alignItems: "center", gap: 6 },
  // Bold 15 pt title (flex 1 so a long title is cut with "..." instead of pushing "now" away)
  title: { flex: 1, fontSize: 15, fontWeight: "600", color: "#000000" },
  titleLost: { color: "#FF3B30" }, // iOS system red for a lost dog
  time: { fontSize: 13, color: "#8A8A8E" },
  // The message: 15 pt, black, at most 2 lines
  text: { fontSize: 15, color: "#000000", marginTop: 1 },
  // The friend's photo on the right: a small rounded square
  photo: { width: 36, height: 36, borderRadius: 8 },
});
