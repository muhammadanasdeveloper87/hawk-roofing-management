import React from "react";
import { StyleSheet, Text } from "react-native";
import { colors, fonts } from "../theme";

export default function FieldLabel({
  label,
  required,
  dark,
}: {
  label: React.ReactNode;
  required?: boolean;
  dark?: boolean;
}) {
  return (
    <Text style={[styles.label, dark && { color: colors.darkText }]}>
      {label}
      {required && <Text style={{ color: colors.danger }}> *</Text>}
    </Text>
  );
}

const styles = StyleSheet.create({
  label: { marginBottom: 8, fontSize: 12, fontFamily: fonts.bold, color: colors.text },
});
