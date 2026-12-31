import React, { useState } from "react";
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { useForm } from "react-hook-form";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { LinearGradient } from "expo-linear-gradient";
import Feather from "@expo/vector-icons/Feather";
import ActionButton from "../components/ActionButton";
import InputFields from "../components/InputFields";
import { colors, fonts } from "../theme";
import { ApiError } from "../services/auth";

type LoginForm = { username: string; password: string };
type IconProps = { size: number; color: string };
type LoginScreenProps = { onLogin: (username: string, password: string) => Promise<void> };

const UserIcon = (p: IconProps) => <Feather name="user" {...p} />;
const LockIcon = (p: IconProps) => <Feather name="lock" {...p} />;

export default function LoginScreen({ onLogin }: LoginScreenProps) {
  const insets = useSafeAreaInsets();
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const {
    control,
    handleSubmit,
    setFocus,
    formState: { isSubmitting },
  } = useForm<LoginForm>({ defaultValues: { username: "", password: "" } });

  const submit = handleSubmit(async ({ username, password }) => {
    setError("");
    try {
      await onLogin(username.trim(), password);
    } catch (loginError) {
      setError(loginError instanceof ApiError ? loginError.message : "Unable to sign in. Please try again.");
    }
  });

  return (
    <KeyboardAvoidingView style={styles.screen} behavior={Platform.OS === "ios" ? "padding" : undefined}>
      <ScrollView
        contentContainerStyle={styles.scroll}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <LinearGradient colors={["#0A93D6", "#02649C"]} style={[styles.header, { paddingTop: insets.top + 46 }]}>
          <View style={styles.overscroll} />
          <View style={styles.column}>
            <View style={styles.logo}><Feather name="home" size={30} color="#0379B7" /></View>
            <Text style={styles.title} accessibilityRole="header">IRS Team App</Text>
            <Text style={styles.subtitle}>Roofing & HVAC field operations</Text>
            <View style={styles.chips}>
              <View style={styles.chip}><Feather name="shield" size={13} color={colors.white} /><Text style={styles.chipText}>Secure staff access</Text></View>
              <View style={styles.chip}><Feather name="tool" size={13} color={colors.white} /><Text style={styles.chipText}>Field team</Text></View>
            </View>
          </View>
        </LinearGradient>

        <View style={styles.cardWrap}>
          <View style={styles.card}>
            <Text style={styles.cardTitle}>Welcome back</Text>
            <Text style={styles.cardSubtitle}>Sign in with the username provided by your administrator.</Text>

            <InputFields
              label="Username"
              fieldName="username"
              type="text"
              placeholder="Enter your username"
              autoCapitalize="none"
              autoCorrect={false}
              control={control}
              leftIcon={UserIcon}
              disabled={isSubmitting}
              rules={{ required: "Username is required" }}
              inputProps={{ autoComplete: "username", textContentType: "username", returnKeyType: "next", onSubmitEditing: () => setFocus("password") }}
              style={styles.field}
              hideRequiredMark
            />

            <InputFields
              label="Password"
              fieldName="password"
              type={showPassword ? "text" : "password"}
              placeholder="Enter your password"
              control={control}
              leftIcon={LockIcon}
              disabled={isSubmitting}
              rules={{ required: "Password is required" }}
              inputProps={{
                returnKeyType: "go",
                onSubmitEditing: () => void submit(),
                autoCapitalize: "none",
                autoCorrect: false,
                autoComplete: "current-password",
              }}
              rightAdornment={
                <Pressable
                  onPress={() => setShowPassword((value) => !value)}
                  hitSlop={12}
                  accessibilityRole="button"
                  accessibilityLabel={showPassword ? "Hide password" : "Show password"}
                >
                  <Feather name={showPassword ? "eye-off" : "eye"} size={20} color={colors.textMuted} />
                </Pressable>
              }
              style={styles.field}
              hideRequiredMark
            />

            {error ? <View style={styles.errorBox}><Feather name="alert-circle" size={17} color={colors.dangerText} /><Text style={styles.errorText}>{error}</Text></View> : null}

            <ActionButton
              label="Sign In"
              iconRight={<Feather name="arrow-right" size={19} color={colors.white} />}
              isLoading={isSubmitting}
              onPress={() => void submit()}
              style={styles.button}
            />

            <Text style={styles.note}>Team App access is for Manager and Worker accounts. Contact your administrator if you need an invitation.</Text>
          </View>
        </View>

        <View style={[styles.footer, { paddingBottom: Math.max(insets.bottom, 16) + 12 }]}>
          <Feather name="shield-check" size={14} color={colors.textMuted} />
          <Text style={styles.footerText}>Your session is stored securely on this device</Text>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.screenBg },
  scroll: { flexGrow: 1 },
  header: { paddingHorizontal: 28, paddingBottom: 76, borderBottomLeftRadius: 36, borderBottomRightRadius: 36 },
  overscroll: { position: "absolute", left: 0, right: 0, top: -600, height: 600, backgroundColor: "#0A93D6" },
  column: { width: "100%", maxWidth: 440, alignSelf: "center" },
  logo: { width: 64, height: 64, borderRadius: 20, backgroundColor: colors.white, alignItems: "center", justifyContent: "center", boxShadow: "0px 10px 24px rgba(0, 40, 80, 0.25)" },
  title: { marginTop: 20, fontSize: 32, lineHeight: 40, fontFamily: fonts.extrabold, color: colors.white },
  subtitle: { marginTop: 2, fontSize: 14, lineHeight: 20, fontFamily: fonts.medium, color: "#D7EEFA" },
  chips: { flexDirection: "row", flexWrap: "wrap", gap: 8, marginTop: 18 },
  chip: { flexDirection: "row", alignItems: "center", gap: 6, height: 28, paddingHorizontal: 11, borderRadius: 999, backgroundColor: "rgba(255,255,255,0.18)" },
  chipText: { fontSize: 12, fontFamily: fonts.bold, color: colors.white },
  cardWrap: { marginTop: -50, paddingHorizontal: 20 },
  card: { width: "100%", maxWidth: 440, alignSelf: "center", backgroundColor: colors.white, borderRadius: 28, padding: 24, boxShadow: "0px 12px 32px rgba(15, 40, 70, 0.10)" },
  cardTitle: { fontSize: 22, lineHeight: 30, fontFamily: fonts.extrabold, color: colors.text },
  cardSubtitle: { marginTop: 3, fontSize: 13, lineHeight: 20, fontFamily: fonts.medium, color: colors.textMuted },
  field: { marginTop: 16 },
  errorBox: { marginTop: 14, flexDirection: "row", alignItems: "flex-start", gap: 8, padding: 12, borderRadius: 12, backgroundColor: "#FFF1F2" },
  errorText: { flex: 1, color: colors.dangerText, fontFamily: fonts.medium, fontSize: 12, lineHeight: 18 },
  button: { marginTop: 18, height: 54 },
  note: { marginTop: 16, textAlign: "center", fontSize: 12, lineHeight: 18, fontFamily: fonts.medium, color: colors.textMuted },
  footer: { flexGrow: 1, flexDirection: "row", alignItems: "flex-end", justifyContent: "center", gap: 6, paddingTop: 24 },
  footerText: { fontSize: 12, fontFamily: fonts.medium, color: colors.textMuted },
});
