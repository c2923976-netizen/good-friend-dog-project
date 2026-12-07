// components/pickPhoto.js — choose a photo (phone app): the iPhone / Android photo library (expo-image-picker).
// Returns a Promise with an Image source { uri }, or null when cancelled or when access is refused.
// The web version (components/pickPhoto.web.js) opens the browser's file picker.
//
// WHY TWO FILES (pickPhoto.js and pickPhoto.web.js)?
// Choosing a photo works completely differently on a phone and in a browser. Other files simply write
//   import pickPhoto from "../components/pickPhoto";
// and Expo picks the right file automatically: on the web it uses pickPhoto.web.js if it exists,
// on iPhone / Android it uses this pickPhoto.js. Both export the same function with the same result,
// so the screens do not need to care which one they got.
//
// WHERE IT IS USED: the camera buttons on the My Dog photo, Edit profile, and the Gallery's Add tile.
//
// KEY IDEAS FOR A BEGINNER
// - A "Promise" is a value that arrives later (here: after the user has picked a photo).
// - `async` marks a function that waits for things; inside it, `await` pauses until a Promise is ready.
//   The caller does: const photo = await pickPhoto();  (or pickPhoto().then(...))
// - The result { uri } can be given straight to <Image source={...} />.
import * as ImagePicker from "expo-image-picker";

export default async function pickPhoto() {
  // Ask once for the photo library (the phone shows its own permission box)
  const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
  // The user said no: give back null (the screen then keeps the old photo).
  if (!permission.granted) return null;
  // Open the phone's photo library and wait until the user picks a photo or cancels.
  // mediaTypes ["images"] = photos only (no videos); quality 0.8 = slightly compressed to save space.
  const result = await ImagePicker.launchImageLibraryAsync({
    mediaTypes: ["images"],
    allowsEditing: true, // crop before saving
    quality: 0.8,
  });
  if (result.canceled) return null;
  // result.assets is a list of the chosen files; we take the first one's address (uri) on the phone.
  return { uri: result.assets[0].uri };
}
