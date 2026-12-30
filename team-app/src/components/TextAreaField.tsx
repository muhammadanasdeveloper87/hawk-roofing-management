import React, { useState } from "react";
import { StyleProp, StyleSheet, Text, TextInput, TextInputProps, View, ViewStyle } from "react-native";
import { Control, Controller, FieldError, FieldValues, Path, ControllerProps } from "react-hook-form";
import { colors, fonts } from "../theme";
import FieldLabel from "./FieldLabel";

export interface TextAreaFieldProps<T extends FieldValues = FieldValues> extends Omit<TextInputProps, "style" | "value" | "onChangeText"> {
  label?: React.ReactNode;
  fieldName: Path<T>;
  control: Control<T, any, any>;
  rules?: ControllerProps<T, Path<T>>["rules"];
  error?: FieldError | { message?: string };
  disabled?: boolean;
  rows?: number;
  variant?: "light" | "dark";
  style?: StyleProp<ViewStyle>;
}

export default function TextAreaField<T extends FieldValues>({
  label,
  fieldName,
  control,
  rules,
  error,
  disabled,
  rows = 3,
  variant = "light",
  style,
  ...rest
}: TextAreaFieldProps<T>) {
  const [focused, setFocused] = useState(false);
  const isDark = variant === "dark";

  return (
    <Controller
      name={fieldName}
      control={control}
      rules={rules}
      render={({ field, fieldState }) => {
        const message = error?.message ?? fieldState.error?.message;
        const isInvalid = Boolean(error ?? fieldState.error);
        return (
          <View style={style}>
            {label && <FieldLabel label={label} required={Boolean(rules?.required)} dark={isDark} />}
            <TextInput
              ref={field.ref}
              accessibilityLabel={typeof label === "string" ? label : fieldName}
              placeholderTextColor={colors.placeholder}
              {...rest}
              multiline
              numberOfLines={rows}
              editable={!disabled}
              value={String(field.value ?? "")}
              onChangeText={field.onChange}
              onFocus={(e) => {
                setFocused(true);
                rest.onFocus?.(e);
              }}
              onBlur={(e) => {
                setFocused(false);
                field.onBlur();
                rest.onBlur?.(e);
              }}
              style={[
                styles.input,
                { minHeight: rows * 20 + 26 },
                isDark && styles.dark,
                focused && { borderColor: colors.accent },
                isInvalid && { borderColor: colors.danger },
                disabled && { opacity: 0.6 },
              ]}
            />
            {message && <Text style={styles.error} accessibilityRole="alert">{message}</Text>}
          </View>
        );
      }}
    />
  );
}

const styles = StyleSheet.create({
  input: {
    borderRadius: 16,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.inputBg,
    paddingHorizontal: 16,
    paddingVertical: 12,
    fontSize: 14,
    lineHeight: 20,
    fontFamily: fonts.medium,
    color: colors.text,
    textAlignVertical: "top",
  },
  dark: { backgroundColor: colors.darkBg, borderColor: colors.darkBorder, color: colors.white },
  error: { marginTop: 4, fontSize: 12, fontFamily: fonts.medium, color: colors.dangerText },
});
