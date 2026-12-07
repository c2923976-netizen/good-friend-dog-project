// data/mock.js — Good Friend Dog (Group 3)
// Same field names will be used later in Node-RED (CTCP).

// The owner's own dog (shown on "My Dog")
export const myDog = {
  id: 1,
  name: "Lucky",
  breed: "Shiba Inu",
  ownerName: "Wang Ziang",
  ownerPhone: "+39 333 000 0001",
  vaccineValidUntil: "2027-03-15",
  mode: "identity", // "friend" | "identity" | "lost" | "checkin"
  lost: false,
  lastSeen: "Piazza Leonardo da Vinci, 09:30",
};

// Friends list → FlatList on "Friends", detail opened with the id
export const FRIENDS = [
  { id: 2, name: "Mochi", breed: "Corgi", ownerName: "Ma Wenjun", ownerPhone: "+39 333 000 0002" },
  { id: 3, name: "Bobo", breed: "Poodle", ownerName: "Yu Haoyang", ownerPhone: "+39 333 000 0003" },
  { id: 4, name: "Coco", breed: "Golden Retriever", ownerName: "Peng Yanqiao", ownerPhone: "+39 333 000 0004" },
];

// Check-in log → FlatList on "Check-ins", detail opened with the id
export const CHECKINS = [
  { id: 1, type: "walk", place: "Parco Sempione", time: "2026-11-28 09:41", friendId: 2 },
  { id: 2, type: "hospital", place: "Clinica Veterinaria Città Studi", time: "2026-11-20 15:00", friendId: 0 },
  { id: 3, type: "walk", place: "Parco Lambro", time: "2026-11-15 18:10", friendId: 3 },
];
