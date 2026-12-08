// data/tagSimulator.js — a pretend dog tag, until the real hardware arrives
//
// The app talks to these functions exactly as it will later talk to Node-RED (W7):
//   syncProfile → POST the profile, the tag changes text / light / sound
//   scanNearbyTag → the phone reads a tag, the server records the interaction
//   checkIn, someoneTapsLostTag, setBattery → events the real tag will send
//
// Plain JavaScript (Weeks 1–3): an object, arrays, spread, map/filter, callbacks.
// Screens keep a copy in useState and get a call when the tag changes (W5S1, W5S2).
//
// What this file is for, in plain words:
//   The real smart tag and the server (Node-RED) are not ready yet. This file pretends to be
//   both. It keeps ONE object called `tag` with everything the app knows (my dogs, friends met,
//   chats, check-ins, battery, GPS position...) and offers functions that change it
//   ("send a mode to the tag", "scan a friend's tag", "send a message"...).
//   Almost every screen imports something from here. Later (Week 7) the insides of these
//   functions will talk to Node-RED instead, but their names stay the same, so the screens
//   will not need to change.
//
// Key ideas for beginners:
// - "Never change state in place": we never edit the old `tag` object. Each change builds a
//   NEW object (with the spread `...`) and replaces the old one. React only notices a change
//   when it gets a new object, so this is how the screens know they must redraw.
// - Spread `...`: `{ ...a, x: 1 }` means "a copy of object a, but with x set to 1".
//   `[item, ...list]` means "a new array: item first, then everything in list".
// - map / filter / find (on arrays):
//     map    → a new array with every item changed by a function
//     filter → a new array with only the items that pass a test
//     find   → the first item that passes a test (or undefined if none)
// - "Listener" / "subscribe": a screen gives us a function (a "callback"); we keep it in a
//   list and call it every time the tag changes. That is how a screen "subscribes" to the tag.
// - "export" in front of a function lets screens import and use it. Functions WITHOUT export
//   are private helpers, used only inside this file.

// Seed (starting) data from mock.js: the first dog, the friends, the check-ins, the tag modes...
import { myDog, FRIENDS, CHECKINS, TAG_MODES, STAND_IN_PHOTOS, VET_URL, CHAT_PEOPLE, chatPerson } from "./mock";
import { USE_REAL_TAG, sendTagStatus } from "../services/tagService";
// The Node-RED server (folder "server"): real chats between phones + the tag's mode (services/server.js)
import { DEFAULT_SERVER, DEFAULT_ME, cleanUrl, ping, postMessage, fetchInbox, postTagMode } from "../services/server";

// What the tag shows for each mode: text, LED colour, how the LED blinks, sound
// An object: mode id → its look. MODE_LOOK.lost.led gives the red colour code.
const MODE_LOOK = {
  // colours: the team's TAG design (sage green, lavender blue, coral red, apricot)
  friend: { led: "#5E9450", ledText: "Solid green 3 s", sound: "Happy chirp" },
  identity: { led: "#6672C0", ledText: "Slow blue pulse", sound: "Off" },
  lost: { led: "#D2604F", ledText: "Red flash 2 Hz", sound: "Alarm chirp" },
  checkin: { led: "#E0812F", ledText: "Double orange blink", sound: "Short beep" },
};

// Where the walk starts: Parco Sempione, Milan (near the Castello side)
// [latitude, longitude]: north–south position, then east–west position (GPS numbers)
export const WALK_START = [45.4708, 9.1785];

// The park's edges: Lucky wanders inside this box and turns back at the edge
const PARK = { south: 45.4700, north: 45.4760, west: 9.1705, east: 9.1790 };
// The middle of the park = the average of the edges. Lucky heads here when he hits an edge.
const PARK_CENTRE = [(PARK.south + PARK.north) / 2, (PARK.west + PARK.east) / 2];

// A real dog walk: about 1.2–1.8 metres per second, small turns, stops to sniff
// `let` (not const) because these values change during the walk.
// They live outside `tag` because no screen needs to see them.
const METRES_PER_DEGREE = 111320; // one degree of latitude ≈ 111 km
let heading = Math.PI * 1.25; // direction in radians (0 = north), starts towards the north-west
let sniffing = 0; // seconds left standing still to sniff

// Where the friends are right now (for the map)
export const FRIEND_SPOTS = [
  { id: 2, lat: 45.4733, lng: 9.1749 },
  { id: 3, lat: 45.4745, lng: 9.176 },
  { id: 4, lat: 45.4718, lng: 9.173 },
];

// ---------- One owner, several dogs: what belongs to EACH dog ----------
// Every dog has its own tag (light, battery...), its own check-ins and vet visit, its own walk on the map and
// its own friends (the dogs IT has met, = `meets`). The owner's things (profile, chats, likes, settings) are shared.
// How it works: the fields below always describe the dog on show, right at the top of `tag`, so every screen
// keeps reading tag.checkins, tag.battery... as before. When the owner switches dog, switchDog() packs these
// fields into the old dog (dog.state) and unpacks the new dog's saved fields to the top: every screen refreshes.
const PER_DOG = ["tagId", "mode", "screen", "led", "ledText", "sound", "battery", "lostTaps", "checkins", "nextVet", "meets", "location", "trail", "walkedMetres"];

