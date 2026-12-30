import React from "react";
import {
  ActivityIndicator,
  Pressable,
  PressableProps,
  StyleProp,
  StyleSheet,
  Text,
  View,
  ViewStyle,
} from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { colors, fonts } from "../theme";

export type ButtonVariant = "primary" | "secondary" | "danger" | "link" | "outline" | "white";

export interface ActionButtonProps extends Omit<PressableProps, "style" | "children"> {
  label?: React.ReactNode;
  children?: React.ReactNode;
  isLoading?: boolean;
  variant?: ButtonVariant;
  icon?: React.ReactNode;
  iconRight?: React.ReactNode;
  style?: StyleProp<ViewStyle>;
}

const variants: Record<ButtonVariant, { box: ViewStyle; color: string }> = {
  primary: { box: { backgroundColor: colors.brand, boxShadow: "0px 8px 16px rgba(2, 110, 170, 0.32)" }, color: colors.white },
  secondary: { box: { backgroundColor: colors.white, borderWidth: 1, borderColor: colors.border }, color: "#334155" },
  white: { box: { backgroundColor: colors.white, borderWidth: 1, borderColor: colors.border }, color: "#1E293B" },
  danger: { box: { backgroundColor: "#FFF1F2", borderWidth: 1, borderColor: "#FECDD3" }, color: colors.dangerText },
  outline: { box: { borderWidth: 1, borderColor: colors.accent }, color: colors.accent },
  link: { box: { minHeight: 0, paddingHorizontal: 0, paddingVertical: 0 }, color: colors.accent },
};

export default function ActionButton({
  label,
  children,
  isLoading,
  disabled,
  variant = "primary",
  icon,
  iconRight,
  style,
  ...props
}: ActionButtonProps) {
  const { box, color } = variants[variant] ?? variants.primary;
  const content = children ?? label;
  const isDisabled = Boolean(isLoading || disabled);

  return (
    <Pressable
      accessibilityRole="button"
      {...props}
      disabled={isDisabled}
      accessibilityState={{ disabled: isDisabled, busy: Boolean(isLoading) }}
      style={({ pressed }) => [
        styles.base,
        box,
        pressed && styles.pressed,
        isDisabled && styles.disabled,
        style,
      ]}
    >
      {variant === "primary" && (
        <LinearGradient colors={["#18A0E0", "#047AB8"]} style={[StyleSheet.absoluteFill, styles.gradient]} />
      )}
      {isLoading ? <ActivityIndicator size="small" color={color} /> : icon && <View>{icon}</View>}
      {typeof content === "string" ? <Text style={[styles.text, { color }]}>{content}</Text> : content}
      {!isLoading && iconRight}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  base: {
    minHeight: 44,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    borderRadius: 999,
    paddingHorizontal: 20,
    paddingVertical: 8,
  },
  gradient: { borderRadius: 999 },
  pressed: { opacity: 0.9, transform: [{ translateY: 1 }] },
  disabled: { opacity: 0.6 },
  text: { fontSize: 15, fontFamily: fonts.bold },
});
