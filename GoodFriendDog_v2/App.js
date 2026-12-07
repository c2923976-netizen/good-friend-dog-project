// App.js — Good Friend Dog (Group 3), version 2: five tabs, a stack inside three of them (W6S1, E4)
//
// Navigation map
//   My Dog     : MyDogHome → EditProfile, MyDogHome → Lost, MyDogHome → Gallery { id }
//   Friends    : FriendsList → FriendDetail { id } → Gallery { id }
//   Tap        : TapHome → DogResult { id, interactionId }
//   Messages   : MessagesList (chats, like Messenger) → Chat { id }
//   Check-ins  : one screen
//
// What this file is for: App is the main component. index.js starts it, and every screen
// of the app is shown inside it. App decides:
//   1. show the Welcome (splash) screen first, then the real app;
//   2. the five tabs at the bottom, and which screens can open inside each tab;
//   3. the notification banner that slides down over every screen;
//   4. the red number (badge) of unread messages on the Messages tab.
//
// Key ideas for beginners:
// - A "component" is a function whose name starts with a capital letter and that returns
//   what to draw, written in JSX (HTML-like tags such as <Tab.Screen ... />).
// - "props" are the values you give a component in its tag, like settings:
//   <WelcomeScreen onDone={...} /> gives WelcomeScreen a prop called onDone.
//   Data goes DOWN through props; a function prop (a "callback") lets the child tell the
//   parent that something happened (events go UP).
// - "state" (useState) is a value a component remembers between redraws. When you change it
//   with its "set..." function, React draws the component again with the new value.
// - "useEffect(() => {...}, [])" runs some code once, right after the component first appears.
// - Navigation: a "Tab navigator" is the bar of tabs at the bottom. A "Stack navigator" is a
//   pile of screens inside one tab: opening a screen puts it on top, Back takes it off.

// Navigation building blocks from the React Navigation library:
//   NavigationContainer: wraps all navigation and keeps track of which screen is open
//   createNavigationContainerRef: a "handle" to navigate from outside the screens
//   getFocusedRouteNameFromRoute: tells which screen is open inside a tab's stack
import { NavigationContainer, createNavigationContainerRef, getFocusedRouteNameFromRoute } from "@react-navigation/native";
// The pile-of-screens navigator (one per tab)
import { createNativeStackNavigator } from "@react-navigation/native-stack";
// The tab bar at the bottom of the app
import { createBottomTabNavigator } from "@react-navigation/bottom-tabs";
// A ready-made set of icons (paw, people, chat bubbles...)
import { Ionicons } from "@expo/vector-icons";
// React "hooks": useState = remember a value, useEffect = run code when the component appears
import { useEffect, useState } from "react";
// StyleSheet.hairlineWidth = the thinnest line the screen can draw (used for the tab bar's top line)
import { StyleSheet } from "react-native";
// The virtual dog tag: getTag() reads it now, onTagChange() asks to be told about every change
import { getTag, onTagChange } from "./data/tagSimulator";
// The phone's top bar (clock, battery): lets us choose dark or light text
import { StatusBar } from "expo-status-bar";
// Measures the "safe area" (the space taken by the notch / status bar on a real phone)
import { SafeAreaProvider } from "react-native-safe-area-context";
// Our own component: on a wide web window it draws the app inside an iPhone picture
import PhoneFrame from "./components/PhoneFrame";

// Every screen of the app. Each file in screens/ exports one screen component.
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
// The notification that slides down from the top (e.g. "Lucky met Coco")
import AlertBanner from "./components/AlertBanner";

// Make the tab navigator. Tab.Navigator is the bar, each Tab.Screen is one tab.
const Tab = createBottomTabNavigator();

// Lets the notification banner (outside the tabs) open a friend's page
// Why: normal screens get a `navigation` prop for free, but the banner is not a screen,
// so it needs this "ref" (a handle connected to the NavigationContainer below).
const navigationRef = createNavigationContainerRef();