// A copy of just the per-dog fields of a tag object (to store them in a dog when we switch away from it).
// In: a tag object. Out: a small object with only the PER_DOG fields.
function packDogState(t) {
  const state = {};
  PER_DOG.forEach((key) => {
    state[key] = t[key];
  });
  return state;
}

// The starting state for a dog that has none saved yet (a newly added dog): its own tag in Identity mode
// (or Lost if it is lost), a full battery, no check-ins, no vet visit, no friends yet, at the park entrance.
// In: the dog. Out: an object with all the PER_DOG fields.
function freshDogState(dog) {
  const look = dog.status === "lost" ? MODE_LOOK.lost : MODE_LOOK.identity;
  return {
    tagId: dog.tagId,
    mode: dog.status === "lost" ? "lost" : "identity",
    screen: dog.status === "lost" ? "I AM LOST, PLEASE TAKE ME HOME" : "",
    led: look.led,
    ledText: look.ledText,
    sound: look.sound,
    battery: 100,
    lostTaps: [],
    checkins: [],
    nextVet: { date: "", time: "" },
    meets: {},
    location: { lat: WALK_START[0], lng: WALK_START[1] },
    trail: [WALK_START],
    walkedMetres: 0,
  };
}

// The state of the pretend tag
// The single source of truth: everything the app shows comes from this object.
// It is `let` because update() replaces it with a new object on every change.
let tag = {
  location: { lat: WALK_START[0], lng: WALK_START[1] }, // last GPS position
  trail: [WALK_START], // the last GPS points (not drawn on the map)
  walkedMetres: 0, // distance walked today (Lucky's Day uses it)
  tagId: myDog.tagId,
  // Settings › My dogs: the owner can have several dogs; the app shows the chosen one (activeDogId)
  // A list with one dog to start: a copy of myDog (spread) plus a `vaccine` field
  // walkHistory: true = the walk calendar shows the demo history (only the first dog has one)
  dogs: [{ ...myDog, vaccine: myDog.vaccineValidUntil, walkHistory: true }],
  activeDogId: myDog.id,
  // The owner's facts, edited right on My Dog (team review); the vaccine lives on each dog
  // ownerPhoto: the owner's own picture (Settings › account); null = show the initials instead
  profile: { ownerName: myDog.ownerName, ownerPhone: myDog.ownerPhone, ownerEmail: myDog.ownerEmail, ownerPhoto: null },
  mode: "identity",
  screen: "", // words on the tag: only in Lost mode
  led: MODE_LOOK.identity.led,
  ledText: MODE_LOOK.identity.ledText,
  sound: MODE_LOOK.identity.sound,
  battery: 82, // the level the tag last reported (Settings, read only)
  likes: {}, // photos I liked in the galleries: { photoId: true }
  lostTaps: [], // people who tapped Lucky's tag while lost
  lostFriend: null, // id of a friend's dog that is lost right now (alert + red card on its page)
  meets: { 2: 3, 3: 2, 4: 1 }, // meetings per friend id = pieces of the Friendship Puzzle (a dog's friends = the ids here)
  lastMet: { 2: "today 09:41", 3: "15 Nov", 4: "2 Nov" }, // when each friend was last met (History)
  recent: [2, 3, 4], // friend ids, most recently met first (History order)
  justMet: null, // the dog met in the last tap (marked "NEW" in History)
  barks: [], // barks sent to friends' tags
  checkins: CHECKINS, // the check-in log, newest first
  nextVet: { date: "Tue 12 Jan", time: "15:00" }, // next vet visit (editable on Check-ins)
  notify: { meet: true, lost: true }, // Settings: which notifications the owner gets
  // notifications that slide down at the top of the screen (components/AlertBanner.js), newest first
  alerts: [],
  // Messages tab: one chat per dog met (friend id → messages, oldest first).
  // from: "me" | "them" | "event" (a meeting, shown in the middle of the chat)
  chats: {
    2: [
      { id: 21, from: "event", text: "🐾 Lucky met Mochi", time: "07:52" },
      { id: 22, from: "me", text: "👋 Hi!", time: "07:55" },
      { id: 23, from: "them", text: "😄 Hi from us too!", time: "07:56" },
    ],
    3: [
      { id: 31, from: "event", text: "🐾 Lucky met Bobo", time: "15 Nov" },
      { id: 32, from: "them", text: "Walk at Parco Sempione tonight? 🐩", time: "08:15" },
    ],
    4: [{ id: 41, from: "event", text: "🐾 Lucky met Coco", time: "2 Nov" }],
  },
  unread: { 3: 1 }, // unread messages per friend id (the Messages tab badge)
  // The Node-RED server (Settings › Server). url = its address, e.g. "http://192.168.1.20:1880".
  // me = who this phone is (a dog id: 1 = Lucky's owner). status: "off" (demo chats, nobody real) |
  // "connecting" | "online" (real chats) | "offline" (server not reachable right now).
  // online = the ids of the other owners whose app is open right now.
  server: { url: DEFAULT_SERVER, me: DEFAULT_ME, status: "off", online: [] },
  log: [{ id: 1, time: "09:00", text: "Tag connected (simulated)" }],
};

// Functions to call when the tag changes (callbacks, W3S2)
// Each screen that subscribes adds one function to this list.
const listeners = [];

// Read the tag as it is right now. Screens use it for their first useState value.
// In: nothing. Out: the current tag object.
export function getTag() {
  return tag;
}

