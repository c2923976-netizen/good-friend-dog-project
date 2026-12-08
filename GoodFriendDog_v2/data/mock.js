// data/mock.js — Good Friend Dog (Group 3): the data contract as mock data (W5S2)
// Same field names will be used later in Node-RED (CTCP).
// Photos: stand-in pictures from Wikimedia Commons, loaded with require (W4S2, E1).
//
// What this file is for: "mock" data means pretend data. There is no server yet, so the app's
// starting facts (our dog, our friends' dogs, the tag modes, the check-ins) are written here
// by hand. The "data contract" is the list of field names (name, breed, tagId...): the real
// server must use the same names later, so the screens keep working.
// Where it is used: mostly by data/tagSimulator.js, which copies this data into the live `tag`
// object. Some screens import a few constants directly (e.g. TAG_MODES).
//
// Key ideas for beginners:
// - "export const" makes a fixed value that other files can import by name:
//     import { myDog, FRIENDS } from "./mock";
// - Objects { ... } group facts about one thing; arrays [ ... ] are lists of things.
// - require("../assets/...") loads a picture file into the app. "../" means "go up one folder".
// - Names in CAPITALS (FRIENDS, TAG_MODES) are a habit for fixed lists that never change.

// The owner's own dog (tab My Dog)
// Only the starting values: the live dog (after edits) is in tag.dogs in tagSimulator.js
export const myDog = {
  id: 1,
  name: "Lucky",
  breed: "Shiba Inu",
  age: "3",
  ownerName: "Huanxu An",
  ownerPhone: "+39 333 000 0001",
  ownerEmail: "huanxu.an@example.com", // placeholder
  tagId: "GFD-3F9C",
  status: "normal", // "normal" | "lost"
  vaccineValidUntil: "Mar 2027",
  lastSeen: "Piazza L. da Vinci, 09:30",
  lastCheckIn: "Parco Sempione",
  fur: "#FFB46B", // card colour
  photo: require("../assets/dogs/lucky.jpg"), // the main photo
  photoRunning: require("../assets/dogs/lucky-running.jpg"), // a second photo used on some screens
  // Photos: the owner's gallery of this dog, newest first; friends can browse it (screens/GalleryScreen.js)
  gallery: [
    { id: 101, photo: require("../assets/gallery/lucky-park.jpg"), date: "2 Dec" },
    { id: 102, photo: require("../assets/gallery/coco-lucky.jpg"), date: "28 Nov" },
    { id: 103, photo: require("../assets/gallery/lucky-bench.jpg"), date: "20 Nov" },
    { id: 104, photo: require("../assets/gallery/lucky-hug.jpg"), date: "12 Nov" },
    { id: 105, photo: require("../assets/dogs/lucky-running.jpg"), date: "3 Nov" },
  ],
};

// The four modes of the tag: a colour each (green, blue, red, yellow). Only Lost shows words.
// Each mode: id (used in code), label (shown to people), screen (words on the tag),
// led (the light's colour code), ledText (how the light blinks, in words)
export const TAG_MODES = [
  { id: "friend", label: "Friend", screen: "", led: "#5E9450", ledText: "Solid 3 s" },
  { id: "identity", label: "Identity", screen: "", led: "#6672C0", ledText: "Slow pulse" },
  { id: "lost", label: "Lost", screen: "I AM LOST, PLEASE TAKE ME HOME", led: "#D2604F", ledText: "2 Hz flash" },
  { id: "checkin", label: "Check-in", screen: "", led: "#E0812F", ledText: "Double blink" },
];

// What the server answers to Save & Sync. Change it to "failed" to see the error state.
// In W7 this answer comes from Node-RED.
export const SYNC_RESULT = "synced"; // "synced" | "failed"

