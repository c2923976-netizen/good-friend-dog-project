// components/pickPhoto.web.js — choose a photo (web): the browser's own file picker
// (on a phone's browser it offers the camera and the photo library too).
// Returns a Promise with an Image source { uri } (a JPEG, at most 1200 px), or null when cancelled.
// The phone app uses components/pickPhoto.js instead (Expo picks the file by platform, like LiveMapScreen.web.js).
export default function pickPhoto() {
  return new Promise((resolve) => {
    const input = document.createElement("input");
    input.type = "file";
    input.accept = "image/*";
    input.oncancel = () => resolve(null);
    input.onchange = () => {
      const file = input.files && input.files[0];
      if (!file) return resolve(null);
      const url = URL.createObjectURL(file);
      const img = new window.Image();
      img.onload = () => {
        // Make big camera photos smaller, so the app stays fast
        const k = Math.min(1, 1200 / Math.max(img.width, img.height));
        const canvas = document.createElement("canvas");
        canvas.width = Math.round(img.width * k);
        canvas.height = Math.round(img.height * k);
        canvas.getContext("2d").drawImage(img, 0, 0, canvas.width, canvas.height);
        URL.revokeObjectURL(url);
        resolve({ uri: canvas.toDataURL("image/jpeg", 0.85) });
      };
      img.onerror = () => {
        URL.revokeObjectURL(url);
        resolve(null);
      };
      img.src = url;
    };
    input.click();
  });
}
