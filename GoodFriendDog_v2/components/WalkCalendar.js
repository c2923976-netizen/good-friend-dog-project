// components/WalkCalendar.js — the last 5 weeks as a grid of days (idea from the "Fluffies" profile calendar).
// An orange paw = a day Lucky walked; today has a ring. Above it: total walk days and the current streak.
// The past days are demo data (a fixed pattern); today counts as walked once a walk check-in is made.
//
// WHERE IT APPEARS: on the Check-ins tab.
//
// KEY IDEAS FOR A BEGINNER
// - Prop: walkedToday = true/false. The Check-ins screen works it out (has a walk check-in been made today?)
//   and passes it down; this component only draws.
// - Date: JavaScript's built-in date object. new Date() = right now; getDate() = day of the month,
//   getDay() = day of the week (0 = Sunday ... 6 = Saturday).
// - The grid is made with flexWrap "wrap": cells are placed in a row and wrap to the next line,
//   and because each cell is about 1/7 of the width, exactly 7 fit per line (one week).
import { StyleSheet, Text, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { PopIn } from "./Motion";

const DAYS = 35; // 5 weeks
// Column headings, Monday first.
const WEEKDAYS = ["M", "T", "W", "T", "F", "S", "S"];
const WALKS_BEFORE = 96; // walk days before these 5 weeks (demo)

// Demo pattern: most days walked, some rainy days skipped (same result every time)
// In: daysAgo (1 = yesterday). Out: true if the dog "walked" that day.
// The arithmetic with % (remainder) is just a fixed recipe that gives a natural-looking mix,
// without random numbers (so the calendar looks the same each time the screen opens).
function walkedOnDemoDay(daysAgo) {
  return daysAgo <= 6 || (daysAgo * 7 + 3) % 10 < 7 || daysAgo % 6 === 1; // the last week: every day
}

// Props: walkedToday (true if a walk check-in was made today), demo (true = fill the past days with the demo
// pattern; a newly added dog has no history yet, so it gets demo = false and an empty calendar).
export default function WalkCalendar({ walkedToday, demo = true }) {
  const today = new Date();
  // the list of the last 35 days, oldest first: { date, walked, isToday }
  // (Building a brand-new local list inside the component is fine; the "never push" rule is about state.)
  const days = [];
  // Count down from 34 days ago to 0 (today).
  for (let ago = DAYS - 1; ago >= 0; ago--) {
    // The date `ago` days before today. Date fixes "day -3" itself, rolling back into the previous month.
    const date = new Date(today.getFullYear(), today.getMonth(), today.getDate() - ago);
    // Today uses the real prop; older days use the demo pattern.
    days.push({ key: ago, date: date, walked: ago === 0 ? walkedToday : demo && walkedOnDemoDay(ago), isToday: ago === 0 });
  }

  // Empty cells before the first day so that columns are Monday..Sunday
  // getDay() counts from Sunday = 0; adding 6 and taking the remainder of 7 shifts it to Monday = 0.
  const firstWeekday = (days[0].date.getDay() + 6) % 7; // Monday = 0
  // e.g. the oldest day is a Wednesday (2) → 2 blank cells under M and T.
  const blanks = [];
  for (let i = 0; i < firstWeekday; i++) blanks.push(i);

  // Streak: walked days in a row, counting back from today (yesterday if today is not walked yet)
  // The loop starts at the last day (today) or the one before (yesterday), walks backwards,
  // and stops at the first day that was NOT walked. Each walked day adds 1 to the streak.
  let streak = 0;
  for (let i = days.length - (walkedToday ? 1 : 2); i >= 0 && days[i].walked; i--) streak++;
  // Total = the demo days before + the walked days in this grid (filter keeps only the walked ones).
  const total = (demo ? WALKS_BEFORE : 0) + days.filter((d) => d.walked).length;

  // Top: the label, the total and the streak badge. Below: one grid with the weekday letters,
  // the blank cells, then one cell per day. Each day cell gets several styles in a list:
  // orange (walked) or grey (rest), plus a dark ring if it is today.
  // Inside a cell (nested ternary): walked → a paw (today's paw pops in with PopIn), not walked → the date number.
  // Keys start with "w" / "b" so they never clash with the day keys (numbers) in the same grid.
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
// (7 x 12.4 % = 86.8 %, leaving room for the six 5 px gaps; one more cell would not fit, so the row wraps.)

// The looks (StyleSheet.create works like CSS).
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
  // aspectRatio 1.35 = each cell is 1.35 times as wide as it is tall.
  cell: { width: CELL, aspectRatio: 1.35, borderRadius: 7, alignItems: "center", justifyContent: "center" },
  walked: { backgroundColor: "#F2893B" },
  rest: { backgroundColor: "#F2F2F7" },
  today: { borderWidth: 2, borderColor: "#7A4524" },
  dayNum: { fontSize: 10, color: "#AEAEB2" },
  hint: { fontSize: 12, color: "#6E6E73" },
});
