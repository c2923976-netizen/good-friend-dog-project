// components/pickPhoto.web.js — choose a photo (web): the browser's own file picker
// (on a phone's browser it offers the camera and the photo library too).
// Returns a Promise with an Image source { uri } (a JPEG, at most 1200 px), or null when cancelled.
// The phone app uses components/pickPhoto.js instead (Expo picks the file by platform, like LiveMapScreen.web.js).
//
// WHY A ".web.js" FILE? When a screen imports "../components/pickPhoto", Expo looks for pickPhoto.web.js
// first when building the website, and uses pickPhoto.js for the iPhone / Android app. So this file
// may use browser-only things (document, canvas, URL) that do not exist on a phone.
//
// KEY IDEAS FOR A BEGINNER
// - A "Promise" is a value that arrives later. `new Promise((resolve) => { ... })` makes one by hand:
//   we call resolve(answer) when the answer is ready (a photo, or null). The screen waits with `await`.
// - The browser has no "photo picker" function, so we use a trick: make an invisible
//   <input type="file"> (the same thing as an "Upload file" button on a website) and click it in code.
export default function pickPhoto() {
  return new Promise((resolve) => {
    // Build the hidden file input (it is never added to the page, only clicked).
    const input = document.createElement("input");
    input.type = "file";
    // Only allow picture files.
    input.accept = "image/*";
    // The user closed the picker without choosing: answer null.
    input.oncancel = () => resolve(null);
    // The user chose a file:
    input.onchange = () => {
      // The first chosen file (the `&&` guards against there being no file list at all).
      const file = input.files && input.files[0];
      if (!file) return resolve(null);
      // A temporary address for the file, so the browser can load it as a picture.
      const url = URL.createObjectURL(file);
      // window.Image = the browser's own image loader (not React Native's <Image>).
      const img = new window.Image();
      // Runs when the picture has finished loading.
      img.onload = () => {
        // Make big camera photos smaller, so the app stays fast
        // k = shrink factor so the longest side is at most 1200 px (Math.min(1, ...) = never enlarge).
        const k = Math.min(1, 1200 / Math.max(img.width, img.height));
        // Draw the picture onto an off-screen canvas at the smaller size...
        const canvas = document.createElement("canvas");
        canvas.width = Math.round(img.width * k);
        canvas.height = Math.round(img.height * k);
        canvas.getContext("2d").drawImage(img, 0, 0, canvas.width, canvas.height);
        // ...free the temporary address (it is no longer needed)...
        URL.revokeObjectURL(url);
        // ...and save the canvas as a JPEG (85 % quality) in a "data URL": the whole picture as one
        // long text string, which <Image source={{ uri }} /> can show and the app can keep in memory.
        resolve({ uri: canvas.toDataURL("image/jpeg", 0.85) });
      };
      // The file was not a picture the browser could read: answer null.
      img.onerror = () => {
        URL.revokeObjectURL(url);
        resolve(null);
      };
      // Start loading (this triggers onload or onerror above).
      img.src = url;
    };
    // Open the browser's file chooser.
    input.click();
  });
}
