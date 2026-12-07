// components/PuzzleBoard.js — the Friendship Puzzle: the friend's photo cut in 4 pieces.
// Every meeting gives one piece; 4 pieces = Best Friends.
// Each piece shows one quarter of the photo: a 2x bigger image moved with negative margins.
//
// WHERE IT APPEARS: on a friend's page (FriendDetail) and after a scan (DogResult).
//
// KEY IDEAS FOR A BEGINNER
// - Props: photo = the friend's photo, name = the friend's name, pieces = how many meetings so far,
//   size = the width of one piece in pixels.
// - The board is 2 x 2: two rows (flexDirection "row"), each with two Pieces.
// - A piece we do not have yet shows a dashed box with "?".
import { Image, StyleSheet, Text, View } from "react-native";
import { theme } from "../theme";
// PUZZLE_SIZE = 4 (how many pieces make a full puzzle), shared with the rest of the app.
import { PUZZLE_SIZE } from "../data/fun";
import { useEffect } from "react";
import { Confetti, PopIn } from "./Motion";
import { buzz } from "./Haptics";

// One piece: index 0 top-left, 1 top-right, 2 bottom-left, 3 bottom-right
// Props: photo, index (which quarter), have (true if this piece is earned), size (pixels).
function Piece({ photo, index, have, size }) {
  // Not earned yet: an empty dashed square with a "?".
  if (!have) {
    return (
      <View style={[styles.empty, { width: size, height: size }]}>
        <Text style={styles.question}>?</Text>
      </View>
    );
  }
  // How to show one quarter: the photo is drawn 2x the piece's size, inside a box that hides
  // everything outside it (overflow "hidden"). Then we slide the photo with negative margins:
  //   right-hand pieces (index 1 and 3, odd numbers) slide it left by one piece → you see its right half;
  //   bottom pieces (index 2 and 3) slide it up by one piece → you see its bottom half.
  const left = index % 2 === 1 ? -size : 0;
  const top = index >= 2 ? -size : 0;
  // Each piece pops in with a bounce when it arrives
  return (
    <PopIn style={{ width: size, height: size, overflow: "hidden", borderRadius: 6 }}>
      <Image source={photo} style={{ width: size * 2, height: size * 2, marginLeft: left, marginTop: top }} />
    </PopIn>
  );
}

// The whole board: the 2 x 2 pieces on the left, "PUZZLE n / 4" (and "Best friends!") on the right.
export default function PuzzleBoard({ photo, name, pieces, size }) {
  // Pieces earned, but never more than 4 (dogs can meet more often than that).
  const have = Math.min(pieces, PUZZLE_SIZE);
  // true when all pieces are earned.
  const done = have >= PUZZLE_SIZE;
  // Best friends: a strong vibration with the confetti
  // [done] = run when `done` changes (so it buzzes once when the puzzle is completed, not on every redraw).
  useEffect(() => {
    if (done) buzz("success");
  }, [done]);
  // `have > 0`, `have > 1`... = piece 0 is shown from the 1st meeting, piece 1 from the 2nd, and so on.
  // `done ? <Confetti /> : null` = confetti only when the puzzle is complete; the board turns orange too.
  return (
    <View style={styles.box}>
      {/* Best friends: a burst of confetti */}
      {done ? <Confetti /> : null}
      <View style={done ? styles.boardDone : styles.board}>
        <View style={styles.row}>
          <Piece photo={photo} index={0} have={have > 0} size={size} />
          <Piece photo={photo} index={1} have={have > 1} size={size} />
        </View>
        <View style={styles.row}>
          <Piece photo={photo} index={2} have={have > 2} size={size} />
          <Piece photo={photo} index={3} have={have > 3} size={size} />
        </View>
      </View>
      <View style={styles.info}>
        <Text style={styles.label}>PUZZLE</Text>
        <Text style={styles.count}>
          {have} / {PUZZLE_SIZE}
        </Text>
        {done ? <Text style={styles.best}>🧩 Best friends!</Text> : null}
      </View>
    </View>
  );
}

// The looks (StyleSheet.create works like CSS). `board` = grey frame, `boardDone` = orange frame when complete.
const styles = StyleSheet.create({
  box: { flexDirection: "row", alignItems: "center", gap: 16 },
  board: { gap: 3, padding: 4, borderRadius: 10, backgroundColor: theme.line },
  boardDone: { gap: 3, padding: 4, borderRadius: 10, backgroundColor: "#F2893B" },
  row: { flexDirection: "row", gap: 3 },
  empty: {
    borderRadius: 6,
    borderWidth: 2,
    borderStyle: "dashed",
    borderColor: "#C7C7CC",
    backgroundColor: "#FFFFFF",
    justifyContent: "center",
    alignItems: "center",
  },
  question: { fontSize: 18, fontWeight: "bold", color: "#C7C7CC" },
  info: { flex: 1, gap: 4 },
  label: { fontSize: 12, fontWeight: "bold", color: theme.muted },
  count: { fontSize: 22, fontWeight: "bold", color: theme.text },
  text: { fontSize: 14, color: theme.muted },
  best: { fontSize: 14, fontWeight: "bold", color: "#B4530F" },
});
