// services/server.js — talking to the Good Friend Dog server (Node-RED, in the "server" folder)
//
// WHAT THIS FILE IS: the only place in the app that knows the server's addresses. It sends and fetches
// data with fetch() (the standard way to call a web address from JavaScript; course W7: Node-RED).
// data/tagSimulator.js calls these functions, so the screens do not change at all.
//
// THE SERVER'S ADDRESSES (see server/flows.json):
//   GET  /gfd/ping                         → { ok: true }                 (is the server there?)
//   POST /gfd/messages   { id, from, to, text }                           (send a chat message)
//   GET  /gfd/messages?me=1&since=<time>   → { messages, online, time }   (new messages for me)
//   POST /gfd/tag/<tagId>/mode   { mode }                                  (the tag's light, for the board)
//
// People are named by their DOG's id: 1 Lucky (Huanxu An), 2 Mochi, 3 Bobo, 4 Coco (data/mock.js).
//
// KEY IDEAS:
// - async / await: fetch takes time (the network). "await" waits for the answer without freezing the app.
// - A request that never answers would wait forever, so every call gives up after a few seconds (timeout).
// - try / catch is done by the caller: if the Wi-Fi is down, the app shows "Offline" instead of crashing.

// Optional start-up settings, read from GoodFriendDog_v2/.env (a file you make yourself, never uploaded):
//   EXPO_PUBLIC_SERVER_URL=http://192.168.1.20:1880   → the app connects by itself when it opens
//   EXPO_PUBLIC_ME=2                                  → this phone is Ma Wenjun (Mochi) instead of Lucky's owner
// Without the file the server is off (demo chats) until you connect in Settings › Server.
const publicWebServer = process.env.EXPO_PUBLIC_GFD_PUBLIC_WEB === "1" &&
  typeof window !== "undefined" ? window.location.origin : "";
export const DEFAULT_SERVER = process.env.EXPO_PUBLIC_SERVER_URL || publicWebServer;
export const DEFAULT_ME = Number(process.env.EXPO_PUBLIC_ME || 1);

// Clean up an address typed by the user: no spaces, no "/" at the end, and "http://" if it was left out.
// e.g. " 192.168.1.20:1880/ " → "http://192.168.1.20:1880"
export function cleanUrl(url) {
  let u = String(url || "").trim().replace(/\/+$/, "");
  if (u !== "" && !/^https?:\/\//.test(u)) u = "http://" + u;
  return u;
}

// fetch with a time limit. AbortController can cancel a fetch; setTimeout cancels it after `ms` milliseconds.
// In: the full address, fetch options, the time limit. Out: the answer as an object (JSON), or an error.
async function call(url, options, ms) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), ms || 4000);
  try {
    const response = await fetch(url, { ...options, signal: controller.signal });
    // ok = status 200–299. Anything else (e.g. 400 "bad request", 404 "not found") counts as a failure.
    if (!response.ok) throw new Error("Server answered " + response.status);
    return await response.json();
  } finally {
    // finally runs in every case (success or error): stop the timer so it does not fire later
    clearTimeout(timer);
  }
}

// Send an object as JSON with POST. JSON.stringify turns the object into text for the network.
function post(url, body) {
  return call(url, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
}

// Is the server there? Out: true, or an error (the caller shows "Offline").
export async function ping(base) {
  const answer = await call(base + "/gfd/ping", { method: "GET" }, 4000);
  return answer.ok === true;
}

// Send one chat message. id = made by the phone, so it can recognise its own message when it comes back.
export function postMessage(base, message) {
  return post(base + "/gfd/messages", message);
}

// Ask for the messages to or from `me` that are newer than `since` (a time in milliseconds; 0 = all).
// Out: { messages: [...], online: [ids of owners whose app is open], time }
export function fetchInbox(base, me, since) {
  return call(base + "/gfd/messages?me=" + encodeURIComponent(me) + "&since=" + encodeURIComponent(since), { method: "GET" }, 5000);
}

// Tell the server which mode a tag should show (the ESP32C3 board reads it from the server).
// encodeURIComponent makes the tag ID safe inside an address.
export function postTagMode(base, tagId, mode) {
  return post(base + "/gfd/tag/" + encodeURIComponent(tagId) + "/mode", { mode: mode });
}
