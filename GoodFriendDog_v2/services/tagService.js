// Expo reads the ESP32 address and the demo key from local configuration.
const tagUrl = process.env.EXPO_PUBLIC_TAG_URL;
const tagKey = process.env.EXPO_PUBLIC_TAG_KEY;

export const USE_REAL_TAG = Boolean(tagUrl && tagKey);

export async function sendTagStatus(tagId, status) {
  const response = await fetch(tagUrl.replace(/\/$/, "") + "/tag/" + encodeURIComponent(tagId) + "/status", {
    method: "POST",
    headers: { "Content-Type": "text/plain", "X-Tag-Key": tagKey },
    body: status,
  });
  if (!response.ok || (await response.text()) !== status) {
    throw new Error("Tag did not confirm " + status);
  }
}
