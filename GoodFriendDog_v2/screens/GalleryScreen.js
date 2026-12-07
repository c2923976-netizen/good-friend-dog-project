// screens/GalleryScreen.js — a dog's photos: a grid; tap one to see it big (like it, or remove your own).
//   My dog: the owner adds photos (components/pickPhoto). A friend's dog: browse what its owner shared.
// Gets only the dog's id (W6S1, slide 9) and finds the photos in one data source (dogGallery).
//
// HOW YOU GET HERE: My Dog › the photo strip ("Photos"), or a friend's page › Photos. Both call
// navigation.navigate("Gallery", { id, back }). The screen exists in the My Dog stack AND the Friends stack.
// Params: id = which dog; back = the word on the back button ("My Dog" or the friend's name).
// DATA: reads the photos with dogGallery(tag, id) and the likes in tag.likes. Changes them with
// addGalleryPhoto, removeGalleryPhoto and toggleLike (all in data/tagSimulator.js).
// KEY IDEAS:
// - Route params + find: decide whose dog this is (one of mine, or a friend's).
// - State: `tag` (live copy of the virtual tag) and `openId` (which photo is open big, or null).
// - map over the photos array to draw the grid; ternaries and && to show/hide parts.
// - The big viewer is drawn ON TOP of the grid (position "absolute"), not as a new screen.
// - StyleSheet: looks at the bottom; the grid uses flexWrap to make rows of 3.
import { useEffect, useState } from "react";
import { Image, ScrollView, StyleSheet, Text, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { theme } from "../theme";
import { FRIENDS } from "../data/mock";
import { getTag, onTagChange, dogGallery, addGalleryPhoto, removeGalleryPhoto, toggleLike } from "../data/tagSimulator";
import BackButton from "../components/BackButton";
import PillButton from "../components/PillButton";
import { PopIn, PressScale } from "../components/Motion";
// pickPhoto opens the photo picker (browser file picker on the web, photo library on the phone).
import pickPhoto from "../components/pickPhoto";

export default function GalleryScreen({ route, navigation }) {
  // Live copy of the virtual tag: a new photo or like redraws the screen.
  const [tag, setTag] = useState(getTag());
  useEffect(() => {
    onTagChange(setTag);
  }, []);
  const [openId, setOpenId] = useState(null); // the photo shown big, or null

  // Values worked out from the params and the tag every time the screen draws:
  const dogId = route.params.id;
  const mine = tag.dogs.find((d) => d.id === dogId); // one of my dogs → I can add and remove photos
  // `mine || ...`: use my dog if found, otherwise look in the friends list.
  const dog = mine || FRIENDS.find((f) => f.id === dogId);
  const photos = dogGallery(tag, dogId);
  // Position of the open photo in the list (-1 if no photo is open). Needed for previous / next.
  const index = photos.findIndex((p) => p.id === openId);
  // The open photo object, or null when the viewer is closed.
  const open = index >= 0 ? photos[index] : null;

  // "Add" tile: wait for the user to pick a photo, then add it to this dog's gallery.
  async function addPhoto() {
    const photo = await pickPhoto();
    if (photo) addGalleryPhoto(photo, dogId);
  }
  // Trash button in the viewer: remove the open photo, then show the next one
  // (or the previous one if it was the last). If none are left, close the viewer (null).
  function removeOpen() {
    const after = photos[index + 1] || photos[index - 1];
    removeGalleryPhoto(open.id, dogId);
    setOpenId(after ? after.id : null);
  }

  // LAYOUT:
  // A. The page (scrollable): back button, "<Dog>'s photos" + count, empty message, the grid of
  //    photos (my dog: an "Add" tile first), and an "Add a photo" button when my gallery is empty.
  // B. The viewer, only while a photo is open: a black layer over everything with
  //    close · date at the top, the big photo, and previous · like · remove · next at the bottom.
  return (
    <View style={styles.screen}>
      <ScrollView contentContainerStyle={styles.content}>
        {/* `route.params.back || "Back"`: use the given word, or "Back" if none was passed */}
        <BackButton label={route.params.back || "Back"} onPress={() => navigation.goBack()} />
        {/* Title and "n photos" (+ "shared by <owner>" for a friend's dog) */}
        <PopIn>
          <Text style={styles.title}>{dog.name}'s photos</Text>
          <Text style={styles.sub}>
            {photos.length} {photos.length === 1 ? "photo" : "photos"}
            {mine ? "" : " · shared by " + dog.ownerName}
          </Text>
        </PopIn>

        {/* Empty state (W6S1, slide 27) */}
        {/* Only for a friend's dog (for my dog the Add tile and button are shown instead) */}
        {photos.length === 0 && !mine ? <Text style={styles.empty}>No photos yet</Text> : null}

        {/* The grid: 3 photos a row (flexWrap); my dog starts with an "Add" tile */}
        <View style={styles.grid}>
          {mine ? (
            <PressScale outerStyle={styles.cell} onPress={addPhoto} accessibilityLabel="Add a photo" scaleTo={0.94} style={styles.addTile}>
              <Ionicons name="camera" size={28} color="#E8782F" />
              <Text style={styles.addText}>Add</Text>
            </PressScale>
          ) : null}
          {/* One tile per photo (p). Tapping it stores its id in openId, which opens the viewer.
              A small white heart shows on photos I have liked. */}
          {photos.map((p) => (
            <PressScale key={p.id} outerStyle={styles.cell} onPress={() => setOpenId(p.id)} accessibilityLabel={"Open photo from " + p.date} scaleTo={0.96} style={styles.tile}>
              <Image source={p.photo} style={styles.photo} />
              {tag.likes[p.id] ? <Ionicons name="heart" size={18} color="#FFFFFF" style={styles.tileHeart} /> : null}
            </PressScale>
          ))}
        </View>
        {/* My dog with no photos yet: a big "Add a photo" button too */}
        {mine && photos.length === 0 ? <PillButton title="Add a photo" onPress={addPhoto} /> : null}
      </ScrollView>

      {/* One photo, big, on black: close · date · like · remove (mine) · previous / next */}
      {/* Drawn only when a photo is open. It comes after the ScrollView, so it sits on top. */}
      {open ? (
        <View style={styles.viewer}>
          {/* Top bar: close (sets openId back to null), the date, and an empty box of the same
              size on the right so the date stays exactly in the middle */}
          <View style={styles.viewerBar}>
            <PressScale onPress={() => setOpenId(null)} accessibilityLabel="Close photo" scaleTo={0.85} style={styles.viewerButton}>
              <Ionicons name="close" size={26} color="#FFFFFF" />
            </PressScale>
            <Text style={styles.viewerDate}>{open.date}</Text>
            <View style={styles.viewerButton} />
          </View>
          {/* resizeMode "contain" = show the whole photo without cropping */}
          <Image source={open.photo} style={styles.viewerPhoto} resizeMode="contain" />
          {/* Bottom bar. Previous only if this is not the first photo; next only if not the last.
              When a button is missing, an empty box keeps the layout from jumping.
              Heart: filled pink when liked, outline when not; toggleLike switches it.
              Trash: only on my own dog's photos. */}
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

// STYLES.
const styles = StyleSheet.create({
  // Page, title and empty message.
  screen: { flex: 1, backgroundColor: theme.background },
  content: { padding: theme.space, paddingTop: 44, gap: 12, paddingBottom: 30 },
  title: { fontSize: 34, fontWeight: "bold", color: theme.text },
  sub: { fontSize: 15, color: theme.muted, marginTop: 4 },
  empty: { color: theme.muted, fontSize: 16, textAlign: "center", marginTop: 30 },
  // 3 a row: each cell is a third of the width, with a small gap made by padding
  // flexWrap "wrap" moves the 4th tile to a new line; aspectRatio 1 makes each cell square.
  // The negative margin cancels the outer padding of the edge cells so the grid lines up with the title.
  grid: { flexDirection: "row", flexWrap: "wrap", marginHorizontal: -3 },
  cell: { width: "33.333%", aspectRatio: 1, padding: 3 },
  tile: { flex: 1, borderRadius: 12, overflow: "hidden", backgroundColor: theme.line },
  photo: { width: "100%", height: "100%" },
  // The little heart is pinned to the tile's bottom-right corner.
  tileHeart: { position: "absolute", right: 6, bottom: 6 },
  // "Add" tile: dashed orange border on peach.
  addTile: { flex: 1, borderRadius: 12, borderWidth: 2, borderStyle: "dashed", borderColor: "#FFC48A", backgroundColor: "#FFF4E6", alignItems: "center", justifyContent: "center", gap: 2 },
  addText: { fontSize: 14, fontWeight: "bold", color: "#B4530F" },
  // The viewer: "absolute" with left/right/top/bottom 0 = cover the whole screen in black.
  // viewerPhoto has flex: 1 so the photo takes all the height between the two bars.
  viewer: { position: "absolute", left: 0, right: 0, top: 0, bottom: 0, backgroundColor: "#000000", paddingTop: 50, paddingBottom: 24 },
  viewerBar: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingHorizontal: 12 },
  viewerMiddle: { flexDirection: "row", gap: 18 },
  viewerButton: { width: 48, height: 48, alignItems: "center", justifyContent: "center" },
  viewerDate: { fontSize: 15, fontWeight: "600", color: "#F5F5F7" },
  viewerPhoto: { flex: 1, width: "100%", marginVertical: 10 },
});
