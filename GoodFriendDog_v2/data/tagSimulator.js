// data/tagSimulator.js — a pretend dog tag, until the real hardware arrives
//
// The app talks to these functions exactly as it will later talk to Node-RED (W7):
//   syncProfile → POST the profile, the tag changes text / light / sound
//   scanNearbyTag → the phone reads a tag, the server records the interaction
//   checkIn, someoneTapsLostTag, setBattery → events the real tag will send
//
// Plain JavaScript (Weeks 1–3): an object, arrays, spread, map/filter, callbacks.
// Screens keep a copy in useState and get a call when the tag changes (W5S1, W5S2).
import { myDog, FRIENDS, CHECKINS, TAG_MODES, STAND_IN_PHOTOS, VET_URL } from "./mock";

// What the tag shows for each mode: text, LED colour, how the LED blinks, sound
const MODE_LOOK = {
  // colours: the team's TAG design (sage green, lavender blue, coral red, apricot)
  friend: { led: "#5E9450", ledText: "Solid green 3 s", sound: "Happy chirp" },
  identity: { led: "#6672C0", ledText: "Slow blue pulse", sound: "Off" },
  lost: { led: "#D2604F", ledText: "Red flash 2 Hz", sound: "Alarm chirp" },
  checkin: { led: "#E0812F", ledText: "Double orange blink", sound: "Short beep" },
};

// Where the walk starts: Parco Sempione, Milan (near the Castello side)
export const WALK_START = [45.4708, 9.1785];

// The park's edges: Lucky wanders inside this box and turns back at the edge
const PARK = { south: 45.4700, north: 45.4760, west: 9.1705, east: 9.1790 };
const PARK_CENTRE = [(PARK.south + PARK.north) / 2, (PARK.west + PARK.east) / 2];

// A real dog walk: about 1.2–1.8 metres per second, small turns, stops to sniff
const METRES_PER_DEGREE = 111320; // one degree of latitude ≈ 111 km
let heading = Math.PI * 1.25; // direction in radians (0 = north), starts towards the north-west
let sniffing = 0; // seconds left standing still to sniff

// Where the friends are right now (for the map)
export const FRIEND_SPOTS = [
  { id: 2, lat: 45.4733, lng: 9.1749 },
  { id: 3, lat: 45.4745, lng: 9.176 },
  { id: 4, lat: 45.4718, lng: 9.173 },
];

// The state of the pretend tag
let tag = {
  location: { lat: WALK_START[0], lng: WALK_START[1] }, // last GPS position
  trail: [WALK_START], // the last GPS points (not drawn on the map)
  walkedMetres: 0, // distance walked today (Lucky's Day uses it)
  tagId: myDog.tagId,
  // Settings › My dogs: the owner can have several dogs; the app shows the chosen one (activeDogId)
  dogs: [{ ...myDog, vaccine: myDog.vaccineValidUntil }],
  activeDogId: myDog.id,
  // The owner's facts, edited right on My Dog (team review); the vaccine lives on each dog
  profile: { ownerName: myDog.ownerName, ownerPhone: myDog.ownerPhone, ownerEmail: myDog.ownerEmail },
  mode: "identity",
  screen: "", // words on the tag: only in Lost mode
  led: MODE_LOOK.identity.led,
  ledText: MODE_LOOK.identity.ledText,
  sound: MODE_LOOK.identity.sound,
  battery: 82, // the level the tag last reported (Settings, read only)
  likes: {}, // photos I liked in the galleries: { photoId: true }
  lostTaps: [], // people who tapped Lucky's tag while lost
  lostFriend: null, // id of a friend's dog that is lost right now (alert + red card on its page)
  meets: { 2: 3, 3: 2, 4: 1 }, // meetings per friend id = pieces of the Friendship Puzzle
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
  log: [{ id: 1, time: "09:00", text: "Tag connected (simulated)" }],
};

// Functions to call when the tag changes (callbacks, W3S2)
const listeners = [];

export function getTag() {
  return tag;
}

export function onTagChange(callback) {
  listeners.push(callback);
}

// Time now as "HH:MM"
function now() {
  const d = new Date();
  const h = String(d.getHours()).padStart(2, "0");
  const m = String(d.getMinutes()).padStart(2, "0");
  return h + ":" + m;
}

// Make a NEW tag object (never change state in place, W5S1) and tell every screen
function update(changes, logText) {
  // No log text (for example a GPS point): change the tag without a log line
  const log = logText ? [{ id: Date.now() + Math.random(), time: now(), text: logText }, ...tag.log].slice(0, 8) : tag.log;
  tag = { ...tag, ...changes, log: log };
  listeners.forEach((callback) => callback(tag));
}

