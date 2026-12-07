// App.js — Good Friend Dog (Group 3), version 2: five tabs, a stack inside three of them (W6S1, E4)
//
// Navigation map
//   My Dog     : MyDogHome → EditProfile, MyDogHome → Lost, MyDogHome → Gallery { id }
//   Friends    : FriendsList → FriendDetail { id } → Gallery { id }
//   Tap        : TapHome → DogResult { id, interactionId }
//   Messages   : MessagesList (chats, like Messenger) → Chat { id }
//   Check-ins  : one screen
import { NavigationContainer, createNavigationContainerRef, getFocusedRouteNameFromRoute } from "@react-navigation/native";
import { createNativeStackNavigator } from "@react-navigation/native-stack";
import { createBottomTabNavigator } from "@react-navigation/bottom-tabs";
import { Ionicons } from "@expo/vector-icons";
import { useEffect, useState } from "react";
import { getTag, onTagChange } from "./data/tagSimulator";
import { StatusBar } from "expo-status-bar";
import { SafeAreaProvider } from "react-native-safe-area-context";
import PhoneFrame from "./components/PhoneFrame";

import MyDogScreen from "./screens/MyDogScreen";
import EditProfileScreen from "./screens/EditProfileScreen";
import LostScreen from "./screens/LostScreen";
import FriendsListScreen from "./screens/FriendsListScreen";
import FriendDetailScreen from "./screens/FriendDetailScreen";
import TapScreen from "./screens/TapScreen";
import DogResultScreen from "./screens/DogResultScreen";
import ChatScreen from "./screens/ChatScreen";
import CheckInsScreen from "./screens/CheckInsScreen";
import TagDemoScreen from "./screens/TagDemoScreen";
import LiveMapScreen from "./screens/LiveMapScreen"; // LiveMapScreen.web.js on the web
import WelcomeScreen from "./screens/WelcomeScreen";
import TipsScreen from "./screens/TipsScreen";
import SettingsScreen from "./screens/SettingsScreen";
import AccountScreen from "./screens/AccountScreen";
import MessagesScreen from "./screens/MessagesScreen";
import GalleryScreen from "./screens/GalleryScreen";
import AlertBanner from "./components/AlertBanner";

const Tab = createBottomTabNavigator();

// Lets the notification banner (outside the tabs) open a friend's page
const navigationRef = createNavigationContainerRef();

// Tab bar icons (Ionicons; "-outline" when the tab is not selected)
const TAB_ICONS = {
  "My Dog": "paw",
  Friends: "people",
  Tap: "radio",
  Messages: "chatbubbles",
  "Check-ins": "calendar",
};
const MyDogStack = createNativeStackNavigator();
const FriendsStack = createNativeStackNavigator();
const TapStack = createNativeStackNavigator();
const MessagesStack = createNativeStackNavigator();

const TAB_BAR = { backgroundColor: "rgba(255,255,255,0.95)", borderTopColor: "rgba(0,0,0,0.06)" };

// The screens draw their own big titles and back buttons,
// so the stacks hide their header: headerShown: false (W6S1, E4)

// Tab 1: My Dog → Edit profile & sync, Lost mode, Virtual tag (demo without hardware)
function MyDogTab() {
  return (
    <MyDogStack.Navigator screenOptions={{ headerShown: false }}>
      <MyDogStack.Screen name="MyDogHome" component={MyDogScreen} />
      <MyDogStack.Screen name="EditProfile" component={EditProfileScreen} />
      <MyDogStack.Screen name="Lost" component={LostScreen} />
      <MyDogStack.Screen name="TagDemo" component={TagDemoScreen} />
      <MyDogStack.Screen name="LiveMap" component={LiveMapScreen} />
      <MyDogStack.Screen name="Tips" component={TipsScreen} />
      <MyDogStack.Screen name="Settings" component={SettingsScreen} />
      <MyDogStack.Screen name="Account" component={AccountScreen} />
      <MyDogStack.Screen name="Gallery" component={GalleryScreen} />
    </MyDogStack.Navigator>
  );
}

// Tab 4: the chats → one chat, with the friend's id
function MessagesTab() {
  return (
    <MessagesStack.Navigator screenOptions={{ headerShown: false }}>
      <MessagesStack.Screen name="MessagesList" component={MessagesScreen} />
      <MessagesStack.Screen name="Chat" component={ChatScreen} />
    </MessagesStack.Navigator>
  );
}

