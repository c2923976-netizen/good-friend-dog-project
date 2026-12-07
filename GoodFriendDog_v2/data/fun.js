// data/fun.js — the playful part of Good Friend Dog
// Plain JavaScript (Weeks 1–3): objects, arrays, Math, map/filter/find.

// Each dog's personality: used for the Sniff Match
export const PERSONALITY = {
  1: { energy: 5, size: 2, play: "chase", nose: 5 }, // Lucky
  2: { energy: 4, size: 1, play: "chase", nose: 4 }, // Mochi
  3: { energy: 3, size: 1, play: "fetch", nose: 3 }, // Bobo
  4: { energy: 2, size: 3, play: "fetch", nose: 4 }, // Coco
};

// Sniff Match: how well two dogs get along, 0–100 (closer numbers = better match)
export function sniffMatch(idA, idB) {
  const a = PERSONALITY[idA];
  const b = PERSONALITY[idB];
  let score = 100;
  score -= Math.abs(a.energy - b.energy) * 9;
  score -= Math.abs(a.size - b.size) * 6;
  score -= Math.abs(a.nose - b.nose) * 4;
  if (a.play !== b.play) score -= 10;
  return Math.max(20, score);
}

// A short line about the match
export function matchLine(score) {
  if (score >= 85) return "Same energy, same nose. Born to be friends.";
  if (score >= 65) return "Great walking buddies.";
  return "Opposites attract: one runs, one sniffs.";
}

// Pieces of the Friendship Puzzle: 1 per meeting, 4 = Best Friends
export const PUZZLE_SIZE = 4;

// Barks: short messages one dog's tag can send to a friend's tag
export const BARKS = [
  { id: "hi", label: "Woof! 👋", screen: "WOOF! HI FRIEND!" },
  { id: "play", label: "Play? 🎾", screen: "WANNA PLAY BALL?" },
  { id: "walk", label: "Walk? 🐾", screen: "WALK TOGETHER TODAY?" },
  { id: "treat", label: "Treat 🦴", screen: "I SAVED YOU A TREAT" },
];

// Badges: unlocked by what happened with the tag
export function badges(tag) {
  const totalMeets = Object.keys(tag.meets).reduce((sum, id) => sum + tag.meets[id], 0);
  const bestFriends = Object.keys(tag.meets).filter((id) => tag.meets[id] >= PUZZLE_SIZE).length;
  const walks = tag.checkins.filter((c) => c.type === "walk").length;
  const found = tag.log.filter((l) => l.text.indexOf("found") >= 0).length > 0;
  return [
    { id: "sniff", icon: "👃", name: "First Sniff", how: "Meet a dog", on: totalMeets >= 1 },
    { id: "social", icon: "🦋", name: "Social Butterfly", how: "8 meetings", on: totalMeets >= 8 },
    { id: "best", icon: "🧩", name: "Best Friends", how: "Finish a puzzle", on: bestFriends >= 1 },
    { id: "park", icon: "🌳", name: "Park Explorer", how: "3 walk check-ins", on: walks >= 3 },
    { id: "home", icon: "🏠", name: "Home Safe", how: "Found after lost", on: found },
    { id: "bark", icon: "📣", name: "Chatterbox", how: "Send a bark", on: tag.barks.length >= 1 },
  ];
}
