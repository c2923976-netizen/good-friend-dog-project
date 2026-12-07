// components/pickPhoto.js — choose a photo (phone app): the iPhone / Android photo library (expo-image-picker).
// Returns a Promise with an Image source { uri }, or null when cancelled or when access is refused.
// The web version (components/pickPhoto.web.js) opens the browser's file picker.
import * as ImagePicker from "expo-image-picker";

export default async function pickPhoto() {
  // Ask once for the photo library (the phone shows its own permission box)
  const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
  if (!permission.granted) return null;
  const result = await ImagePicker.launchImageLibraryAsync({
    mediaTypes: ["images"],
    allowsEditing: true, // crop before saving
    quality: 0.8,
  });
  if (result.canceled) return null;
  return { uri: result.assets[0].uri };
}