// Subscribe: "please call this function every time the tag changes".
// In: a function (usually a screen's setTag). Out: nothing.
// Typical use in a screen:  useEffect(() => { onTagChange(setTag); }, []);
// Note: there is no "unsubscribe" here, so listeners are never removed. That is fine for a
// demo, but it means a screen that closes stays in the list.
export function onTagChange(callback) {
  listeners.push(callback);
}

// Time now as "HH:MM"
// padStart(2, "0") adds a 0 in front of one-digit numbers: 9 → "09"
function now() {
  const d = new Date();
  const h = String(d.getHours()).padStart(2, "0");
  const m = String(d.getMinutes()).padStart(2, "0");
  return h + ":" + m;
}

// Make a NEW tag object (never change state in place, W5S1) and tell every screen
// The heart of this file: every other function ends up calling update().
// In:  changes — an object with only the fields that change, e.g. { battery: 5 }
//      logText — optional text for the event log (shown in the Tag demo)
// Out: nothing, but afterwards `tag` is a new object and every listener has been called.
function update(changes, logText) {
  // No log text (for example a GPS point): change the tag without a log line
  // Otherwise: a new log line goes first (spread the old lines after it), and slice(0, 8)
  // keeps only the 8 newest lines. Date.now() + Math.random() makes a unique id.
  const log = logText ? [{ id: Date.now() + Math.random(), time: now(), text: logText }, ...tag.log].slice(0, 8) : tag.log;
  // New object: all old fields, then the changed fields on top (later ones win), then the log
  tag = { ...tag, ...changes, log: log };
  // Tell every subscribed screen: each one gets the new tag (and React redraws it)
  listeners.forEach((callback) => callback(tag));
}

// The tag sends a new GPS point after `seconds` of walking (the map moves Lucky's marker).
// Not a fixed loop: Lucky wanders at a real walking pace, turns a little each time,
// sometimes stops to sniff, and turns back towards the middle when he reaches the park's edge.
// In: seconds since the last call (the web map calls it about once a second). Out: nothing.
export function moveDog(seconds) {
  // `||` gives a default: if no seconds were passed, use 2
  const s = seconds || 2;
  // Still sniffing: count the time down and do not move
  if (sniffing > 0) {
    sniffing = Math.max(0, sniffing - s); // standing still, nose down
    return;
  }
  // Math.random() is a random number from 0 to 1, so this is about a 6% chance per second
  if (Math.random() < 0.06 * s) {
    sniffing = 3 + Math.floor(Math.random() * 5); // stop to sniff for 3–7 seconds
    return;
  }
  heading += (Math.random() - 0.5) * 0.7; // a small turn left or right
  const speed = 1.2 + Math.random() * 0.6; // metres per second
  const metres = speed * s;
  const lat = tag.location.lat;
  // Turn metres into GPS degrees: cos(heading) is the north part of the step, sin(heading) the
  // east part. East–west degrees get smaller away from the equator, hence the extra cos(latitude).
  let nextLat = lat + (metres * Math.cos(heading)) / METRES_PER_DEGREE;
  let nextLng = tag.location.lng + (metres * Math.sin(heading)) / (METRES_PER_DEGREE * Math.cos((lat * Math.PI) / 180));
  // At the edge of the park: turn towards the centre instead
  if (nextLat < PARK.south || nextLat > PARK.north || nextLng < PARK.west || nextLng > PARK.east) {
    // Math.atan2 gives the direction (angle) from Lucky to the park centre
    heading = Math.atan2(PARK_CENTRE[1] - tag.location.lng, PARK_CENTRE[0] - lat);
    return;
  }
  const point = [nextLat, nextLng];
  // No log text here: a GPS point every second would fill the log
  update({
    location: { lat: nextLat, lng: nextLng },
    trail: [...tag.trail, point].slice(-25), // keep the last 25 points
    walkedMetres: tag.walkedMetres + metres,
  });
}

// Send a mode to the tag: its light (and the words in Lost) change on the real tag
// In: a mode id ("friend" | "identity" | "lost" | "checkin"). Out: nothing.
// Private helper (no export): it does not check the Lost rules; setMode / setStatus do that.
function applyMode(modeId) {
  // find the mode's label and words in TAG_MODES (mock.js), and its light in MODE_LOOK
  const mode = TAG_MODES.find((m) => m.id === modeId);
  const look = MODE_LOOK[modeId];
  update(
    { mode: modeId, screen: mode.screen, led: look.led, ledText: look.ledText, sound: look.sound },
    "Tag → " + mode.label + " mode"
  );
  // Server on: also tell the server, so the real tag (ESP32C3) can read its new mode from there.
  // tag.tagId = the tag of the dog on show (each dog has its own tag). .catch = if it fails, just log it.
  if (tag.server.status === "online") {
    const tagId = tag.tagId;
    postTagMode(tag.server.url, tagId, modeId).catch(() => update({}, "Server did not get the mode for " + tagId));
  }
}

// Put the tag in one of the four modes (My Dog › Tag, Tag demo, a meeting, a check-in).
// Lost belongs to the dog's status (setStatus), and a lost dog's tag keeps flashing red until it is found.
// In: a mode id. Out: nothing.
export function setMode(modeId) {
  // Asking for Lost → go through setStatus, which also marks the dog as lost
  if (modeId === "lost") return setStatus("lost");
  // A lost dog's tag must stay red: ignore any other mode (`return` stops the function here)
  if (activeDog().status === "lost") return;
  applyMode(modeId);
}

