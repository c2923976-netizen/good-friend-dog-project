// App.js — Good Friend Dog (Group 3): tabs, with a stack inside two tabs (W6S1, E4)
import { NavigationContainer } from "@react-navigation/native";
import { createNativeStackNavigator } from "@react-navigation/native-stack";
import { createBottomTabNavigator } from "@react-navigation/bottom-tabs";
import { theme } from "./theme";

import MyDogScreen from "./screens/MyDogScreen";
import FriendsListScreen from "./screens/FriendsListScreen";
import FriendDetailScreen from "./screens/FriendDetailScreen";
import CheckInListScreen from "./screens/CheckInListScreen";
import CheckInDetailScreen from "./screens/CheckInDetailScreen";

const Tab = createBottomTabNavigator();
const FriendsStack = createNativeStackNavigator();
const CheckInStack = createNativeStackNavigator();
const MyDogStack = createNativeStackNavigator();

// Same header colours everywhere, from theme.js
const headerStyle = {
  headerStyle: { backgroundColor: theme.primary },
  headerTintColor: "#FFFFFF",
};

// Tab 1: one screen, inside a stack only to get the same header
function MyDogTab() {
  return (
    <MyDogStack.Navigator screenOptions={headerStyle}>
      <MyDogStack.Screen name="MyDog" component={MyDogScreen} options={{ title: "My Dog" }} />
    </MyDogStack.Navigator>
  );
}

// Tab 2: list → detail
function FriendsTab() {
  return (
    <FriendsStack.Navigator screenOptions={headerStyle}>
      <FriendsStack.Screen name="FriendsList" component={FriendsListScreen} options={{ title: "Friends" }} />
      <FriendsStack.Screen
        name="FriendDetail"
        component={FriendDetailScreen}
        // Title from the params (W6S1, E4 line 24)
        options={({ route }) => ({ title: route.params.name })}
      />
    </FriendsStack.Navigator>
  );
}

// Tab 3: list → detail
function CheckInTab() {
  return (
    <CheckInStack.Navigator screenOptions={headerStyle}>
      <CheckInStack.Screen name="CheckInList" component={CheckInListScreen} options={{ title: "Check-ins" }} />
      <CheckInStack.Screen name="CheckInDetail" component={CheckInDetailScreen} options={{ title: "Check-in" }} />
    </CheckInStack.Navigator>
  );
}

export default function App() {
  return (
    <NavigationContainer>
      {/* headerShown: false → one header only (W6S1, slide 23) */}
      <Tab.Navigator
        screenOptions={{
          headerShown: false,
          tabBarActiveTintColor: theme.primary,
        }}
      >
        <Tab.Screen name="My Dog" component={MyDogTab} />
        <Tab.Screen name="Friends" component={FriendsTab} />
        <Tab.Screen name="Check-ins" component={CheckInTab} />
      </Tab.Navigator>
    </NavigationContainer>
  );
}
