import React from "react";
import { ActivityIndicator, StyleSheet, Text, View } from "react-native";
import { colors, fonts } from "../theme";

export default function AppLoading({ message = "Loading your workspace…" }: { message?: string }) {
  return (
    <View style={styles.screen}>
      <View style={styles.logo}><Text style={styles.logoText}>IRS</Text></View>
      <ActivityIndicator color={colors.brand} size="large" style={styles.spinner} />
      <Text style={styles.message}>{message}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, alignItems: "center", justifyContent: "center", backgroundColor: colors.screenBg },
  logo: { width: 64, height: 64, borderRadius: 20, backgroundColor: colors.brand, alignItems: "center", justifyContent: "center" },
  logoText: { color: colors.white, fontFamily: fonts.extrabold, fontSize: 22 },
  spinner: { marginTop: 24 },
  message: { marginTop: 12, fontFamily: fonts.medium, color: colors.textMuted, fontSize: 13 },
});