// The tag sends a new GPS point after `seconds` of walking (the map moves Lucky's marker).
// Not a fixed loop: Lucky wanders at a real walking pace, turns a little each time,
// sometimes stops to sniff, and turns back towards the middle when he reaches the park's edge.
export function moveDog(seconds) {
  const s = seconds || 2;
  if (sniffing > 0) {
    sniffing = Math.max(0, sniffing - s); // standing still, nose down
    return;
  }
  if (Math.random() < 0.06 * s) {
    sniffing = 3 + Math.floor(Math.random() * 5); // stop to sniff for 3–7 seconds
    return;
  }
  heading += (Math.random() - 0.5) * 0.7; // a small turn left or right
  const speed = 1.2 + Math.random() * 0.6; // metres per second
  const metres = speed * s;
  const lat = tag.location.lat;
  let nextLat = lat + (metres * Math.cos(heading)) / METRES_PER_DEGREE;
  let nextLng = tag.location.lng + (metres * Math.sin(heading)) / (METRES_PER_DEGREE * Math.cos((lat * Math.PI) / 180));
  // At the edge of the park: turn towards the centre instead
  if (nextLat < PARK.south || nextLat > PARK.north || nextLng < PARK.west || nextLng > PARK.east) {
    heading = Math.atan2(PARK_CENTRE[1] - tag.location.lng, PARK_CENTRE[0] - lat);
    return;
  }
  const point = [nextLat, nextLng];
  update({
    location: { lat: nextLat, lng: nextLng },
    trail: [...tag.trail, point].slice(-25), // keep the last 25 points
    walkedMetres: tag.walkedMetres + metres,
  });
}

// Send a mode to the tag: its light (and the words in Lost) change on the real tag
function applyMode(modeId) {
  const mode = TAG_MODES.find((m) => m.id === modeId);
  const look = MODE_LOOK[modeId];
  update(
    { mode: modeId, screen: mode.screen, led: look.led, ledText: look.ledText, sound: look.sound },
    "Tag → " + mode.label + " mode"
  );
}

// Put the tag in one of the four modes (My Dog › Tag, Tag demo, a meeting, a check-in).
// Lost belongs to the dog's status (setStatus), and a lost dog's tag keeps flashing red until it is found.
export function setMode(modeId) {
  if (modeId === "lost") return setStatus("lost");
  if (activeDog().status === "lost") return;
  applyMode(modeId);
}

// The dog's status, switched on My Dog: "lost" → the tag flashes red with "I AM LOST" and friends are alerted;
// "normal" → found: back to the everyday blue light, the strangers' taps are cleared.
export function setStatus(status) {
  const dog = activeDog();
  const dogs = tag.dogs.map((d) => (d.id === tag.activeDogId ? { ...d, status: status } : d));
  update(status === "lost" ? { dogs: dogs } : { dogs: dogs, lostTaps: [] }, dog.name + (status === "lost" ? " reported lost" : " is home"));
  applyMode(status === "lost" ? "lost" : "identity");
}

