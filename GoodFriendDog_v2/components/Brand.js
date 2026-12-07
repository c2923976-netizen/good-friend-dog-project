// components/Brand.js — the Good Friend Dog drawings (react-native-svg)
//   DogLogo     the app logo: two dogs meet nose to nose like puzzle pieces (Finder idea)
//   PuzzleDogs  the two halves, apart or joined (animated) — used on the Tap screen
//   GhostDog    a dog silhouette that peeks out of buttons and cards
import { useEffect, useRef } from "react";
import { Animated, View } from "react-native";
import Svg, { Circle, Defs, LinearGradient, Path, Rect, Stop } from "react-native-svg";

// The two halves of the logo, in a 120 × 120 drawing
function LeftDog() {
  return (
    <>
      <Path d="M18 36 Q18 26 28 26 H56 V46 C64 42 74 48 74 58 C74 68 64 74 56 70 V94 H28 Q18 94 18 84 Z" fill="#FFF4E6" />
      <Path d="M21 30 Q32 21 44 30 L37 52 Q25 47 21 30 Z" fill="#3B2A20" />
      <Circle cx="42" cy="50" r="3.6" fill="#2A1C14" />
      <Circle cx="69" cy="57" r="5" fill="#1B1210" />
    </>
  );
}
function RightDog() {
  return (
    <>
      <Path d="M62 26 H92 Q102 26 102 36 V84 Q102 94 92 94 H62 V72 C70 76 80 70 80 58 C80 46 70 40 62 44 Z" fill="#7A4524" />
      <Path d="M99 30 Q88 21 76 30 L83 52 Q95 47 99 30 Z" fill="#3B2A20" />
      <Circle cx="86" cy="62" r="3.6" fill="#FFF4E6" />
    </>
  );
}

export function DogLogo({ size }) {
  // each logo gets its own gradient id: with one shared id, a logo on a hidden screen can "steal" it
  const id = useRef("logoBg" + Math.random().toString(36).slice(2)).current;
  return (
    <Svg width={size} height={size} viewBox="0 0 120 120">
      <Defs>
        <LinearGradient id={id} x1="0" y1="0" x2="1" y2="1">
          <Stop offset="0" stopColor="#FFC07A" />
          <Stop offset="1" stopColor="#E8782F" />
        </LinearGradient>
      </Defs>
      <Rect width="120" height="120" rx="28" fill={"url(#" + id + ")"} />
      <LeftDog />
      <RightDog />
    </Svg>
  );
}

// joined = false: the dogs stand apart and tilted; true: they click together (spring)
export function PuzzleDogs({ size, joined }) {
  const t = useRef(new Animated.Value(joined ? 1 : 0)).current;
  useEffect(() => {
    Animated.spring(t, { toValue: joined ? 1 : 0, friction: 4, tension: 70, useNativeDriver: false }).start();
  }, [joined]);
  const gap = size * 0.18;
  const leftMove = t.interpolate({ inputRange: [0, 1], outputRange: [-gap, 0] });
  const rightMove = t.interpolate({ inputRange: [0, 1], outputRange: [gap, 0] });
  const leftTurn = t.interpolate({ inputRange: [0, 1], outputRange: ["-10deg", "0deg"] });
  const rightTurn = t.interpolate({ inputRange: [0, 1], outputRange: ["10deg", "0deg"] });
  const box = { position: "absolute", left: 0, top: 0, width: size, height: size * 0.87 };
  return (
    <View style={{ width: size, height: size * 0.87 }}>
      <Animated.View style={[box, { transform: [{ translateX: leftMove }, { rotate: leftTurn }] }]}>
        <Svg width={size} height={size * 0.87} viewBox="14 20 92 80"><LeftDog /></Svg>
      </Animated.View>
      <Animated.View style={[box, { transform: [{ translateX: rightMove }, { rotate: rightTurn }] }]}>
        <Svg width={size} height={size * 0.87} viewBox="14 20 92 80"><RightDog /></Svg>
      </Animated.View>
    </View>
  );
}

export function GhostDog({ width, color }) {
  return (
    <Svg width={width} height={width * 0.8} viewBox="0 0 100 80">
      <Path
        fill={color}
        fillRule="evenodd"
        d="M12 78 V34 Q12 12 34 12 H58 Q70 12 76 22 L92 32 Q100 37 95 44 L88 50 Q84 54 76 54 H62 V62 C68 60 73 64 73 69 C73 74 68 78 62 76 V78 Z M52 30 A4 4 0 1 0 52.01 30 Z"
      />
      <Path fill={color} d="M16 18 Q26 6 40 14 L34 42 Q20 36 16 18 Z" />
      <Circle cx="93" cy="38" r="5" fill={color} />
    </Svg>
  );
}