// The dog's status, switched on My Dog: "lost" → the tag flashes red with "I AM LOST" and friends are alerted;
// "normal" → found: back to the everyday blue light, the strangers' taps are cleared.
// In: "lost" or "normal". Out: nothing.
export function setStatus(status) {
  // Send Lost or Found to the current dog's tag when the real-tag demo is enabled.
  if (USE_REAL_TAG) {
    const tagId = tag.tagId;
    sendTagStatus(tagId, status).catch(() => {
      update({}, "Could not reach tag " + tagId + " for " + status);
    });
  }
  const dog = activeDog();
  // map → a NEW list of dogs: the chosen dog gets a copy with the new status, the others stay as they are
  const dogs = tag.dogs.map((d) => (d.id === tag.activeDogId ? { ...d, status: status } : d));
  // Lost: save the dogs. Found: save the dogs AND empty the list of strangers' taps.
  // The log text is "Lucky reported lost" or "Lucky is home".
  update(status === "lost" ? { dogs: dogs } : { dogs: dogs, lostTaps: [] }, dog.name + (status === "lost" ? " reported lost" : " is home"));
  applyMode(status === "lost" ? "lost" : "identity");
}

// Save & Sync: the app sends the profile, the tag shows the right mode.
// The battery decides the answer: under 10% the tag does not respond.
// In:  profile — the edited fields, e.g. { name, breed, age, tagId, status }
// Out: the text "synced" or "failed", so the screen can show the right message.
export function syncProfile(profile) {
  // Low battery: write the failure in the log (no other change) and stop
  if (tag.battery < 10) {
    update({}, "Sync failed: tag battery " + tag.battery + "%");
    return "failed";
  }
  // Use the status sent with the profile; if none was sent, keep the dog's current status
  const status = profile.status || activeDog().status;
  // Status changed → setStatus (it also sets the light). Same status → just resend the light.
  if (status !== activeDog().status) setStatus(status);
  else applyMode(status === "lost" ? "lost" : "identity");
  // The saved fields go into the chosen dog (only the ones that were sent)
  // Go through the four allowed field names; copy each one only if the profile has it
  const saved = {};
  ["name", "breed", "age", "tagId"].forEach((key) => {
    if (profile[key] !== undefined) saved[key] = profile[key];
  });
  update(
    { tagId: profile.tagId, dogs: tag.dogs.map((d) => (d.id === tag.activeDogId ? { ...d, ...saved } : d)) },
    "Profile of " + profile.name + " synced to tag " + profile.tagId
  );
  return "synced";
}

// The chat open on screen right now (its new messages are read at once), or null
// (null means "nothing": no chat is open)
let openChatId = null;

// One more message in a friend's chat; unread unless that chat is open (NEW objects, W5S1)
// In:  friendId, from ("me" | "them" | "event"), text
// Out: an object { chats, unread } ready to be passed to update() (it does NOT call update itself,
//      so other functions can mix it with more changes using the spread `...withMessage(...)`).
// extra (optional) = fields to add or replace, e.g. { id: "m123" } for a message that also goes to the server.
function withMessage(friendId, from, text, extra) {
  const message = { id: Date.now() + Math.random(), from: from, text: text, time: now(), ...extra };
  // My own messages, or messages in the chat I am looking at, are already read (0).
  // Otherwise: the old unread count (or 0 if there was none) plus 1.
  const unreadNow = from === "me" || openChatId === friendId ? 0 : (tag.unread[friendId] || 0) + 1;
  // [friendId]: ... uses the VALUE of friendId as the key (e.g. 3), not the word "friendId".
  // The friend's message list is copied and the new message added at the end.
  return {
    chats: { ...tag.chats, [friendId]: [...(tag.chats[friendId] || []), message] },
    unread: { ...tag.unread, [friendId]: unreadNow },
  };
}

// The dog the app is showing now (Settings › My dogs picks it)
// In:  t — a tag object (screens pass their own copy); if left out, the current tag is used.
// Out: the chosen dog object. `|| state.dogs[0]` is a safety net: if it is not found, use the first dog.
export function activeDog(t) {
  const state = t || tag;
  return state.dogs.find((d) => d.id === state.activeDogId) || state.dogs[0];
}
// Same as activeDog(), always with the current tag. Out: the chosen dog.
export function getMyDog() {
  return activeDog(tag);
}

// Change fields of the chosen dog (map → NEW array, W5S2)
// In: an object of changed fields, e.g. { name: "Rex" }. No log line is written.
export function updateDog(changes) {
  update({ dogs: tag.dogs.map((d) => (d.id === tag.activeDogId ? { ...d, ...changes } : d)) });
}

// Switch to another of my dogs: My Dog, the tag and the map now show that dog
// In: the id of one of my dogs. Out: nothing.
export function switchDog(dogId) {
  const dog = tag.dogs.find((d) => d.id === dogId);
  // Stop if there is no such dog (!dog = "dog not found") or it is already the one shown
  if (!dog || dogId === tag.activeDogId) return;
  // 1. Pack the dog on show: its tag, check-ins, friends... go into its own `state` (map → NEW list of dogs)
  const dogs = tag.dogs.map((d) => (d.id === tag.activeDogId ? { ...d, state: packDogState(tag) } : d));
  // 2. Unpack the new dog: its saved state, or a fresh one if it never had one. `...` spreads those fields
  //    onto the top of the tag, so every screen now shows this dog (tag light, battery, check-ins, map, friends).
  update({ dogs: dogs, activeDogId: dogId, ...(dog.state || freshDogState(dog)) }, "Now showing " + dog.name);
}

