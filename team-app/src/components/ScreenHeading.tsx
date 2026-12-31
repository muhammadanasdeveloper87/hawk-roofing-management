import React from "react";
import { StyleSheet, Text, View } from "react-native";
import Feather from "@expo/vector-icons/Feather";
import { colors, fonts } from "../theme";

export default function ScreenHeading({ eyebrow, title, subtitle, icon = "grid" }: {
  eyebrow?: string;
  title: string;
  subtitle?: string;
  icon?: React.ComponentProps<typeof Feather>["name"];
}) {
  return (
    <View style={styles.row}>
      <View style={styles.copy}>
        {eyebrow ? <Text style={styles.eyebrow}>{eyebrow.toUpperCase()}</Text> : null}
        <Text style={styles.title} accessibilityRole="header">{title}</Text>
        {subtitle ? <Text style={styles.subtitle}>{subtitle}</Text> : null}
      </View>
      <View style={styles.icon}><Feather name={icon} size={19} color={colors.brandDark} /></View>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 14 },
  copy: { flex: 1 },
  eyebrow: { fontSize: 10, letterSpacing: 1.4, fontFamily: fonts.extrabold, color: colors.brandDark },
  title: { marginTop: 4, color: colors.text, fontSize: 26, lineHeight: 32, fontFamily: fonts.extrabold },
  subtitle: { marginTop: 4, color: colors.textMuted, fontSize: 13, lineHeight: 19, fontFamily: fonts.medium },
  icon: { width: 44, height: 44, borderRadius: 15, backgroundColor: "#E3F4FC", alignItems: "center", justifyContent: "center" },
});
