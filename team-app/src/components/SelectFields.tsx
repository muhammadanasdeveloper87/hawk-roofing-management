import React, { useState } from "react";
import { FlatList, Modal, Pressable, StyleProp, StyleSheet, Text, View, ViewStyle } from "react-native";
import { Control, Controller, FieldError, FieldValues, Path, ControllerProps } from "react-hook-form";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import Feather from "@expo/vector-icons/Feather";
import { colors, fonts } from "../theme";
import FieldLabel from "./FieldLabel";

export interface SelectOption {
  label: string;
  value: string | number;
}

export interface SelectFieldsProps<T extends FieldValues = FieldValues> {
  label?: string;
  fieldName: Path<T>;
  control: Control<T, any, any>;
  options?: (SelectOption | string | number)[];
  rules?: ControllerProps<T, Path<T>>["rules"];
  error?: FieldError | { message?: string };
  disabled?: boolean;
  variant?: "standard" | "filter" | "dark";
  style?: StyleProp<ViewStyle>;
  placeholder?: string;
}

export default function SelectFields<T extends FieldValues>({
  label,
  fieldName,
  control,
  options = [],
  rules,
  error,
  disabled,
  variant = "standard",
  style,
  placeholder,
}: SelectFieldsProps<T>) {
  const [open, setOpen] = useState(false);
  const insets = useSafeAreaInsets();
  const isFilter = variant === "filter";
  const isDark = variant === "dark";

  const emptyText = placeholder || (isFilter ? label || "Filter" : "Select...");
  const items: SelectOption[] = [
    { label: emptyText, value: "" },
    ...options.map((o) => (typeof o === "object" ? o : { label: String(o), value: String(o) })),
  ];

  return (
    <Controller
      name={fieldName}
      control={control}
      rules={rules}
      render={({ field, fieldState }) => {
        const message = error?.message ?? fieldState.error?.message;
        const isInvalid = Boolean(error ?? fieldState.error);
        const selected = items.find((o) => o.value === (field.value ?? ""));
        const close = () => {
          setOpen(false);
          field.onBlur();
        };

        return (
          <View style={style}>
            {!isFilter && label && <FieldLabel label={label} required={Boolean(rules?.required)} dark={isDark} />}

            <Pressable
              ref={field.ref}
              accessibilityRole="button"
              accessibilityLabel={label ?? fieldName}
              disabled={disabled}
              onPress={() => setOpen(true)}
              style={[
                styles.box,
                isFilter && styles.filter,
                isDark && styles.dark,
                isInvalid && { borderColor: colors.danger },
                disabled && { opacity: 0.6 },
              ]}
            >
              <Text numberOfLines={1} style={[styles.value, isDark && { color: colors.white }]}>
                {selected?.label ?? emptyText}
              </Text>
              <Feather name="chevron-down" size={16} color={colors.placeholder} />
            </Pressable>

            {message && <Text style={styles.error} accessibilityRole="alert">{message}</Text>}

            <Modal visible={open} transparent animationType="fade" onRequestClose={close}>
              <Pressable style={styles.backdrop} onPress={close} accessibilityLabel="Close" />
              <View style={[styles.sheet, { paddingBottom: insets.bottom + 8 }]}>
                <FlatList
                  data={items}
                  keyExtractor={(o, i) => `${o.value}-${i}`}
                  renderItem={({ item }) => (
                    <Pressable
                      style={styles.option}
                      onPress={() => {
                        field.onChange(item.value);
                        close();
                      }}
                    >
                      <Text style={styles.value}>{item.label}</Text>
                      {item.value === (field.value ?? "") && <Feather name="check" size={16} color={colors.accent} />}
                    </Pressable>
                  )}
                />
              </View>
            </Modal>
          </View>
        );
      }}
    />
  );
}

const styles = StyleSheet.create({
  box: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 8,
    minHeight: 52,
    paddingHorizontal: 16,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.inputBg,
  },
  filter: { minWidth: 130, minHeight: 42, backgroundColor: colors.white },
  dark: { backgroundColor: colors.darkBg, borderColor: colors.darkBorder },
  value: { flexShrink: 1, fontSize: 14, fontFamily: fonts.medium, color: colors.text },
  error: { marginTop: 4, fontSize: 12, fontFamily: fonts.medium, color: colors.dangerText },
  backdrop: { flex: 1, backgroundColor: "rgba(15, 23, 42, 0.45)" },
  sheet: { maxHeight: "60%", backgroundColor: colors.white, borderTopLeftRadius: 24, borderTopRightRadius: 24, paddingTop: 8 },
  option: { flexDirection: "row", justifyContent: "space-between", paddingHorizontal: 24, paddingVertical: 14 },
});