// The friends of the dog on show: every friend it has met at least once (meets > 0).
// In: a tag object (a screen's copy). Out: a list of friend objects from FRIENDS.
export function myFriends(t) {
  return FRIENDS.filter((f) => (t.meets[f.id] || 0) > 0);
}

// A new profile photo for the chosen dog (picked with components/pickPhoto); also used on the Lost screen
// In: the photo (a picture the app can show). Both photo fields get it, so every screen shows the new one.
export function setDogPhoto(photo) {
  updateDog({ photo: photo, photoRunning: photo });
  // An empty change {} just to write a line in the log
  update({}, "New photo of " + activeDog().name);
}

// ---------- Photos: each dog's gallery (mine: tag.dogs[].gallery; friends': FRIENDS[].gallery) ----------
// The gallery of any dog by id: one of mine, or a friend's (shared by their owner)
// In: a tag object and a dog id. Out: a list of photos (an empty list [] if there are none).
export function dogGallery(t, dogId) {
  // First look among my dogs...
  const mine = t.dogs.find((d) => d.id === dogId);
  if (mine) return mine.gallery || [];
  // ...then among the friends. No friend found either → an empty list.
  const friend = FRIENDS.find((f) => f.id === dogId);
  return friend ? friend.gallery || [] : [];
}

// Add a photo to one of my dogs' galleries (newest first, spread → NEW array); in W7 it goes up to Node-RED
// In: the photo, and optionally which dog (default: the dog shown now)
export function addGalleryPhoto(photo, dogId) {
  const id = dogId || tag.activeDogId;
  // The new entry goes first in that dog's gallery: [entry, ...old photos]
  const entry = { id: Date.now(), photo: photo, date: "Today" };
  update({ dogs: tag.dogs.map((d) => (d.id === id ? { ...d, gallery: [entry, ...(d.gallery || [])] } : d)) }, "Photo added to the gallery");
}

// Remove one of my photos (filter → NEW array)
// In: the photo's id, and optionally which dog. filter keeps every photo except that one.
export function removeGalleryPhoto(photoId, dogId) {
  const id = dogId || tag.activeDogId;
  update({ dogs: tag.dogs.map((d) => (d.id === id ? { ...d, gallery: (d.gallery || []).filter((p) => p.id !== photoId) } : d)) }, "Photo removed");
}

// Like / unlike a photo (mine or a friend's): tag.likes = { photoId: true }
export function toggleLike(photoId) {
  // Work on a COPY of the likes, so the old object is never changed
  const likes = { ...tag.likes };
  // Liked already → remove it (unlike). Not liked → mark it as liked.
  if (likes[photoId]) delete likes[photoId];
  else likes[photoId] = true;
  update({ likes: likes });
}

// Add a dog (name + breed; a paw picture until the owner adds a photo) and show it
// require(...) loads a picture file that is bundled with the app
const NEW_DOG_PHOTO = require("../assets/dogs/new-dog.png");
// In: the dog's name and breed (breed may be empty → "Mixed"). Out: nothing; the new dog is shown.
export function addDog(name, breed) {
  // A random tag id: a random number turned into 4 hexadecimal characters, e.g. "3F9C"
  const hex = Math.floor(Math.random() * 0xffff).toString(16).toUpperCase().padStart(4, "0");
  // Date.now() (milliseconds since 1970) is a simple way to get a new, unique id
  const dog = {
    id: Date.now(),
    name: name,
    breed: breed || "Mixed",
    age: "1",
    tagId: "GFD-" + hex,
    status: "normal",
    vaccine: "Not set",
    lastSeen: "—",
    photo: NEW_DOG_PHOTO,
    photoRunning: NEW_DOG_PHOTO,
  };
  // Add it at the end of the list, then show it (switchDog packs the current dog and gives the new one a fresh tag)
  update({ dogs: [...tag.dogs, dog] }, "Added " + name + " (tag " + dog.tagId + ")");
  switchDog(dog.id);
}

// Remove a dog (filter → NEW array). The last dog cannot be removed; if the shown dog goes, show the first one.
// In: the id of the dog to remove. Out: nothing.
export function removeDog(dogId) {
  if (tag.dogs.length === 1) return;
  // The dogs that stay (every dog except this one)
  const dogs = tag.dogs.filter((d) => d.id !== dogId);
  // The dog that goes (only needed for its name in the log)
  const gone = tag.dogs.find((d) => d.id === dogId);
  // If we removed the dog on show, unpack the first remaining dog's saved state (its tag, check-ins, friends...)
  if (dogId === tag.activeDogId) {
    update({ dogs: dogs, activeDogId: dogs[0].id, ...(dogs[0].state || freshDogState(dogs[0])) }, "Removed " + gone.name);
  } else {
    update({ dogs: dogs }, "Removed " + gone.name);
  }
}

// My Dog: save the edited facts (NEW objects, W5S1); in W7 they go to Node-RED with the profile.
// "vaccine" belongs to the chosen dog, owner name and phone to the owner.
// In: an object of changes, e.g. { vaccine: "May 2027" } or { ownerPhone: "+39 ..." }.
export function setProfile(changes) {
  // Destructuring: take `vaccine` out of changes; `...owner` collects all the other fields
  const { vaccine, ...owner } = changes;
  // No vaccine sent → keep the dogs list as it is. Otherwise copy the chosen dog with the new date.
  const dogs = vaccine === undefined ? tag.dogs : tag.dogs.map((d) => (d.id === tag.activeDogId ? { ...d, vaccine: vaccine } : d));
  update({ dogs: dogs, profile: { ...tag.profile, ...owner } }, "Profile updated");
}

