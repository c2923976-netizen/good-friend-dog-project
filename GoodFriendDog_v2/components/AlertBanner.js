// components/AlertBanner.js — a notification that slides down from the top, like a phone notification.
// Shows the newest entry of tag.alerts (data/tagSimulator.js), e.g. "Lucky met Coco 🐾".
// Tap it to open that friend; it hides by itself after 5 seconds.
// Settings can turn meet notifications off (tag.notify.meet).
import { useEffect, useRef, useState } from "react";
import { Animated, Image, StyleSheet, Text, View } from "react-native";
import { getTag, onTagChange } from "../data/tagSimulator";
import { FRIENDS } from "../data/mock";
import { DogLogo } from "./Brand";
import { PressScale } from "./Motion";
import { buzz } from "./Haptics";

export default function AlertBanner({ onOpen }) {
  const [alert, setAlert] = useState(null); // the alert on screen, or null
  const y = useRef(new Animated.Value(-180)).current;
  // the messages already in the inbox when the app opens do not pop up
  const lastId = useRef(getTag().alerts.length ? getTag().alerts[0].id : 0);
  const timer = useRef(null);

  function hide() {
    Animated.timing(y, { toValue: -180, duration: 250, useNativeDriver: false }).start();
  }

  // A new alert in the tag → slide down (if that kind is switched on); 5 s later → slide up
  useEffect(() => {
    onTagChange((tag) => {
      const newest = tag.alerts[0];
      if (!newest || newest.id === lastId.current) return;
      lastId.current = newest.id;
      if (tag.notify[newest.kind] === false) return;
      setAlert(newest);
      buzz("success");
      Animated.spring(y, { toValue: 0, friction: 8, useNativeDriver: false }).start();
      clearTimeout(timer.current);
      timer.current = setTimeout(hide, 5000);
    });
  }, []);

  if (!alert) return null;
  const friend = FRIENDS.find((f) => f.id === alert.friendId);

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

const styles = StyleSheet.create({
  wrap: { position: "absolute", top: 48, left: 10, right: 10, zIndex: 50 },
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
