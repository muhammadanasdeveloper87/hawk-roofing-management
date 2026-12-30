import React, { useState } from "react";
import { StyleProp, StyleSheet, Text, TextInput, TextInputProps, View, ViewStyle } from "react-native";
import { Control, Controller, FieldError, FieldValues, Path, ControllerProps } from "react-hook-form";
import { colors, fonts } from "../theme";
import { onlyPhone } from "../utils/Utils";
import FieldLabel from "./FieldLabel";

export interface InputFieldsProps<T extends FieldValues = FieldValues> extends Omit<TextInputProps, "style" | "value" | "onChangeText"> {
  error?: FieldError | { message?: string };
  type?: "text" | "email" | "password" | "number" | "tel";
  fieldName: Path<T>;
  control: Control<T, any, any>;
  rules?: ControllerProps<T, Path<T>>["rules"];
  label?: React.ReactNode;
  phone?: boolean;
  disabled?: boolean;
  maxlimit?: number | string;
  inputProps?: TextInputProps;
  helperText?: string;
  pattern?: string | RegExp;
  variant?: "light" | "dark";
  leftIcon?: React.ComponentType<{ size: number; color: string }>;
  rightAdornment?: React.ReactNode;
  hideRequiredMark?: boolean;
  style?: StyleProp<ViewStyle>;
}

const typeProps: Record<NonNullable<InputFieldsProps["type"]>, TextInputProps> = {
  text: {},
  email: { keyboardType: "email-address", autoCapitalize: "none", autoCorrect: false, autoComplete: "email", textContentType: "username" },
  password: { secureTextEntry: true, autoCapitalize: "none", autoCorrect: false, autoComplete: "current-password", textContentType: "password" },
  number: { keyboardType: "numeric" },
  tel: { keyboardType: "phone-pad", autoComplete: "tel" },
};

export default function InputFields<T extends FieldValues>({
  error,
  type = "text",
  fieldName,
  control,
  rules,
  label,
  phone,
  disabled,
  maxlimit,
  inputProps,
  helperText,
  pattern,
  variant = "light",
  leftIcon: LeftIcon,
  rightAdornment,
  hideRequiredMark,
  style,
  ...rest
}: InputFieldsProps<T>) {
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
        const rawValue = String(field.value ?? "");

        return (
          <View style={style}>
            {label && <FieldLabel label={label} required={Boolean(rules?.required) && !hideRequiredMark} dark={isDark} />}

            <View
              style={[
                styles.box,
                isDark && styles.boxDark,
                focused && styles.boxFocused,
                isInvalid && styles.boxInvalid,
                disabled && styles.boxDisabled,
              ]}
            >
              {LeftIcon && <LeftIcon size={20} color={colors.textMuted} />}

              <TextInput
                ref={field.ref}
                accessibilityLabel={typeof label === "string" ? label : fieldName}
                placeholderTextColor={colors.placeholder}
                selectionColor={colors.accent}
                {...typeProps[type]}
                {...rest}
                {...inputProps}
                editable={!disabled}
                value={phone ? onlyPhone(rawValue) : rawValue}
                onFocus={(e) => {
                  setFocused(true);
                  (inputProps?.onFocus ?? rest.onFocus)?.(e);
                }}
                onBlur={(e) => {
                  setFocused(false);
                  field.onBlur();
                  (inputProps?.onBlur ?? rest.onBlur)?.(e);
                }}
                onChangeText={(next) => {
                  if (pattern) {
                    const test = pattern instanceof RegExp ? pattern : new RegExp(pattern);
                    if (!test.test(next)) return;
                  }
                  if (maxlimit !== undefined && next !== "" && Number(next) > Number(maxlimit)) return;
                  field.onChange(phone ? onlyPhone(next) : next);
                }}
                style={[styles.input, isDark && { color: colors.white }]}
              />

              {rightAdornment}
            </View>

            {(message || helperText) && (
              <Text style={[styles.helper, isInvalid && styles.error]} accessibilityRole={isInvalid ? "alert" : "text"}>
                {message || helperText}
              </Text>
            )}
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
    gap: 10,
    minHeight: 52,
    paddingHorizontal: 16,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.inputBg,
  },
  boxDark: { backgroundColor: colors.darkBg, borderColor: colors.darkBorder },
  boxFocused: { borderColor: colors.accent, backgroundColor: colors.white },
  boxInvalid: { borderColor: colors.danger },
  boxDisabled: { opacity: 0.6 },
  input: { flex: 1, alignSelf: "stretch", paddingVertical: 12, fontSize: 14, fontFamily: fonts.medium, color: colors.text },
  helper: { marginTop: 4, fontSize: 12, fontFamily: fonts.medium, color: colors.textMuted },
  error: { color: colors.dangerText },
});