// Tab 2: list → detail, with the id
function FriendsTab() {
  return (
    <FriendsStack.Navigator screenOptions={{ headerShown: false }}>
      <FriendsStack.Screen name="FriendsList" component={FriendsListScreen} />
      <FriendsStack.Screen name="FriendDetail" component={FriendDetailScreen} />
      <FriendsStack.Screen name="Gallery" component={GalleryScreen} />
    </FriendsStack.Navigator>
  );
}

// Tab 3: scan a tag → the result
function TapTab() {
  return (
    <TapStack.Navigator screenOptions={{ headerShown: false }}>
      <TapStack.Screen name="TapHome" component={TapScreen} />
      <TapStack.Screen name="DogResult" component={DogResultScreen} />
    </TapStack.Navigator>
  );
}

// The screen shown now, found inside the nested navigation state
function focusedRouteName(state) {
  const route = state.routes[state.index];
  return route.state ? focusedRouteName(route.state) : route.name;
}

// Screens with a black background: the status bar text turns white there
const DARK_SCREENS = ["Tap", "TapHome", "Lost"];

export default function App() {
  const [screenName, setScreenName] = useState("MyDogHome");
  const [entered, setEntered] = useState(false); // false: splash + welcome first
  const dark = DARK_SCREENS.includes(screenName);
  // Unread messages for the badge on the Messages tab
  const [unread, setUnread] = useState(0);
  useEffect(() => {
    const count = (t) => Object.values(t.unread).reduce((sum, n) => sum + n, 0);
    setUnread(count(getTag()));
    onTagChange((t) => setUnread(count(t)));
  }, []);

  if (!entered) {
    return (
      <PhoneFrame darkStatus={false}>
        <StatusBar style="dark" />
        <WelcomeScreen onDone={() => setEntered(true)} />
      </PhoneFrame>
    );
  }

  return (
    // SafeAreaProvider: lets the top band know how tall the phone's status bar is
    <SafeAreaProvider>
    <PhoneFrame darkStatus={dark} band>
    {/* Real phone: dark or light status bar text */}
    <StatusBar style={dark ? "light" : "dark"} />
    <NavigationContainer ref={navigationRef} onStateChange={(state) => setScreenName(focusedRouteName(state))}>
      {/* headerShown: false → no second header on the tabs (W6S1, slide 23) */}
      <Tab.Navigator
        screenOptions={({ route }) => ({
          headerShown: false,
          tabBarActiveTintColor: "#E8782F",
          tabBarInactiveTintColor: "#8E8E93",
          // Inside a chat the tab bar hides, like Messenger (more room for the messages)
          tabBarStyle: getFocusedRouteNameFromRoute(route) === "Chat" ? { display: "none" } : TAB_BAR,
          tabBarIcon: ({ color, size, focused }) => (
            <Ionicons name={TAB_ICONS[route.name] + (focused ? "" : "-outline")} size={size} color={color} />
          ),
        })}
      >
        <Tab.Screen name="My Dog" component={MyDogTab} />
        <Tab.Screen name="Friends" component={FriendsTab} />
        <Tab.Screen name="Tap" component={TapTab} />
        <Tab.Screen name="Messages" component={MessagesTab} options={{ tabBarBadge: unread > 0 ? unread : undefined, tabBarBadgeStyle: { backgroundColor: "#FF3B30" } }} />
        <Tab.Screen name="Check-ins" component={CheckInsScreen} />
      </Tab.Navigator>
    </NavigationContainer>
    {/* Notifications (e.g. "Lucky met Coco 🐾") slide down over every screen; tap → that chat */}
    <AlertBanner
      onOpen={(alert) => {
        if (!navigationRef.isReady()) return;
        // A lost dog → that dog's page (red card + map); a meeting or a message → the chat
        if (alert.kind === "lost") navigationRef.navigate("Friends", { screen: "FriendDetail", params: { id: alert.friendId }, initial: false });
        else navigationRef.navigate("Messages", { screen: "Chat", params: { id: alert.friendId }, initial: false });
      }}
    />
    </PhoneFrame>
    </SafeAreaProvider>
  );
}
