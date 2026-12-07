// screens/LiveMapScreen.web.js — My Dog › Live map (web version: laptop and phone browser)
//
// NOTE FOR THE TEACHER: this screen goes beyond the Week 4–6 slides on purpose.
// It uses two extra libraries (leaflet, react-leaflet) for a real OpenStreetMap map,
// and setInterval for "live" tracking. Expo picks this file only on the web
// (the ".web.js" ending); the phone app uses LiveMapScreen.js instead.
import { useEffect, useState } from "react";
import { Image, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { Asset } from "expo-asset";
import { MapContainer, TileLayer, Marker, Circle, Popup, useMap } from "react-leaflet";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import { LinearGradient } from "expo-linear-gradient";
import { Ionicons } from "@expo/vector-icons";
import { theme } from "../theme";
import { FRIENDS } from "../data/mock";
import { getTag, onTagChange, moveDog, checkIn, FRIEND_SPOTS, activeDog } from "../data/tagSimulator";
import { MAP_FILTERS, PLACES } from "../data/explore";
import BackButton from "../components/BackButton";
import { PopIn, PressScale } from "../components/Motion";

// URL of a photo of the project (Leaflet needs a text URL, not require)
function photoUrl(source) {
  return Asset.fromModule(source).uri;
}

// A round photo marker; red ring when the dog is lost
function dogIcon(source, size, ring) {
  return L.divIcon({
    className: "",
    iconSize: [size, size],
    iconAnchor: [size / 2, size / 2],
    html:
      '<div style="width:' + size + "px;height:" + size + "px;border-radius:50%;" +
      "border:3px solid " + ring + ";box-shadow:0 4px 12px rgba(0,0,0,.35);" +
      "background:url(" + photoUrl(source) + ") center/cover #eee\"></div>",
  });
}

// A small pin for the taps of strangers while lost
const tapIcon = L.divIcon({
  className: "",
  iconSize: [18, 18],
  iconAnchor: [9, 9],
  html: '<div style="width:18px;height:18px;border-radius:50%;background:#FF3B30;border:3px solid #fff;box-shadow:0 2px 6px rgba(0,0,0,.4)"></div>',
});

// Pins for places: a coloured circle with a symbol (park, vet, lost alert)
const PLACE_LOOK = {
  park: { color: "#34A853", symbol: "🌳" },
  vet: { color: "#0A84FF", symbol: "✚" },
  alert: { color: "#FF3B30", symbol: "!" },
};
function placeIcon(type) {
  const look = PLACE_LOOK[type];
  return L.divIcon({
    className: "",
    iconSize: [34, 34],
    iconAnchor: [17, 17],
    html:
      '<div style="width:34px;height:34px;border-radius:50%;background:' + look.color +
      ';border:3px solid #fff;box-shadow:0 4px 10px rgba(0,0,0,.35);display:flex;align-items:center;justify-content:center;' +
      'color:#fff;font:bold 16px sans-serif">' + look.symbol + "</div>",
  });
}

// Keeps the map centred on Lucky while he moves
// When the user turns a filter on or off: zoom the map so Lucky and every shown pin fit on screen
function FitPins({ filters, lat, lng }) {
  const map = useMap();
  useEffect(() => {
    const points = [[lat, lng]];
    if (filters.friend) FRIEND_SPOTS.forEach((s) => points.push([s.lat, s.lng]));
    PLACES.filter((p) => filters[p.type]).forEach((p) => points.push([p.lat, p.lng]));
    if (points.length === 1) map.setView([lat, lng], 17); // only Lucky: close up
    else map.fitBounds(points, { padding: [50, 50], maxZoom: 17 });
  }, [filters]);
  return null;
}

function FollowDog({ lat, lng, follow }) {
  const map = useMap();
  useEffect(() => {
    // only move the map when Lucky gets close to its edge (so the shown pins stay in view)
    if (follow && !map.getBounds().pad(-0.05).contains([lat, lng])) map.panTo([lat, lng]);
  }, [lat, lng, follow]);
  return null;
}

export default function LiveMapScreen({ navigation }) {
  const [tag, setTag] = useState(getTag());
  const [live, setLive] = useState(true); // live tracking on/off
  const [follow, setFollow] = useState(true); // keep Lucky in the centre
  // Quick filters under the map (idea from the "Fluffies" video): which pins are shown.
  // All off at first: the map shows only Lucky; tapping a button turns its pins on.
  const [filters, setFilters] = useState({ friend: false, park: false, vet: false, alert: false });
  // The pin that was tapped: { kind: "friend", id } or { kind: "place", id }, or null
  const [selected, setSelected] = useState(null);
  const [helping, setHelping] = useState([]); // ids of lost alerts the user is helping with

  // The tag calls us at every change
  useEffect(() => {
    onTagChange(setTag);
  }, []);

  // Live tracking: the tag sends a new GPS point every second (a dog walks ~1.5 m in that time)
  useEffect(() => {
    if (!live) return;
    const timer = setInterval(() => moveDog(1), 1000);
    return () => clearInterval(timer);
  }, [live]);

  const lost = tag.mode === "lost";
  const ring = lost ? "#FF3B30" : "#F2893B";

  // A new object: switch one filter on/off (spread, W5S2)
  function toggleFilter(id) {
    setFilters({ ...filters, [id]: !filters[id] });
    setSelected(null);
  }

  // The card under the tapped pin
  const friend = selected && selected.kind === "friend" ? FRIENDS.find((f) => f.id === selected.id) : null;
  const place = selected && selected.kind === "place" ? PLACES.find((p) => p.id === selected.id) : null;

  function placeAction(p) {
    if (p.type === "park") navigation.navigate("Messages"); // invite a friend in the chats
    if (p.type === "vet") {
      checkIn(p.name, "vet");
      navigation.navigate("Check-ins");
    }
    if (p.type === "alert") setHelping([...helping, p.id]);
  }

  return (
    <ScrollView style={styles.screen}>
      <View style={styles.content}>
        <BackButton label="My Dog" onPress={() => navigation.goBack()} />
        <View style={styles.header}>
          <Text style={styles.title}>Live map</Text>
          <Text style={lost ? styles.badgeLost : styles.badgeLive}>
            {lost ? "● LOST" : live ? "● LIVE" : "PAUSED"}
          </Text>
        </View>

        <View style={styles.mapBox}>
          <MapContainer
            center={[tag.location.lat, tag.location.lng]}
            zoom={17}
            style={{ height: 420, width: "100%" }}
            scrollWheelZoom={true}
          >
            <TileLayer
              attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
              url="https://tile.openstreetmap.org/{z}/{x}/{y}.png"
            />
            {/* Lost: the area where Lucky was last seen */}
            {lost ? (
              <Circle center={[tag.location.lat, tag.location.lng]} radius={120} pathOptions={{ color: "#FF3B30", fillOpacity: 0.12 }} />
            ) : null}
            {/* Friends nearby: tap = photo card under the map */}
            {filters.friend
              ? FRIEND_SPOTS.map((spot) => {
                  const f = FRIENDS.find((x) => x.id === spot.id);
                  return (
                    <Marker
                      key={spot.id}
                      position={[spot.lat, spot.lng]}
                      icon={dogIcon(f.photo, 38, "#FFFFFF")}
                      eventHandlers={{ click: () => setSelected({ kind: "friend", id: f.id }) }}
                    />
                  );
                })
              : null}
            {/* Places: dog parks, vets, lost dog alerts */}
            {PLACES.filter((p) => filters[p.type]).map((p) => (
              <Marker key={p.id} position={[p.lat, p.lng]} icon={placeIcon(p.type)} eventHandlers={{ click: () => setSelected({ kind: "place", id: p.id }) }} />
            ))}
            {/* Strangers who tapped the tag while Lucky was lost */}
            {tag.lostTaps.map((tap) => (
              <Marker key={tap.id} position={[tap.lat, tap.lng]} icon={tapIcon}>
                <Popup>Tag tapped at {tap.place}, {tap.time}</Popup>
              </Marker>
            ))}
            {/* Lucky */}
            <Marker position={[tag.location.lat, tag.location.lng]} icon={dogIcon(activeDog(tag).photo, 54, ring)}>
              <Popup>{activeDog(tag).name} · {lost ? "LOST" : "on a walk"}</Popup>
            </Marker>
            <FollowDog lat={tag.location.lat} lng={tag.location.lng} follow={follow} />
            <FitPins filters={filters} lat={tag.location.lat} lng={tag.location.lng} />
          </MapContainer>

          {/* Pop-up card for the tapped pin (over the bottom of the map) */}
          {friend || place ? (
            <PopIn key={selected.kind + selected.id} style={styles.pinCard}>
              {friend ? (
                <Image source={friend.photo} style={styles.pinPhoto} />
              ) : (
                <View style={[styles.pinPhoto, styles.pinIcon, { backgroundColor: PLACE_LOOK[place.type].color }]}>
                  <Ionicons name={place.type === "park" ? "leaf" : place.type === "vet" ? "medkit" : "alert"} size={30} color="#FFFFFF" />
                </View>
              )}
              <View style={styles.pinInfo}>
                <Text style={styles.pinTitle}>{friend ? friend.name + " · " + friend.breed : place.name}</Text>
                <Text style={styles.pinText} numberOfLines={3}>
                  {friend ? "Friends since " + friend.friendsSince + " · met " + friend.timesMet + " times · " + friend.ownerName : place.text}
                </Text>
                {place && helping.includes(place.id) ? (
                  <Text style={styles.helping}>✓ You're helping. Biscuit's owner got a notification.</Text>
                ) : (
                  <PressScale
                    scaleTo={0.92}
                    accessibilityLabel={friend ? "Open " + friend.name : place.action}
                    onPress={() => (friend ? navigation.navigate("Friends", { screen: "FriendDetail", params: { id: friend.id } }) : placeAction(place))}
                    style={styles.pinButtonShadow}
                  >
                    <LinearGradient colors={place && place.type === "alert" ? ["#FF6B5E", "#E5263A"] : ["#FFE0B8", "#FFB56B", "#F2893B"]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.pinButton}>
                      <Text style={place && place.type === "alert" ? styles.pinButtonTextLight : styles.pinButtonText}>{friend ? "Open profile" : place.action}</Text>
                    </LinearGradient>
                  </PressScale>
                )}
              </View>
              <PressScale onPress={() => setSelected(null)} accessibilityLabel="Close" scaleTo={0.85}>
                <Ionicons name="close-circle" size={24} color="#C7C7CC" />
              </PressScale>
            </PopIn>
          ) : null}
        </View>

        {/* Quick filters: round buttons, faded when off */}
        <View style={styles.quickRow}>
          {MAP_FILTERS.map((f) => (
            <PressScale key={f.id} onPress={() => toggleFilter(f.id)} scaleTo={0.88} accessibilityLabel={(filters[f.id] ? "Hide " : "Show ") + f.label} style={styles.quick}>
              <LinearGradient
                colors={filters[f.id] ? ["#FFE0B8", "#FFB56B", "#F2893B"] : ["#F2F2F7", "#E5E5EA"]}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
                style={styles.quickCircle}
              >
                <Ionicons name={f.icon} size={24} color={filters[f.id] ? "#3A1F0B" : "#AEAEB2"} />
              </LinearGradient>
              <Text style={filters[f.id] ? styles.quickLabel : styles.quickLabelOff}>{f.label}</Text>
            </PressScale>
          ))}
        </View>

        <View style={styles.row}>
          <Pressable style={live ? styles.chipOn : styles.chip} onPress={() => setLive(!live)}>
            <Text style={live ? styles.chipTextOn : styles.chipText}>{live ? "Pause live" : "Go live"}</Text>
          </Pressable>
          <Pressable style={styles.chip} onPress={() => moveDog(5)}>
            <Text style={styles.chipText}>Next GPS point</Text>
          </Pressable>
          <Pressable style={follow ? styles.chipOn : styles.chip} onPress={() => setFollow(!follow)}>
            <Text style={follow ? styles.chipTextOn : styles.chipText}>Follow</Text>
          </Pressable>
        </View>

      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: theme.background },
  content: { padding: theme.space, paddingTop: 44, gap: 12 },
  header: { flexDirection: "row", alignItems: "center", gap: 10 },
  title: { fontSize: 34, fontWeight: "bold", color: theme.text },
  badgeLive: { fontSize: 12, fontWeight: "bold", color: theme.success, backgroundColor: theme.successBg, paddingHorizontal: 10, paddingVertical: 4, borderRadius: 999 },
  badgeLost: { fontSize: 12, fontWeight: "bold", color: "#FFFFFF", backgroundColor: theme.dangerLight, paddingHorizontal: 10, paddingVertical: 4, borderRadius: 999 },
  sub: { fontSize: 14, color: theme.muted },
  mapBox: { borderRadius: theme.radius, overflow: "hidden", borderWidth: 1, borderColor: theme.line },
  pinCard: {
    position: "absolute",
    left: 10,
    right: 10,
    bottom: 10,
    zIndex: 1000, // above the Leaflet map layers
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 12,
    backgroundColor: "#FFFFFF",
    borderRadius: 20,
    padding: 10,
    shadowColor: "#000000",
    shadowOpacity: 0.25,
    shadowRadius: 16,
    shadowOffset: { width: 0, height: 6 },
  },
  pinPhoto: { width: 76, height: 76, borderRadius: 14 },
  pinIcon: { alignItems: "center", justifyContent: "center" },
  pinInfo: { flex: 1, gap: 4 },
  pinTitle: { fontSize: 16, fontWeight: "bold", color: theme.text },
  pinText: { fontSize: 13, color: theme.muted },
  pinButtonShadow: { alignSelf: "flex-start", borderRadius: 999, marginTop: 2 },
  pinButton: { borderRadius: 999, paddingHorizontal: 14, height: 32, justifyContent: "center" },
  pinButtonText: { fontSize: 13, fontWeight: "bold", color: "#3A1F0B" },
  pinButtonTextLight: { fontSize: 13, fontWeight: "bold", color: "#FFFFFF" },
  helping: { fontSize: 13, fontWeight: "bold", color: theme.success },
  quickRow: { flexDirection: "row", justifyContent: "space-between" },
  quick: { alignItems: "center", gap: 6, width: 76 },
  quickCircle: {
    width: 56,
    height: 56,
    borderRadius: 18,
    alignItems: "center",
    justifyContent: "center",
  },
  quickLabel: { fontSize: 12, fontWeight: "bold", color: "#B4530F" },
  quickLabelOff: { fontSize: 12, fontWeight: "bold", color: "#AEAEB2" },
  row: { flexDirection: "row", gap: 8, flexWrap: "wrap" },
  chip: { backgroundColor: theme.card, borderRadius: 999, paddingHorizontal: 14, height: 40, justifyContent: "center" },
  chipOn: { backgroundColor: "#F2893B", borderRadius: 999, paddingHorizontal: 14, height: 40, justifyContent: "center" },
  chipText: { fontSize: 14, fontWeight: "bold", color: theme.text },
  chipTextOn: { fontSize: 14, fontWeight: "bold", color: "#3A1F0B" },
  note: { fontSize: 13, color: theme.muted },
});