// A meeting just happened: remember the time, put this friend first in Messages,
// and write the meeting into their chat (so the two owners can message each other)
// In: the friend's id and the text for the chat. Out: an object of changes for update().
function metNow(friendId, eventText) {
  return {
    lastMet: { ...tag.lastMet, [friendId]: "today " + now() },
    // Move this friend to the front: friendId first, then the others (filter removes the old place)
    recent: [friendId, ...tag.recent.filter((id) => id !== friendId)],
    justMet: friendId,
    // Spread the { chats, unread } object from withMessage into this one
    ...withMessage(friendId, "event", eventText),
  };
}

// The phone reads a nearby dog's tag: pick one friend (Math.random), record the interaction
// In: nothing. Out: { id, interactionId }, which TapScreen passes to the DogResult screen.
export function scanNearbyTag() {
  // A random position in the FRIENDS list: Math.random() * 3 → 0 to 2.99, Math.floor → 0, 1 or 2
  const friend = FRIENDS[Math.floor(Math.random() * FRIENDS.length)];
  // A made-up record number from the last 4 digits of the time, e.g. "INT-0418"
  const interactionId = "INT-" + String(Date.now()).slice(-4);
  setMode("friend");
  // One more meeting = one more puzzle piece (a NEW object, spread)
  const meets = { ...tag.meets, [friend.id]: (tag.meets[friend.id] || 0) + 1 };
  // Both owners get a notification: this phone shows it, and the server sends the same one to the
  // other dog's owner (in W7 Node-RED pushes it to their phone)
  const alert = {
    id: Date.now(),
    kind: "meet",
    friendId: friend.id,
    title: getMyDog().name + " met " + friend.name + " 🐾",
    text: friend.ownerName + " got it too · puzzle " + Math.min(meets[friend.id], 4) + "/4",
    time: now(),
  };
  // One update with everything: the puzzle count, the new alert first in the list, and the
  // meeting changes from metNow. Math.min(..., 4) stops the count at 4 (the puzzle has 4 pieces).
  update(
    { meets: meets, alerts: [alert, ...tag.alerts], ...metNow(friend.id, "🐾 " + getMyDog().name + " met " + friend.name + " · puzzle " + Math.min(meets[friend.id], 4) + "/4") },
    "Met " + friend.name + " (tag " + friend.tagId + ") · " + interactionId + " · both owners notified"
  );
  return { id: friend.id, interactionId: interactionId };
}

// The other side: another dog's owner scans Lucky's tag. Lucky's owner (this phone) is the receiver.
// Used by the demo button in Settings. Works like scanNearbyTag, but the words are the other way round.
export function friendMeetsLucky() {
  const friend = FRIENDS[Math.floor(Math.random() * FRIENDS.length)];
  const meets = { ...tag.meets, [friend.id]: (tag.meets[friend.id] || 0) + 1 };
  const alert = {
    id: Date.now(),
    kind: "meet",
    friendId: friend.id,
    title: friend.name + " met " + getMyDog().name + " 🐾",
    text: friend.ownerName + " tapped " + getMyDog().name + "'s tag · puzzle " + Math.min(meets[friend.id], 4) + "/4",
    time: now(),
  };
  setMode("friend");
  update(
    { meets: meets, alerts: [alert, ...tag.alerts], ...metNow(friend.id, "🐾 " + friend.name + " met " + getMyDog().name + " · puzzle " + Math.min(meets[friend.id], 4) + "/4") },
    friend.name + " met " + getMyDog().name + " (notification received)"
  );
}

// Messages: the chat with this friend is on screen (null = no chat open); its unread count goes to 0
// ChatScreen calls it with the friend's id when it opens, and with null when it closes.
export function openChat(friendId) {
  openChatId = friendId;
  // Only update if a chat is open AND it has unread messages (avoids a useless redraw)
  if (friendId !== null && tag.unread[friendId]) update({ unread: { ...tag.unread, [friendId]: 0 } });
}

// Send a message to another dog's owner. A moment later they answer (demo; in W7 via Node-RED).
// If their chat is not open, the answer also slides down as a notification.
const ANSWERS = ["😄 Hi from us too!", "🐾 Yes! Tomorrow 18:00?", "❤️ Anytime!", "👍 See you at the park"];
// In: the friend's id and the text I typed. Out: nothing.
export function sendMessage(friendId, text) {
  // chatPerson finds the owner among everybody who can chat (Lucky's owner + the friends' owners)
  const friend = chatPerson(friendId);
  // SERVER ON: a real person answers, so no pretend answer. The message goes to Node-RED and the other
  // phone fetches it (every 2 s). The id is made here, so this phone recognises it when it comes back.
  if (tag.server.status !== "off") {
    const id = "m" + Date.now() + "-" + Math.floor(Math.random() * 10000);
    update(withMessage(friendId, "me", text, { id: id }), "You → " + friend.ownerName + " (server): " + text);
    postMessage(tag.server.url, { id: id, from: tag.server.me, to: friendId, text: text }).catch(() => {
      // Not delivered: mark that bubble as failed (map → a NEW list where only that message changes)
      const list = (tag.chats[friendId] || []).map((m) => (m.id === id ? { ...m, failed: true } : m));
      update({ chats: { ...tag.chats, [friendId]: list } }, "Not delivered to " + friend.ownerName + ": server not reachable");
    });
    return;
  }
  // SERVER OFF (demo): 1. My message goes into the chat straight away
  update(withMessage(friendId, "me", text), "You → " + friend.ownerName + ": " + text);
  // 2. setTimeout(function, 1500) runs the function once, 1500 milliseconds (1.5 s) later:
  //    the pretend owner "answers" with a random line from ANSWERS
  setTimeout(() => {
    const answer = ANSWERS[Math.floor(Math.random() * ANSWERS.length)];
    const alert = { id: Date.now(), kind: "chat", friendId: friendId, title: friend.ownerName, text: answer, time: now() };
    // Chat already open → no banner needed (keep the alerts as they are); otherwise add the banner
    const alerts = openChatId === friendId ? tag.alerts : [alert, ...tag.alerts];
    update({ ...withMessage(friendId, "them", answer), alerts: alerts }, friend.ownerName + " → you: " + answer);
  }, 1500);
}

