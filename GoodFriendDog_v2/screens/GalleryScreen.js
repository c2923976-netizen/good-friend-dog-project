// screens/GalleryScreen.js — a dog's photos: a grid; tap one to see it big (like it, or remove your own).
//   My dog: the owner adds photos (components/pickPhoto). A friend's dog: browse what its owner shared.
// Gets only the dog's id (W6S1, slide 9) and finds the photos in one data source (dogGallery).
import { useEffect, useState } from "react";
import { Image, ScrollView, StyleSheet, Text, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { theme } from "../theme";
import { FRIENDS } from "../data/mock";
import { getTag, onTagChange, dogGallery, addGalleryPhoto, removeGalleryPhoto, toggleLike } from "../data/tagSimulator";
import BackButton from "../components/BackButton";
import PillButton from "../components/PillButton";
import { PopIn, PressScale } from "../components/Motion";
import pickPhoto from "../components/pickPhoto";

export default function GalleryScreen({ route, navigation }) {
  const [tag, setTag] = useState(getTag());
  useEffect(() => {
    onTagChange(setTag);
  }, []);
  const [openId, setOpenId] = useState(null); // the photo shown big, or null

  const dogId = route.params.id;
  const mine = tag.dogs.find((d) => d.id === dogId); // one of my dogs → I can add and remove photos
  const dog = mine || FRIENDS.find((f) => f.id === dogId);
  const photos = dogGallery(tag, dogId);
  const index = photos.findIndex((p) => p.id === openId);
  const open = index >= 0 ? photos[index] : null;

  async function addPhoto() {
    const photo = await pickPhoto();
    if (photo) addGalleryPhoto(photo, dogId);
  }
  function removeOpen() {
    const after = photos[index + 1] || photos[index - 1];
    removeGalleryPhoto(open.id, dogId);
    setOpenId(after ? after.id : null);
  }

  return (
    <View style={styles.screen}>
      <ScrollView contentContainerStyle={styles.content}>
        <BackButton label={route.params.back || "Back"} onPress={() => navigation.goBack()} />
        <PopIn>
          <Text style={styles.title}>{dog.name}'s photos</Text>
          <Text style={styles.sub}>
            {photos.length} {photos.length === 1 ? "photo" : "photos"}
            {mine ? "" : " · shared by " + dog.ownerName}
          </Text>
        </PopIn>

        {/* Empty state (W6S1, slide 27) */}
        {photos.length === 0 && !mine ? <Text style={styles.empty}>No photos yet</Text> : null}

        {/* The grid: 3 photos a row (flexWrap); my dog starts with an "Add" tile */}
        <View style={styles.grid}>
          {mine ? (
            <PressScale outerStyle={styles.cell} onPress={addPhoto} accessibilityLabel="Add a photo" scaleTo={0.94} style={styles.addTile}>
              <Ionicons name="camera" size={28} color="#E8782F" />
              <Text style={styles.addText}>Add</Text>
            </PressScale>
          ) : null}
          {photos.map((p) => (
            <PressScale key={p.id} outerStyle={styles.cell} onPress={() => setOpenId(p.id)} accessibilityLabel={"Open photo from " + p.date} scaleTo={0.96} style={styles.tile}>
              <Image source={p.photo} style={styles.photo} />
              {tag.likes[p.id] ? <Ionicons name="heart" size={18} color="#FFFFFF" style={styles.tileHeart} /> : null}
            </PressScale>
          ))}
        </View>
        {mine && photos.length === 0 ? <PillButton title="Add a photo" onPress={addPhoto} /> : null}
      </ScrollView>

      {/* One photo, big, on black: close · date · like · remove (mine) · previous / next */}
      {open ? (
        <View style={styles.viewer}>
          <View style={styles.viewerBar}>
            <PressScale onPress={() => setOpenId(null)} accessibilityLabel="Close photo" scaleTo={0.85} style={styles.viewerButton}>
              <Ionicons name="close" size={26} color="#FFFFFF" />
            </PressScale>
            <Text style={styles.viewerDate}>{open.date}</Text>
            <View style={styles.viewerButton} />
          </View>
          <Image source={open.photo} style={styles.viewerPhoto} resizeMode="contain" />
          <View style={styles.viewerBar}>
            {index > 0 ? (
              <PressScale onPress={() => setOpenId(photos[index - 1].id)} accessibilityLabel="Previous photo" scaleTo={0.85} style={styles.viewerButton}>
                <Ionicons name="chevron-back" size={26} color="#FFFFFF" />
              </PressScale>
            ) : (
              <View style={styles.viewerButton} />
            )}
            <View style={styles.viewerMiddle}>
              <PressScale onPress={() => toggleLike(open.id)} accessibilityLabel={tag.likes[open.id] ? "Unlike" : "Like"} scaleTo={0.8} style={styles.viewerButton}>
                <Ionicons name={tag.likes[open.id] ? "heart" : "heart-outline"} size={28} color={tag.likes[open.id] ? "#FF375F" : "#FFFFFF"} />
              </PressScale>
              {mine ? (
                <PressScale onPress={removeOpen} accessibilityLabel="Remove this photo" scaleTo={0.85} style={styles.viewerButton}>
                  <Ionicons name="trash-outline" size={25} color="#FFFFFF" />
                </PressScale>
              ) : null}
            </View>
            {index < photos.length - 1 ? (
              <PressScale onPress={() => setOpenId(photos[index + 1].id)} accessibilityLabel="Next photo" scaleTo={0.85} style={styles.viewerButton}>
                <Ionicons name="chevron-forward" size={26} color="#FFFFFF" />
              </PressScale>
            ) : (
              <View style={styles.viewerButton} />
            )}
          </View>
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: theme.background },
  content: { padding: theme.space, paddingTop: 44, gap: 12, paddingBottom: 30 },
  title: { fontSize: 34, fontWeight: "bold", color: theme.text },
  sub: { fontSize: 15, color: theme.muted, marginTop: 4 },
  empty: { color: theme.muted, fontSize: 16, textAlign: "center", marginTop: 30 },
  // 3 a row: each cell is a third of the width, with a small gap made by padding
  grid: { flexDirection: "row", flexWrap: "wrap", marginHorizontal: -3 },
  cell: { width: "33.333%", aspectRatio: 1, padding: 3 },
  tile: { flex: 1, borderRadius: 12, overflow: "hidden", backgroundColor: theme.line },
  photo: { width: "100%", height: "100%" },
  tileHeart: { position: "absolute", right: 6, bottom: 6 },
  addTile: { flex: 1, borderRadius: 12, borderWidth: 2, borderStyle: "dashed", borderColor: "#FFC48A", backgroundColor: "#FFF4E6", alignItems: "center", justifyContent: "center", gap: 2 },
  addText: { fontSize: 14, fontWeight: "bold", color: "#B4530F" },
  viewer: { position: "absolute", left: 0, right: 0, top: 0, bottom: 0, backgroundColor: "#000000", paddingTop: 50, paddingBottom: 24 },
  viewerBar: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingHorizontal: 12 },
  viewerMiddle: { flexDirection: "row", gap: 18 },
  viewerButton: { width: 48, height: 48, alignItems: "center", justifyContent: "center" },
  viewerDate: { fontSize: 15, fontWeight: "600", color: "#F5F5F7" },
  viewerPhoto: { flex: 1, width: "100%", marginVertical: 10 },
});