// Tab bar icons (Ionicons; "-outline" when the tab is not selected)
// An object: tab name → icon name. Names with a space or dash need quotes ("My Dog").
const TAB_ICONS = {
  "My Dog": "paw",
  Friends: "people",
  Tap: "radio",
  Messages: "chatbubbles",
  "Check-ins": "calendar",
};
// One stack navigator per tab that has more than one screen.
// Each stack remembers its own history, so switching tabs does not lose your place.
const MyDogStack = createNativeStackNavigator();
const FriendsStack = createNativeStackNavigator();
const TapStack = createNativeStackNavigator();
const MessagesStack = createNativeStackNavigator();

// The look of the tab bar: the standard iOS tab bar (Dec 2026, team request).
// - backgroundColor "#F9F9F9": Apple's almost-white bar colour
// - a hairline on top (StyleSheet.hairlineWidth = the thinnest line the screen can draw) in the
//   iOS separator grey "#C6C6C8"
// - no shadow (elevation 0 on Android, shadowOpacity 0 on iPhone / web), no rounded or floating bar
const TAB_BAR = {
  backgroundColor: "#F9F9F9",
  borderTopWidth: StyleSheet.hairlineWidth,
  borderTopColor: "#C6C6C8",
  elevation: 0,
  shadowOpacity: 0,
};
// The words under the tab icons: 10 pt, medium weight (500), like iOS
const TAB_LABEL = { fontSize: 10, fontWeight: "500" };

// The screens draw their own big titles and back buttons,
// so the stacks hide their header: headerShown: false (W6S1, E4)

// Tab 1: My Dog → Edit profile & sync, Lost mode, Virtual tag (demo without hardware)
// A small component that returns a stack. Each <Screen> has:
//   name: the name used to open it, e.g. navigation.navigate("Lost")
//   component: the screen component to draw
// The first screen in the list (MyDogHome) is the one shown when the tab opens.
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
// (the list opens "Chat" with params { id }, and ChatScreen reads route.params.id)
function MessagesTab() {
  return (
    <MessagesStack.Navigator screenOptions={{ headerShown: false }}>
      <MessagesStack.Screen name="MessagesList" component={MessagesScreen} />
      <MessagesStack.Screen name="Chat" component={ChatScreen} />
    </MessagesStack.Navigator>
  );
}

// Tab 2: list → detail, with the id
// Gallery is listed here too, so a friend's photos open inside the Friends tab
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
// In:  the navigation "state" (a description of which tab and which screens are open).
// Out: the name of the screen the user is looking at, e.g. "Lost".
// Why: tabs contain stacks, so the state has states inside states (like folders in folders).
// state.routes is the list of screens, state.index says which one is open.
// If that screen has its own inner state (route.state), the function calls itself on it
// (this is called "recursion") until it reaches the innermost screen.
function focusedRouteName(state) {
  const route = state.routes[state.index];
  return route.state ? focusedRouteName(route.state) : route.name;
}

// Screens with a black background: the status bar text turns white there
const DARK_SCREENS = ["Tap", "TapHome", "Lost"];