// ---------- The server (Node-RED): real chats between phones ----------
// How it works: every 2 seconds this phone asks the server "any new messages for me?" (polling).
// New ones go into tag.chats like any other message, so Messages and Chat need no changes.
let pollTimer = null; // the repeating timer (setInterval), or null when the server is off
let serverSince = 0; // the time (ms) of the newest server message we already have; 0 = none yet
let demoChats = null; // the made-up demo chats, put aside while the server is on

// Ask the server once for new messages (and who is online), then put them into the tag.
async function pollServer() {
  const s = tag.server;
  if (s.status === "off") return;
  const firstLoad = serverSince === 0; // the very first answer = old history: no banners for it
  try {
    const answer = await fetchInbox(s.url, s.me, serverSince);
    // Start from the current values and build NEW objects for every change (never change in place)
    let chats = tag.chats;
    let unread = tag.unread;
    let alerts = tag.alerts;
    let recent = tag.recent;
    let changed = false;
    answer.messages.forEach((m) => {
      serverSince = Math.max(serverSince, m.ts); // next time, only ask for newer ones
      const mine = m.from === s.me; // did I send it (maybe from this phone)?
      const other = mine ? m.to : m.from; // the person on the other side of the chat
      const person = chatPerson(other);
      if (!person) return; // someone this app does not know: skip
      const list = chats[other] || [];
      if (list.some((x) => x.id === m.id)) return; // already in the chat (my own message coming back)
      chats = { ...chats, [other]: [...list, { id: m.id, from: mine ? "me" : "them", text: m.text, time: m.time }] };
      // Their message and that chat is not on screen: unread +1, and a banner (not for old history)
      if (!mine && openChatId !== other) {
        unread = { ...unread, [other]: (unread[other] || 0) + 1 };
        if (!firstLoad) alerts = [{ id: Date.now() + Math.random(), kind: "chat", friendId: other, title: person.ownerName, text: m.text, time: m.time }, ...alerts];
      }
      recent = [other, ...recent.filter((id) => id !== other)]; // this chat moves to the top
      changed = true;
    });
    // Who is online: JSON.stringify turns the lists into text, an easy way to compare them
    const onlineChanged = JSON.stringify(answer.online) !== JSON.stringify(s.online);
    // Only redraw the screens when something really changed (not every 2 seconds)
    if (changed || onlineChanged || s.status !== "online") {
      update({ chats, unread, alerts, recent, server: { ...tag.server, status: "online", online: answer.online } }, s.status !== "online" ? "Server back online" : undefined);
    }
  } catch (e) {
    // No answer (Wi-Fi down, laptop asleep...): show "Offline" once; the timer keeps trying
    if (tag.server.status === "online") update({ server: { ...tag.server, status: "offline", online: [] } }, "Server not reachable");
  }
}

// Turn the server on: check it answers, then start fetching messages every 2 seconds.
// In: the address typed in Settings and who this phone is (a dog id). Out: true if connected.
export async function connectServer(url, me) {
  const base = cleanUrl(url);
  if (pollTimer) clearInterval(pollTimer); // stop an older timer first
  pollTimer = null;
  if (base === "") return false;
  update({ server: { url: base, me: me, status: "connecting", online: [] } }, "Connecting to " + base);
  try {
    await ping(base);
  } catch (e) {
    update({ server: { ...tag.server, status: "off" } }, "Server not reachable: " + base);
    return false;
  }
  // Put the demo chats aside (only the first time), and start with the real chats from the server
  if (demoChats === null) demoChats = { chats: tag.chats, unread: tag.unread, recent: tag.recent };
  serverSince = 0;
  // My chat partners: everybody except me (filter), as a list of ids (map)
  const others = CHAT_PEOPLE.filter((p) => p.id !== me).map((p) => p.id);
  update({ chats: {}, unread: {}, recent: others, server: { ...tag.server, status: "online" } }, "Connected as " + chatPerson(me).ownerName);
  await pollServer();
  pollTimer = setInterval(pollServer, 2000);
  return true;
}

// Turn the server off: stop fetching and bring back the demo chats (with their pretend answers).
export function disconnectServer() {
  if (pollTimer) clearInterval(pollTimer);
  pollTimer = null;
  const restore = demoChats || {};
  demoChats = null;
  update({ ...restore, server: { ...tag.server, status: "off", online: [] } }, "Server off: demo chats");
}

