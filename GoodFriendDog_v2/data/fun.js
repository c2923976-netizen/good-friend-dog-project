// data/fun.js — the playful part of Good Friend Dog
// Plain JavaScript (Weeks 1–3): objects, arrays, Math, map/filter/find.
//
// What this file is for: small game-like extras. The Friendship Puzzle (components/PuzzleBoard.js)
// uses PUZZLE_SIZE. The rest (sniffMatch / matchLine, BARKS, badges) belonged to features the
// team removed from the screens (Dec 2026: Sniff Match, Barks...). No screen imports them now,
// but the code is kept here in case the team brings them back.
//
// Key ideas for beginners:
// - These are "pure" functions: they only read what you give them and return an answer.
//   They never change the tag, so they are safe to call anywhere.
// - "export" lets other files import them: import { badges } from "../data/fun";

// Each dog's personality: used for the Sniff Match
// The keys 1, 2, 3, 4 are dog ids (same as in mock.js). Numbers are a 1–5 scale.
export const PERSONALITY = {
  1: { energy: 5, size: 2, play: "chase", nose: 5 }, // Lucky
  2: { energy: 4, size: 1, play: "chase", nose: 4 }, // Mochi
  3: { energy: 3, size: 1, play: "fetch", nose: 3 }, // Bobo
  4: { energy: 2, size: 3, play: "fetch", nose: 4 }, // Coco
};

// Sniff Match: how well two dogs get along, 0–100 (closer numbers = better match)
// In: two dog ids. Out: a score number from 20 to 100.
export function sniffMatch(idA, idB) {
  const a = PERSONALITY[idA];
  const b = PERSONALITY[idB];
  // Start at 100 and take points off for every difference.
  // Math.abs makes the difference positive (5 - 2 and 2 - 5 both count as 3).
  let score = 100;
  score -= Math.abs(a.energy - b.energy) * 9;
  score -= Math.abs(a.size - b.size) * 6;
  score -= Math.abs(a.nose - b.nose) * 4;
  if (a.play !== b.play) score -= 10;
  // Math.max(20, score): never go below 20, so no pair of dogs looks like a total failure
  return Math.max(20, score);
}

// A short line about the match
// In: a score from sniffMatch. Out: a sentence. The first `if` that is true returns, so order matters.
export function matchLine(score) {
  if (score >= 85) return "Same energy, same nose. Born to be friends.";
  if (score >= 65) return "Great walking buddies.";
  return "Opposites attract: one runs, one sniffs.";
}

// Pieces of the Friendship Puzzle: 1 per meeting, 4 = Best Friends
export const PUZZLE_SIZE = 4;

// Barks: short messages one dog's tag can send to a friend's tag
// label: the button text in the app; screen: the words shown on the friend's tag
export const BARKS = [
  { id: "hi", label: "Woof! 👋", screen: "WOOF! HI FRIEND!" },
  { id: "play", label: "Play? 🎾", screen: "WANNA PLAY BALL?" },
  { id: "walk", label: "Walk? 🐾", screen: "WALK TOGETHER TODAY?" },
  { id: "treat", label: "Treat 🦴", screen: "I SAVED YOU A TREAT" },
];

// Badges: unlocked by what happened with the tag
// In:  the tag object (from tagSimulator.js).
// Out: a list of 6 badges; each has `on: true` (unlocked) or `on: false` (still locked).
export function badges(tag) {
  // tag.meets is { 2: 3, 3: 2, 4: 1 }. Object.keys gives the ids ["2", "3", "4"];
  // reduce adds up the meetings of every friend, starting from 0 → total meetings
  const totalMeets = Object.keys(tag.meets).reduce((sum, id) => sum + tag.meets[id], 0);
  // How many friends were met 4 or more times (a finished puzzle). .length counts the items.
  const bestFriends = Object.keys(tag.meets).filter((id) => tag.meets[id] >= PUZZLE_SIZE).length;
  // How many walk check-ins there are
  const walks = tag.checkins.filter((c) => c.type === "walk").length;
  // true if any log line contains the word "found" (indexOf gives -1 when the word is missing)
  const found = tag.log.filter((l) => l.text.indexOf("found") >= 0).length > 0;
  // Each `on:` is a true/false test, e.g. totalMeets >= 8 is true after 8 meetings
  return [
    { id: "sniff", icon: "👃", name: "First Sniff", how: "Meet a dog", on: totalMeets >= 1 },
    { id: "social", icon: "🦋", name: "Social Butterfly", how: "8 meetings", on: totalMeets >= 8 },
    { id: "best", icon: "🧩", name: "Best Friends", how: "Finish a puzzle", on: bestFriends >= 1 },
    { id: "park", icon: "🌳", name: "Park Explorer", how: "3 walk check-ins", on: walks >= 3 },
    { id: "home", icon: "🏠", name: "Home Safe", how: "Found after lost", on: found },
    { id: "bark", icon: "📣", name: "Chatterbox", how: "Send a bark", on: tag.barks.length >= 1 },
  ];
}
