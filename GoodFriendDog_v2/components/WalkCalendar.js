// components/WalkCalendar.js — the last 5 weeks as a grid of days (idea from the "Fluffies" profile calendar).
// An orange paw = a day Lucky walked; today has a ring. Above it: total walk days and the current streak.
// The past days are demo data (a fixed pattern); today counts as walked once a walk check-in is made.
import { StyleSheet, Text, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { PopIn } from "./Motion";

const DAYS = 35; // 5 weeks
const WEEKDAYS = ["M", "T", "W", "T", "F", "S", "S"];
const WALKS_BEFORE = 96; // walk days before these 5 weeks (demo)

// Demo pattern: most days walked, some rainy days skipped (same result every time)
function walkedOnDemoDay(daysAgo) {
  return daysAgo <= 6 || (daysAgo * 7 + 3) % 10 < 7 || daysAgo % 6 === 1; // the last week: every day
}

export default function WalkCalendar({ walkedToday }) {
  const today = new Date();
  // the list of the last 35 days, oldest first: { date, walked, isToday }
  const days = [];
  for (let ago = DAYS - 1; ago >= 0; ago--) {
    const date = new Date(today.getFullYear(), today.getMonth(), today.getDate() - ago);
    days.push({ key: ago, date: date, walked: ago === 0 ? walkedToday : walkedOnDemoDay(ago), isToday: ago === 0 });
  }

  // Empty cells before the first day so that columns are Monday..Sunday
  const firstWeekday = (days[0].date.getDay() + 6) % 7; // Monday = 0
  const blanks = [];
  for (let i = 0; i < firstWeekday; i++) blanks.push(i);

  // Streak: walked days in a row, counting back from today (yesterday if today is not walked yet)
  let streak = 0;
  for (let i = days.length - (walkedToday ? 1 : 2); i >= 0 && days[i].walked; i--) streak++;
  const total = WALKS_BEFORE + days.filter((d) => d.walked).length;

  return (
    <View style={styles.card}>
      <View style={styles.top}>
        <View>
          <Text style={styles.label}>WALK CALENDAR</Text>
          <Text style={styles.total}>
            <Text style={styles.big}>{total}</Text> days walked
          </Text>
        </View>
        <View style={styles.streak}>
          <Ionicons name="flame" size={16} color="#E8782F" />
          <Text style={styles.streakText}>{streak}-day streak</Text>
        </View>
      </View>

      <View style={styles.grid}>
        {WEEKDAYS.map((w, i) => (
          <Text key={"w" + i} style={styles.weekday}>{w}</Text>
        ))}
        {blanks.map((b) => (
          <View key={"b" + b} style={styles.cell} />
        ))}
        {days.map((d) => (
          <View key={d.key} style={[styles.cell, d.walked ? styles.walked : styles.rest, d.isToday ? styles.today : null]}>
            {d.walked ? (
              d.isToday ? (
                <PopIn>
                  <Ionicons name="paw" size={13} color="#FFFFFF" />
                </PopIn>
              ) : (
                <Ionicons name="paw" size={12} color="#FFFFFF" />
              )
            ) : (
              <Text style={styles.dayNum}>{d.date.getDate()}</Text>
            )}
          </View>
        ))}
      </View>
    </View>
  );
}

const CELL = "12.4%"; // 7 cells + gaps in one row

const styles = StyleSheet.create({
  card: {
    backgroundColor: "#FFFFFF",
    borderRadius: 20,
    padding: 14,
    gap: 10,
    shadowColor: "#50280A",
    shadowOpacity: 0.08,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 6 },
  },
  top: { flexDirection: "row", justifyContent: "space-between", alignItems: "flex-end" },
  label: { fontSize: 11, fontWeight: "bold", color: "#6E6E73", letterSpacing: 0.5 },
  total: { fontSize: 14, color: "#6E6E73" },
  big: { fontSize: 26, fontWeight: "bold", color: "#1D1D1F" },
  streak: { flexDirection: "row", alignItems: "center", gap: 4, backgroundColor: "#FFF4E6", borderRadius: 999, paddingHorizontal: 10, paddingVertical: 5 },
  streakText: { fontSize: 13, fontWeight: "bold", color: "#B4530F" },
  grid: { flexDirection: "row", flexWrap: "wrap", gap: 5, justifyContent: "flex-start" },
  weekday: { width: CELL, textAlign: "center", fontSize: 11, fontWeight: "bold", color: "#AEAEB2" },
  cell: { width: CELL, aspectRatio: 1.35, borderRadius: 7, alignItems: "center", justifyContent: "center" },
  walked: { backgroundColor: "#F2893B" },
  rest: { backgroundColor: "#F2F2F7" },
  today: { borderWidth: 2, borderColor: "#7A4524" },
  dayNum: { fontSize: 10, color: "#AEAEB2" },
  hint: { fontSize: 12, color: "#6E6E73" },
});