// Settings: turn a kind of notification on or off ("meet" | "lost")
// In: kind ("meet" | "lost") and on (true | false). [kind] uses the value as the key.
export function setNotify(kind, on) {
  update({ notify: { ...tag.notify, [kind]: on } }, (kind === "meet" ? "Meet" : "Lost") + " notifications " + (on ? "on" : "off"));
}

// Meet one chosen friend (for the demo buttons)
// In: the friend's id. Like scanNearbyTag, but no random pick and no notification banner.
export function meetFriend(friendId) {
  const friend = FRIENDS.find((f) => f.id === friendId);
  setMode("friend");
  const meets = { ...tag.meets, [friendId]: (tag.meets[friendId] || 0) + 1 };
  update({ meets: meets, ...metNow(friendId, "🐾 " + getMyDog().name + " met " + friend.name + " · puzzle " + Math.min(meets[friendId], 4) + "/4") }, "Met " + friend.name + " again · puzzle " + meets[friendId] + "/4");
}

// Lucky's tag sends a bark to a friend's tag
// In: the friend's id and one bark from BARKS (data/fun.js). The bark is added first in tag.barks.
export function sendBark(friendId, bark) {
  const friend = FRIENDS.find((f) => f.id === friendId);
  const entry = { id: Date.now(), friendId: friendId, screen: bark.screen, time: now() };
  update({ barks: [entry, ...tag.barks] }, "Bark to " + friend.name + ": " + bark.screen);
}

// Tap the tag at a place: a new check-in at the top of the list (spread, W5S1)
// In: the place's name and the type ("walk" | "vet"). Out: nothing.
export function checkIn(place, type) {
  const newCheckIn = {
    id: Date.now(),
    type: type,
    place: place,
    sub: (type === "walk" ? "Walk" : "Vet check-up") + " · today, " + now(),
    photos: [], // walks: photos taken during the walk
    url: type === "vet" ? VET_URL : undefined, // vet: the clinic's page, to book an appointment
  };
  setMode("checkin");
  update({ checkins: [newCheckIn, ...tag.checkins] }, "Check-in at " + place);
}

// Add a photo to a walk (demo: a stand-in photo; on the phone this would be the camera roll)
// In: the id of the walk check-in.
export function addWalkPhoto(checkinId) {
  const target = tag.checkins.find((c) => c.id === checkinId);
  // % is "remainder after dividing": it cycles through the stand-in photos 0, 1, 0, 1...
  const photo = STAND_IN_PHOTOS[(target.photos || []).length % STAND_IN_PHOTOS.length];
  update(
    { checkins: tag.checkins.map((c) => (c.id === checkinId ? { ...c, photos: [...(c.photos || []), photo] } : c)) },
    "Photo added to the walk at " + target.place
  );
}

// While Lucky is lost, someone taps his tag with their phone
// Demo function: picks a random street name; the Lost screen and the map show the taps.
export function someoneTapsLostTag() {
  const places = ["Corso Sempione", "Via Paolo Sarpi", "Piazza Gae Aulenti", "Parco Sempione"];
  const place = places[Math.floor(Math.random() * places.length)];
  // The tap happens where the tag is now: the map shows a pin there
  const tap = { id: Date.now(), time: now(), place: place, lat: tag.location.lat, lng: tag.location.lng };
  update({ lostTaps: [tap, ...tag.lostTaps] }, "Someone tapped Lucky's tag at " + place);
}

// A friend's dog goes missing: their owner reports it and every friend gets an alert
// (like a message notification; Settings › Lost dogs can turn it off). In W7 Node-RED sends it.
export function friendGoesLost() {
  const friend = FRIENDS[Math.floor(Math.random() * FRIENDS.length)];
  const alert = {
    id: Date.now(),
    kind: "lost",
    friendId: friend.id,
    title: "🚨 " + friend.name + " is lost",
    text: friend.ownerName + ": last seen near Parco Sempione. Please keep an eye out!",
    time: now(),
  };
  update({ lostFriend: friend.id, alerts: [alert, ...tag.alerts] }, friend.name + " reported lost (alert received)");
}

// The friend's dog is home again
export function friendFound() {
  const friend = FRIENDS.find((f) => f.id === tag.lostFriend);
  // If no friend was lost (friend is undefined), the log text is just "" (empty = no log line)
  update({ lostFriend: null }, friend ? friend.name + " is home" : "");
}

// Lucky is home: back to normal, the taps are cleared
export function markFound() {
  setStatus("normal");
}

// Set (or clear, with "") the next vet visit
// In: date and time as text, e.g. "Tue 12 Jan", "15:00".
export function setNextVet(date, time) {
  update({ nextVet: { date: date, time: time } }, date === "" ? "Next vet visit removed" : "Next vet visit: " + date + (time ? ", " + time : ""));
}

// The tag reports its battery level (Settings shows it, read only). Here only the Tag demo calls it,
// to test the error state; in W7 the level comes from the real tag through Node-RED.
export function setBattery(level) {
  update({ battery: level }, "Battery " + level + "%");
}

// Start-up: if an address was set in .env (EXPO_PUBLIC_SERVER_URL), connect to the server right away.
// connectServer is async: the app opens at once and the chats arrive a moment later.
if (DEFAULT_SERVER) connectServer(DEFAULT_SERVER, DEFAULT_ME);