// The main component. "export default" makes it THE thing this file gives to others
// (index.js imports it as App). It takes no props and returns the whole app.
export default function App() {
  // State: the name of the screen on show (updated every time the user navigates)
  const [screenName, setScreenName] = useState("MyDogHome");
  const [entered, setEntered] = useState(false); // false: splash + welcome first
  // true if the current screen is one of the dark ones (includes = "is it in the list?")
  const dark = DARK_SCREENS.includes(screenName);
  // Unread messages for the badge on the Messages tab
  const [unread, setUnread] = useState(0);
  // Runs once when App first appears (the empty [] means "only once").
  useEffect(() => {
    // count: a small function that adds up all unread numbers.
    // t.unread looks like { 3: 1, 2: 0 } (friend id → unread count).
    // Object.values takes just the numbers [1, 0]; reduce adds them up, starting from 0.
    const count = (t) => Object.values(t.unread).reduce((sum, n) => sum + n, 0);
    // Set the badge right now, from the tag as it is at the start
    setUnread(count(getTag()));
    // "Subscribe": give the tag a listener (a function it will call on every change).
    // So whenever a message arrives or a chat is read, the badge number updates by itself.
    onTagChange((t) => setUnread(count(t)));
  }, []);

  // Before the user has "entered": show only the Welcome screen.
  // WelcomeScreen calls onDone when it finishes; that sets entered to true,
  // React draws App again, and this time the code below (the tabs) is used.
  if (!entered) {
    return (
      <PhoneFrame darkStatus={false}>
        <StatusBar style="dark" />
        <WelcomeScreen onDone={() => setEntered(true)} />
      </PhoneFrame>
    );
  }

  // The real app. From the outside in:
  //   SafeAreaProvider → PhoneFrame (iPhone picture on the web) → NavigationContainer
  //   → Tab.Navigator (the five tabs), and AlertBanner on top of everything.
  // `band` with no value is the same as band={true}: draw a coloured strip behind the status bar.
  return (
    // SafeAreaProvider: lets the top band know how tall the phone's status bar is
    <SafeAreaProvider>
    <PhoneFrame darkStatus={dark} band>
    {/* Real phone: dark or light status bar text */}
    {/* dark ? "light" : "dark" → white text on dark screens, black text on the others */}
    <StatusBar style={dark ? "light" : "dark"} />
    {/* onStateChange runs every time the user moves to another screen: we save its name in state */}
    <NavigationContainer ref={navigationRef} onStateChange={(state) => setScreenName(focusedRouteName(state))}>
      {/* headerShown: false → no second header on the tabs (W6S1, slide 23) */}
      {/* screenOptions is a function: React Navigation calls it for each tab (route), */}
      {/* and it returns that tab's settings: colours, icon, whether the bar is hidden */}
      <Tab.Navigator
        screenOptions={({ route }) => ({
          headerShown: false,
          // Chosen tab: the app's orange tint; other tabs: iOS grey
          tabBarActiveTintColor: "#E8782F",
          tabBarInactiveTintColor: "#999999",
          tabBarLabelStyle: TAB_LABEL,
          // Inside a chat the tab bar hides, like Messenger (more room for the messages)
          tabBarStyle: getFocusedRouteNameFromRoute(route) === "Chat" ? { display: "none" } : TAB_BAR,
          // The icon: a function that gets the colour, size and whether this tab is selected.
          // Selected → "paw"; not selected → "paw" + "-outline" = "paw-outline" (an empty shape)
          tabBarIcon: ({ color, size, focused }) => (
            <Ionicons name={TAB_ICONS[route.name] + (focused ? "" : "-outline")} size={size} color={color} />
          ),
        })}
      >
        {/* The five tabs, left to right. Three of them hold a stack (MyDogTab, FriendsTab...) */}
        {/* Messages badge: unread > 0 ? unread : undefined → show the number only if there is one */}
        <Tab.Screen name="My Dog" component={MyDogTab} />
        <Tab.Screen name="Friends" component={FriendsTab} />
        <Tab.Screen name="Tap" component={TapTab} />
        <Tab.Screen name="Messages" component={MessagesTab} options={{ tabBarBadge: unread > 0 ? unread : undefined, tabBarBadgeStyle: { backgroundColor: "#FF3B30" } }} />
        <Tab.Screen name="Check-ins" component={CheckInsScreen} />
      </Tab.Navigator>
    </NavigationContainer>
    {/* Notifications (e.g. "Lucky met Coco 🐾") slide down over every screen; tap → that chat */}
    {/* onOpen is a callback prop: AlertBanner calls it with the alert the user tapped */}
    <AlertBanner
      onOpen={(alert) => {
        // Safety check: if navigation has not finished starting, do nothing
        if (!navigationRef.isReady()) return;
        // navigate("Tab", { screen, params }) opens a screen inside another tab.
        // initial: false keeps the tab's first screen underneath, so Back still works.
        // A lost dog → that dog's page (red card + map); a meeting or a message → the chat
        if (alert.kind === "lost") navigationRef.navigate("Friends", { screen: "FriendDetail", params: { id: alert.friendId }, initial: false });
        else navigationRef.navigate("Messages", { screen: "Chat", params: { id: alert.friendId }, initial: false });
      }}
    />
    </PhoneFrame>
    </SafeAreaProvider>
  );
}