// Friends: dogs met with the tag
// A list of dog objects. Screens find one by id, e.g. FRIENDS.find((f) => f.id === 2) → Mochi.
// Ids 2, 3, 4 match the keys used in tagSimulator.js (meets, chats, lastMet...).
export const FRIENDS = [
  {
    id: 2,
    name: "Mochi",
    breed: "Corgi",
    age: 4,
    ownerName: "Ma Wenjun",
    ownerPhone: "+39 333 000 0002",
    ownerEmail: "ma.wenjun@example.com",
    tagId: "GFD-7A21",
    status: "normal",
    vaccineValidUntil: "Jun 2027",
    friendsSince: "Nov 2026",
    timesMet: 4,
    lastMet: "today 09:41",
    fur: "#FFD6AA",
    photo: require("../assets/dogs/mochi.jpg"),
    gallery: [{ id: 201, photo: require("../assets/dogs/mochi.jpg"), date: "28 Nov" }],
  },
  {
    id: 3,
    name: "Bobo",
    breed: "Poodle",
    age: 2,
    ownerName: "Yu Haoyang",
    ownerPhone: "+39 333 000 0003",
    ownerEmail: "yu.haoyang@example.com",
    tagId: "GFD-2C08",
    status: "normal",
    vaccineValidUntil: "Jan 2027",
    friendsSince: "Nov 2026",
    timesMet: 2,
    lastMet: "15 Nov",
    fur: "#D6785A",
    photo: require("../assets/dogs/bobo.jpg"),
    gallery: [{ id: 301, photo: require("../assets/dogs/bobo.jpg"), date: "15 Nov" }],
  },
  {
    id: 4,
    name: "Coco",
    breed: "Golden Retriever",
    age: 6,
    ownerName: "Peng Yanqiao",
    ownerPhone: "+39 333 000 0004",
    ownerEmail: "peng.yanqiao@example.com",
    tagId: "GFD-9B55",
    status: "normal",
    vaccineValidUntil: "Sep 2027",
    friendsSince: "Nov 2026",
    timesMet: 1,
    lastMet: "2 Nov",
    fur: "#F0C46E",
    photo: require("../assets/dogs/coco.jpg"),
    gallery: [
      { id: 401, photo: require("../assets/gallery/coco-lucky.jpg"), date: "28 Nov" },
      { id: 402, photo: require("../assets/dogs/coco.jpg"), date: "2 Nov" },
    ],
  },
];

// Everyone who can chat: Lucky's owner (id 1, this phone by default) plus the friends' owners.
// With the server on, a teammate's phone can be "Ma Wenjun (Mochi)": then its chat partners are
// everybody here except Mochi, including Lucky's owner (Settings › Server › I am).
// Each person = their dog's id, the dog's name/breed/photo and the owner's name.
export const CHAT_PEOPLE = [
  { id: myDog.id, name: myDog.name, breed: myDog.breed, ownerName: myDog.ownerName, photo: myDog.photo },
  ...FRIENDS,
];
// Find a chat partner by id (find returns undefined if nobody has that id).
export function chatPerson(id) {
  return CHAT_PEOPLE.find((p) => p.id === id);
}

// The interaction the server records after a tag scan (tab Tap)
export const LAST_INTERACTION = {
  interactionId: "INT-0418",
  dogId: 2,
  tagText: "I HAVE MET MY FRIEND!!! HAPPY!!!",
  time: "today 09:41",
};

// Check-in log (tab Check-ins)
// Walks keep the photos taken on the walk; a vet visit links to the clinic's page (to book)
// WALK_PHOTOS has no export: it is only used inside this file (STAND_IN_PHOTOS shares it outside)
const WALK_PHOTOS = [require("../assets/dogs/lucky-running.jpg"), require("../assets/dogs/lucky.jpg")];
export const STAND_IN_PHOTOS = WALK_PHOTOS; // "Add photo" in the demo picks one of these
// The web address opened by "Book appointment" (a Google Maps search for the clinic)
export const VET_URL = "https://www.google.com/maps/search/?api=1&query=Clinica+Veterinaria+Citt%C3%A0+Studi+Milano";

// The starting check-ins, newest first. type is "walk" or "vet"; sub is the small grey line under the place.
// Walks have a list of photos; the vet visit has a url instead.
export const CHECKINS = [
  { id: 1, type: "walk", place: "Parco Sempione", sub: "Walk with Mochi · 28 Nov, 09:41", photos: [WALK_PHOTOS[0], require("../assets/dogs/mochi.jpg")] },
  { id: 2, type: "vet", place: "Clinica Veterinaria Città Studi", sub: "Vet check-up · 20 Nov, 15:00", url: VET_URL },
  { id: 3, type: "walk", place: "Parco Lambro", sub: "Walk with Bobo · 15 Nov, 18:10", photos: [require("../assets/dogs/bobo.jpg")] },
];
