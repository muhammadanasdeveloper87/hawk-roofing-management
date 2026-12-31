import React from "react";
import { View } from "react-native";
import { StatusBar } from "expo-status-bar";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { useFonts } from "expo-font";
import { PlusJakartaSans_400Regular } from "@expo-google-fonts/plus-jakarta-sans/400Regular";
import { PlusJakartaSans_500Medium } from "@expo-google-fonts/plus-jakarta-sans/500Medium";
import { PlusJakartaSans_600SemiBold } from "@expo-google-fonts/plus-jakarta-sans/600SemiBold";
import { PlusJakartaSans_700Bold } from "@expo-google-fonts/plus-jakarta-sans/700Bold";
import { PlusJakartaSans_800ExtraBold } from "@expo-google-fonts/plus-jakarta-sans/800ExtraBold";
import Feather from "@expo/vector-icons/Feather";
import AppLoading from "./src/components/AppLoading";
import { AuthProvider, useAuth } from "./src/context/AuthContext";
import LoginScreen from "./src/screens/LoginScreen";
import TeamAppShell from "./src/navigation/TeamAppShell";
import { colors } from "./src/theme";

function AppContent() {
  const { status, login } = useAuth();
  if (status === "restoring") return <AppLoading message="Restoring your secure session…" />;
  if (status === "signedOut") return <><StatusBar style="light" /><LoginScreen onLogin={login} /></>;
  return <><StatusBar style="dark" /><TeamAppShell /></>;
}

export default function App() {
  const [loaded, error] = useFonts({
    PlusJakartaSans_400Regular,
    PlusJakartaSans_500Medium,
    PlusJakartaSans_600SemiBold,
    PlusJakartaSans_700Bold,
    PlusJakartaSans_800ExtraBold,
    ...Feather.font,
  });

  if (!loaded && !error) return <View style={{ flex: 1, backgroundColor: colors.screenBg }} />;

  return (
    <SafeAreaProvider>
      <AuthProvider><AppContent /></AuthProvider>
    </SafeAreaProvider>
  );
}
