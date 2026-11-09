import { Fraunces_400Regular } from "@expo-google-fonts/fraunces/400Regular";
import { Fraunces_400Regular_Italic } from "@expo-google-fonts/fraunces/400Regular_Italic";
import { Fraunces_600SemiBold } from "@expo-google-fonts/fraunces/600SemiBold";
import { Inter_400Regular } from "@expo-google-fonts/inter/400Regular";
import { Inter_500Medium } from "@expo-google-fonts/inter/500Medium";
import { Inter_600SemiBold } from "@expo-google-fonts/inter/600SemiBold";
import { useFonts } from "expo-font";
import { Stack, type ErrorBoundaryProps } from "expo-router";
import * as SplashScreen from "expo-splash-screen";
import { StatusBar } from "expo-status-bar";
import * as SystemUI from "expo-system-ui";
import { useEffect } from "react";
import { View } from "react-native";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { Button, Loading, ToastHost, Txt } from "../components/ui";
import { useNotificationRouting } from "../hooks/useNotificationRouting";
import { installWebAlert } from "../services/webAlert";
import { useSession } from "../stores/session";
import { useTimer } from "../stores/timer";
import { ThemeProvider, useTheme } from "../theme/ThemeProvider";
import { spacing } from "../theme/tokens";

SplashScreen.preventAutoHideAsync().catch(() => undefined);
installWebAlert();

export function ErrorBoundary({ error, retry }: ErrorBoundaryProps) {
  return (
    <View
      style={{
        flex: 1,
        justifyContent: "center",
        padding: spacing.xxl,
        backgroundColor: "#17171F",
      }}
    >
      <Txt variant="display" tone="light">
        Something went wrong
      </Txt>
      <Txt tone="light" style={{ marginVertical: spacing.lg, opacity: 0.8 }}>
        {error.message}
      </Txt>
      <Button title="Try again" onPress={retry} />
    </View>
  );
}

function Navigator() {
  const { c, scheme } = useTheme();
  const status = useSession((s) => s.status);
  const onboarded = useSession((s) => s.onboarded);
  useNotificationRouting(status === "ready" && onboarded);

  useEffect(() => {
    SystemUI.setBackgroundColorAsync(c.bg).catch(() => undefined);
  }, [c.bg]);

  if (status === "booting") {
    return (
      <View
        style={{ flex: 1, backgroundColor: c.bg, justifyContent: "center" }}
      >
        <Loading label="Getting things ready…" />
      </View>
    );
  }
  const ready = status === "ready";
  return (
    <>
      <StatusBar style={scheme === "dark" ? "light" : "dark"} />
      <Stack
        screenOptions={{
          headerShown: false,
          contentStyle: { backgroundColor: c.bg },
          animation: "slide_from_right",
        }}
      >
        <Stack.Screen name="index" options={{ animation: "none" }} />
        <Stack.Protected guard={status === "signedOut"}>
          <Stack.Screen name="(auth)" />
        </Stack.Protected>
        <Stack.Protected guard={ready && !onboarded}>
          <Stack.Screen name="onboarding" />
        </Stack.Protected>
        <Stack.Protected guard={ready && onboarded}>
          <Stack.Screen name="(tabs)" />
          <Stack.Screen
            name="goal/new"
            options={{ presentation: "modal", animation: "slide_from_bottom" }}
          />
          <Stack.Screen
            name="area/new"
            options={{ presentation: "modal", animation: "slide_from_bottom" }}
          />
          <Stack.Screen
            name="event/new"
            options={{ presentation: "modal", animation: "slide_from_bottom" }}
          />
        </Stack.Protected>
        <Stack.Screen name="reset-password" />
      </Stack>
      <ToastHost />
    </>
  );
}

export default function RootLayout() {
  const [fontsLoaded, fontError] = useFonts({
    Fraunces_400Regular,
    Fraunces_400Regular_Italic,
    Fraunces_600SemiBold,
    Inter_400Regular,
    Inter_500Medium,
    Inter_600SemiBold,
  });
  const status = useSession((s) => s.status);
  const boot = useSession((s) => s.boot);

  useEffect(() => {
    void boot().then(() => useTimer.getState().hydrate());
  }, [boot]);

  const fontsReady = fontsLoaded || !!fontError;
  useEffect(() => {
    if (fontsReady && status !== "booting")
      SplashScreen.hideAsync().catch(() => undefined);
  }, [fontsReady, status]);

  if (!fontsReady) return null;

  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <SafeAreaProvider>
        <ThemeProvider>
          <Navigator />
        </ThemeProvider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}