// Save & Sync: the app sends the profile, the tag shows the right mode.
// The battery decides the answer: under 10% the tag does not respond.
export function syncProfile(profile) {
  if (tag.battery < 10) {
    update({}, "Sync failed: tag battery " + tag.battery + "%");
    return "failed";
  }
  const status = profile.status || activeDog().status;
  if (status !== activeDog().status) setStatus(status);
  else applyMode(status === "lost" ? "lost" : "identity");
  // The saved fields go into the chosen dog (only the ones that were sent)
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
let openChatId = null;

// One more message in a friend's chat; unread unless that chat is open (NEW objects, W5S1)
function withMessage(friendId, from, text) {
  const message = { id: Date.now() + Math.random(), from: from, text: text, time: now() };
  const unreadNow = from === "me" || openChatId === friendId ? 0 : (tag.unread[friendId] || 0) + 1;
  return {
    chats: { ...tag.chats, [friendId]: [...(tag.chats[friendId] || []), message] },
    unread: { ...tag.unread, [friendId]: unreadNow },
  };
}

// The dog the app is showing now (Settings › My dogs picks it)
export function activeDog(t) {
  const state = t || tag;
  return state.dogs.find((d) => d.id === state.activeDogId) || state.dogs[0];
}
export function getMyDog() {
  return activeDog(tag);
}

// Change fields of the chosen dog (map → NEW array, W5S2)
export function updateDog(changes) {
  update({ dogs: tag.dogs.map((d) => (d.id === tag.activeDogId ? { ...d, ...changes } : d)) });
}

// Switch to another of my dogs: My Dog, the tag and the map now show that dog
export function switchDog(dogId) {
  const dog = tag.dogs.find((d) => d.id === dogId);
  if (!dog || dogId === tag.activeDogId) return;
  update({ activeDogId: dogId, tagId: dog.tagId }, "Now showing " + dog.name);
  applyMode(dog.status === "lost" ? "lost" : "identity"); // that dog's tag: red if it is lost
}

// A new profile photo for the chosen dog (picked with components/pickPhoto); also used on the Lost screen
export function setDogPhoto(photo) {
  updateDog({ photo: photo, photoRunning: photo });
  update({}, "New photo of " + activeDog().name);
}

// ---------- Photos: each dog's gallery (mine: tag.dogs[].gallery; friends': FRIENDS[].gallery) ----------
// The gallery of any dog by id: one of mine, or a friend's (shared by their owner)
export function dogGallery(t, dogId) {
  const mine = t.dogs.find((d) => d.id === dogId);
  if (mine) return mine.gallery || [];
  const friend = FRIENDS.find((f) => f.id === dogId);
  return friend ? friend.gallery || [] : [];
}

// Add a photo to one of my dogs' galleries (newest first, spread → NEW array); in W7 it goes up to Node-RED
export function addGalleryPhoto(photo, dogId) {
  const id = dogId || tag.activeDogId;
  const entry = { id: Date.now(), photo: photo, date: "Today" };
  update({ dogs: tag.dogs.map((d) => (d.id === id ? { ...d, gallery: [entry, ...(d.gallery || [])] } : d)) }, "Photo added to the gallery");
}

// Remove one of my photos (filter → NEW array)
export function removeGalleryPhoto(photoId, dogId) {
  const id = dogId || tag.activeDogId;
  update({ dogs: tag.dogs.map((d) => (d.id === id ? { ...d, gallery: (d.gallery || []).filter((p) => p.id !== photoId) } : d)) }, "Photo removed");
}

// Like / unlike a photo (mine or a friend's): tag.likes = { photoId: true }
export function toggleLike(photoId) {
  const likes = { ...tag.likes };
  if (likes[photoId]) delete likes[photoId];
  else likes[photoId] = true;
  update({ likes: likes });
}

// Add a dog (name + breed; a paw picture until the owner adds a photo) and show it
const NEW_DOG_PHOTO = require("../assets/dogs/new-dog.png");
export function addDog(name, breed) {
  const hex = Math.floor(Math.random() * 0xffff).toString(16).toUpperCase().padStart(4, "0");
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
  update({ dogs: [...tag.dogs, dog], activeDogId: dog.id, tagId: dog.tagId }, "Added " + name + " (tag " + dog.tagId + ")");
}

// Remove a dog (filter → NEW array). The last dog cannot be removed; if the shown dog goes, show the first one.
export function removeDog(dogId) {
  if (tag.dogs.length === 1) return;
  const dogs = tag.dogs.filter((d) => d.id !== dogId);
  const gone = tag.dogs.find((d) => d.id === dogId);
  const activeDogId = dogId === tag.activeDogId ? dogs[0].id : tag.activeDogId;
  update({ dogs: dogs, activeDogId: activeDogId, tagId: dogs.find((d) => d.id === activeDogId).tagId }, "Removed " + gone.name);
}

// My Dog: save the edited facts (NEW objects, W5S1); in W7 they go to Node-RED with the profile.
// "vaccine" belongs to the chosen dog, owner name and phone to the owner.
export function setProfile(changes) {
  const { vaccine, ...owner } = changes;
  const dogs = vaccine === undefined ? tag.dogs : tag.dogs.map((d) => (d.id === tag.activeDogId ? { ...d, vaccine: vaccine } : d));
  update({ dogs: dogs, profile: { ...tag.profile, ...owner } }, "Profile updated");
}

// A meeting just happened: remember the time, put this friend first in Messages,
// and write the meeting into their chat (so the two owners can message each other)
function metNow(friendId, eventText) {
  return {
    lastMet: { ...tag.lastMet, [friendId]: "today " + now() },
    recent: [friendId, ...tag.recent.filter((id) => id !== friendId)],
    justMet: friendId,
    ...withMessage(friendId, "event", eventText),
  };
}

// The phone reads a nearby dog's tag: pick one friend (Math.random), record the interaction
export function scanNearbyTag() {
  const friend = FRIENDS[Math.floor(Math.random() * FRIENDS.length)];
  const interactionId = "INT-" + String(Date.now()).slice(-4);
  setMode("friend");
  // One more meeting = one more puzzle piece (a NEW object, spread)
  const meets = { ...tag.meets, [friend.id]: tag.meets[friend.id] + 1 };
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
  update(
    { meets: meets, alerts: [alert, ...tag.alerts], ...metNow(friend.id, "🐾 " + getMyDog().name + " met " + friend.name + " · puzzle " + Math.min(meets[friend.id], 4) + "/4") },
    "Met " + friend.name + " (tag " + friend.tagId + ") · " + interactionId + " · both owners notified"
  );
  return { id: friend.id, interactionId: interactionId };
}

// The other side: another dog's owner scans Lucky's tag. Lucky's owner (this phone) is the receiver.
export function friendMeetsLucky() {
  const friend = FRIENDS[Math.floor(Math.random() * FRIENDS.length)];
  const meets = { ...tag.meets, [friend.id]: tag.meets[friend.id] + 1 };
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
export function openChat(friendId) {
  openChatId = friendId;
  if (friendId !== null && tag.unread[friendId]) update({ unread: { ...tag.unread, [friendId]: 0 } });
}

// Send a message to another dog's owner. A moment later they answer (demo; in W7 via Node-RED).
// If their chat is not open, the answer also slides down as a notification.
const ANSWERS = ["😄 Hi from us too!", "🐾 Yes! Tomorrow 18:00?", "❤️ Anytime!", "👍 See you at the park"];
export function sendMessage(friendId, text) {
  const friend = FRIENDS.find((f) => f.id === friendId);
  update(withMessage(friendId, "me", text), "You → " + friend.ownerName + ": " + text);
  setTimeout(() => {
    const answer = ANSWERS[Math.floor(Math.random() * ANSWERS.length)];
    const alert = { id: Date.now(), kind: "chat", friendId: friendId, title: friend.ownerName, text: answer, time: now() };
    const alerts = openChatId === friendId ? tag.alerts : [alert, ...tag.alerts];
    update({ ...withMessage(friendId, "them", answer), alerts: alerts }, friend.ownerName + " → you: " + answer);
  }, 1500);
}

// Settings: turn a kind of notification on or off ("meet" | "lost")
export function setNotify(kind, on) {
  update({ notify: { ...tag.notify, [kind]: on } }, (kind === "meet" ? "Meet" : "Lost") + " notifications " + (on ? "on" : "off"));
}

// Meet one chosen friend (for the demo buttons)
export function meetFriend(friendId) {
  const friend = FRIENDS.find((f) => f.id === friendId);
  setMode("friend");
  const meets = { ...tag.meets, [friendId]: tag.meets[friendId] + 1 };
  update({ meets: meets, ...metNow(friendId, "🐾 " + getMyDog().name + " met " + friend.name + " · puzzle " + Math.min(meets[friendId], 4) + "/4") }, "Met " + friend.name + " again · puzzle " + meets[friendId] + "/4");
}

// Lucky's tag sends a bark to a friend's tag
export function sendBark(friendId, bark) {
  const friend = FRIENDS.find((f) => f.id === friendId);
  const entry = { id: Date.now(), friendId: friendId, screen: bark.screen, time: now() };
  update({ barks: [entry, ...tag.barks] }, "Bark to " + friend.name + ": " + bark.screen);
}

// Tap the tag at a place: a new check-in at the top of the list (spread, W5S1)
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
export function addWalkPhoto(checkinId) {
  const target = tag.checkins.find((c) => c.id === checkinId);
  const photo = STAND_IN_PHOTOS[(target.photos || []).length % STAND_IN_PHOTOS.length];
  update(
    { checkins: tag.checkins.map((c) => (c.id === checkinId ? { ...c, photos: [...(c.photos || []), photo] } : c)) },
    "Photo added to the walk at " + target.place
  );
}

// While Lucky is lost, someone taps his tag with their phone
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
  update({ lostFriend: null }, friend ? friend.name + " is home" : "");
}

// Lucky is home: back to normal, the taps are cleared
export function markFound() {
  setStatus("normal");
}

// Set (or clear, with "") the next vet visit
export function setNextVet(date, time) {
  update({ nextVet: { date: date, time: time } }, date === "" ? "Next vet visit removed" : "Next vet visit: " + date + (time ? ", " + time : ""));
}

// The tag reports its battery level (Settings shows it, read only). Here only the Tag demo calls it,
// to test the error state; in W7 the level comes from the real tag through Node-RED.
export function setBattery(level) {
  update({ battery: level }, "Battery " + level + "%");
}
