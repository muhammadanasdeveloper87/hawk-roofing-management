import React from "react";
import { StyleProp, StyleSheet, Text, View, ViewStyle } from "react-native";
import { fonts } from "../theme";

export interface BadgeProps {
  children?: React.ReactNode;
  label?: React.ReactNode;
  variant?: "status" | "type" | "condition" | "roofSystem" | "default";
  value?: string;
  style?: StyleProp<ViewStyle>;
}

type Tone = { bg: string; border: string; text: string };

const sky: Tone = { bg: "#F0F9FF", border: "#E0F2FE", text: "#0284C7" };
const amber: Tone = { bg: "#FFFBEB", border: "#FEF3C7", text: "#B45309" };
const rose: Tone = { bg: "#FFF1F2", border: "#FFE4E6", text: "#E11D48" };
const emerald: Tone = { bg: "#ECFDF5", border: "#D1FAE5", text: "#047857" };
const slate: Tone = { bg: "#F1F5F9", border: "#E2E8F0", text: "#475569" };

const statusColors: Record<string, Tone> = { New: sky, "In Progress": amber, "Needs Approval": rose, Completed: emerald };
const conditionColors: Record<string, Tone> = { Good: emerald, Fair: amber, Poor: rose };
const typeColors: Record<string, Tone> = { Leak: sky, "Roofing PM": sky, "HVAC PM": sky, Custom: slate };

export default function Badge({ children, label, variant = "status", value, style }: BadgeProps) {
  const content = children || label || value || "";
  const key = String(content);
  const byVariant = { status: statusColors, type: typeColors, condition: conditionColors } as Record<string, Record<string, Tone>>;
  const tone = byVariant[variant]?.[key] ?? statusColors[key] ?? typeColors[key] ?? sky;

  return (
    <View style={[styles.badge, { backgroundColor: tone.bg, borderColor: tone.border }, style]}>
      <Text numberOfLines={1} style={[styles.text, { color: tone.text }]}>{content}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: { alignSelf: "flex-start", borderRadius: 999, borderWidth: 1, paddingHorizontal: 12, paddingVertical: 2 },
  text: { fontSize: 12, fontFamily: fonts.semibold },
});
