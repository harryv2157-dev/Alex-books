import { Fraunces_400Regular, Fraunces_400Regular_Italic, Fraunces_600SemiBold, useFonts } from "@expo-google-fonts/fraunces";
import { SplashScreen, Stack } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { useEffect } from "react";
import { AiProvider } from "../src/ai";
import { SessionProvider, useSession } from "../src/session";
import { color, serif } from "../src/ui";

SplashScreen.preventAutoHideAsync();

function Screens() {
  const { status } = useSession();
  const [fontsReady, fontError] = useFonts({ Fraunces_400Regular, Fraunces_600SemiBold, Fraunces_400Regular_Italic });
  const ready = status !== "loading" && (fontsReady || Boolean(fontError));
  useEffect(() => {
    if (ready) SplashScreen.hideAsync();
  }, [ready]);
  if (!ready) return null;
  return (
    <Stack
      screenOptions={{
        headerStyle: { backgroundColor: color.bg },
        headerTintColor: color.accent,
        headerTitleStyle: { color: color.text, fontFamily: serif.bold },
        headerShadowVisible: false,
        headerBackButtonDisplayMode: "minimal",
        contentStyle: { backgroundColor: color.bg },
      }}
    >
      <Stack.Protected guard={status === "in"}>
        <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
        <Stack.Screen name="book/[id]" options={{ title: "" }} />
        <Stack.Screen name="add" options={{ title: "Add a book", presentation: "modal" }} />
        <Stack.Screen name="scan" options={{ title: "Scan the barcode", presentation: "modal" }} />
        <Stack.Screen name="next" options={{ title: "What to read next" }} />
        <Stack.Screen name="stats" options={{ title: "Reading stats" }} />
        <Stack.Screen name="import" options={{ title: "Import books" }} />
      </Stack.Protected>
      <Stack.Protected guard={status === "out"}>
        <Stack.Screen name="sign-in" options={{ headerShown: false }} />
      </Stack.Protected>
    </Stack>
  );
}

export default function Root() {
  return (
    <SessionProvider>
      <AiProvider>
        <StatusBar style="light" />
        <Screens />
      </AiProvider>
    </SessionProvider>
  );
}
