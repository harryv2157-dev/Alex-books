import Ionicons from "@expo/vector-icons/Ionicons";
import { Tabs, router } from "expo-router";
import { Pressable } from "react-native";
import { color, serif } from "../../src/ui";

type IconProps = React.ComponentProps<typeof Ionicons>;
const icon = (name: IconProps["name"]) =>
  function TabIcon({ color: tint, size }: { color: unknown; size: number }) {
    return <Ionicons name={name} color={tint as string} size={size} />;
  };

export default function TabLayout() {
  return (
    <Tabs
      screenOptions={{
        headerStyle: { backgroundColor: color.bg },
        headerShadowVisible: false,
        headerTitleAlign: "left",
        headerTitleStyle: { color: color.text, fontFamily: serif.bold, fontSize: 24 },
        headerRight: () => (
          <Pressable
            onPress={() => router.push("/add")}
            accessibilityRole="button"
            accessibilityLabel="Add a book"
            style={{ width: 48, height: 48, alignItems: "center", justifyContent: "center", marginRight: 8 }}
          >
            <Ionicons name="add" size={30} color={color.accent} />
          </Pressable>
        ),
        tabBarStyle: { backgroundColor: color.bg, borderTopColor: color.line },
        tabBarActiveTintColor: color.accent,
        tabBarInactiveTintColor: color.muted,
        sceneStyle: { backgroundColor: color.bg },
      }}
    >
      <Tabs.Screen name="index" options={{ title: "Your Library", tabBarLabel: "Shelf", tabBarIcon: icon("library-outline") }} />
      <Tabs.Screen name="books" options={{ title: "Books", tabBarIcon: icon("book-outline") }} />
      <Tabs.Screen name="you" options={{ title: "You as a reader", tabBarLabel: "You", tabBarIcon: icon("sparkles-outline") }} />
      <Tabs.Screen name="account" options={{ title: "Account", tabBarIcon: icon("person-outline") }} />
    </Tabs>
  );
}
