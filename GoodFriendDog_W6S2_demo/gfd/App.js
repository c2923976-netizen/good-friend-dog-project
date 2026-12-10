// App.js — Good Friend Dog (组 3) 标签: 标签, 两标签内有堆叠 (W6S1, E4)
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

// 各页标题栏统一使用 theme.js 中的颜色
const headerStyle = {
  headerStyle: { backgroundColor: theme.primary },
  headerTintColor: "#FFFFFF",
};

// 标签1: 1 : 一种屏幕, 在一个堆叠中只取同一张信头
function MyDogTab() {
  return (
    <MyDogStack.Navigator screenOptions={headerStyle}>
      <MyDogStack.Screen name="MyDog" component={MyDogScreen} options={{ title: "My Dog" }} />
    </MyDogStack.Navigator>
  );
}

// 标签表2:列表 详细
function FriendsTab() {
  return (
    <FriendsStack.Navigator screenOptions={headerStyle}>
      <FriendsStack.Screen name="FriendsList" component={FriendsListScreen} options={{ title: "Friends" }} />
      <FriendsStack.Screen
        name="FriendDetail"
        component={FriendDetailScreen}
        // 参数标题 (W6S1, E4 line 24)
        options={({ route }) => ({ title: route.params.name })}
      />
    </FriendsStack.Navigator>
  );
}

// 标签表3:列表 详细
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
      {/* headerShown: 假 仅一个页眉 (W6S1, slide 23) */}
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
