// components/PuzzleBoard.js — the Friendship Puzzle: the friend's photo cut in 4 pieces.
// Every meeting gives one piece; 4 pieces = Best Friends.
// Each piece shows one quarter of the photo: a 2x bigger image moved with negative margins.
import { Image, StyleSheet, Text, View } from "react-native";
import { theme } from "../theme";
import { PUZZLE_SIZE } from "../data/fun";
import { useEffect } from "react";
import { Confetti, PopIn } from "./Motion";
import { buzz } from "./Haptics";

// One piece: index 0 top-left, 1 top-right, 2 bottom-left, 3 bottom-right
function Piece({ photo, index, have, size }) {
  if (!have) {
    return (
      <View style={[styles.empty, { width: size, height: size }]}>
        <Text style={styles.question}>?</Text>
      </View>
    );
  }
  const left = index % 2 === 1 ? -size : 0;
  const top = index >= 2 ? -size : 0;
  // Each piece pops in with a bounce when it arrives
  return (
    <PopIn style={{ width: size, height: size, overflow: "hidden", borderRadius: 6 }}>
      <Image source={photo} style={{ width: size * 2, height: size * 2, marginLeft: left, marginTop: top }} />
    </PopIn>
  );
}

export default function PuzzleBoard({ photo, name, pieces, size }) {
  const have = Math.min(pieces, PUZZLE_SIZE);
  const done = have >= PUZZLE_SIZE;
  // Best friends: a strong vibration with the confetti
  useEffect(() => {
    if (done) buzz("success");
  }, [done]);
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
