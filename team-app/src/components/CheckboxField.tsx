import React from "react";
import { Pressable, StyleProp, StyleSheet, Text, View, ViewStyle } from "react-native";
import { Control, Controller, FieldValues, Path } from "react-hook-form";
import Feather from "@expo/vector-icons/Feather";
import { colors, fonts } from "../theme";

export interface CheckboxFieldProps<T extends FieldValues = FieldValues> {
  label: React.ReactNode;
  fieldName: Path<T>;
  control: Control<T, any, any>;
  disabled?: boolean;
  style?: StyleProp<ViewStyle>;
}

export default function CheckboxField<T extends FieldValues>({ label, fieldName, control, disabled, style }: CheckboxFieldProps<T>) {
  return (
    <Controller
      name={fieldName}
      control={control}
      render={({ field }) => {
        const checked = Boolean(field.value);
        return (
          <Pressable
            accessibilityRole="checkbox"
            accessibilityState={{ checked, disabled }}
            disabled={disabled}
            hitSlop={8}
            onPress={() => field.onChange(!checked)}
            style={[styles.row, disabled && { opacity: 0.6 }, style]}
          >
            <View style={[styles.box, checked && styles.checked]}>
              {checked && <Feather name="check" size={13} color={colors.white} />}
            </View>
            <Text style={styles.label}>{label}</Text>
          </Pressable>
        );
      }}
    />
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: "row", alignItems: "center", gap: 10, alignSelf: "flex-start" },
  box: {
    width: 18,
    height: 18,
    borderRadius: 6,
    borderWidth: 1.5,
    borderColor: "#CBD5E1",
    alignItems: "center",
    justifyContent: "center",
  },
  checked: { backgroundColor: colors.accent, borderColor: colors.accent },
  label: { fontSize: 13, fontFamily: fonts.medium, color: colors.textMuted },
});
