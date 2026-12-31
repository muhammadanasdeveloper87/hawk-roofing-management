import React from "react";
import { StyleSheet, Text, View } from "react-native";
import Feather from "@expo/vector-icons/Feather";
import ActionButton from "../components/ActionButton";
import ScreenHeading from "../components/ScreenHeading";
import { useAuth } from "../context/AuthContext";
import { colors, fonts } from "../theme";

type ProfileScreenProps = { onLogout: () => Promise<void> };

export default function ProfileScreen({ onLogout }: ProfileScreenProps) {
  const { user } = useAuth();
  const [loggingOut, setLoggingOut] = React.useState(false);

  const handleLogout = async () => {
    setLoggingOut(true);
    try {
      await onLogout();
    } finally {
      setLoggingOut(false);
    }
  };

  return (
    <View style={styles.screen}>
      <View style={styles.content}>
        <ScreenHeading eyebrow="Account" title="Profile" subtitle="Your team account and app settings." icon="user" />
        <View style={styles.profileCard}>
          <View style={styles.avatar}><Text style={styles.avatarText}>{user?.name?.split(/\s+/).slice(0, 2).map((part) => part[0]).join("").toUpperCase() || "IRS"}</Text></View>
          <Text style={styles.name}>{user?.name || "Team member"}</Text>
          <Text style={styles.role}>{user?.role === "MANAGER" ? "Manager" : "Worker"}</Text>
          <View style={styles.divider} />
          <DetailRow icon="user" label="Username" value={user?.username || "—"} />
          <DetailRow icon="shield" label="Access role" value={user?.role === "MANAGER" ? "Manager" : "Worker"} />
          <DetailRow icon="smartphone" label="App" value="IRS Team App" />
        </View>
        <View style={styles.securityCard}>
          <View style={styles.securityIcon}><Feather name="lock" size={17} color="#247C4C" /></View>
          <View style={styles.securityCopy}><Text style={styles.securityTitle}>Secure session</Text><Text style={styles.securityText}>Your refresh token is stored in the device's secure storage and rotated by the IRS API.</Text></View>
        </View>
        <ActionButton label="Sign Out" variant="danger" icon={<Feather name="log-out" size={17} color={colors.dangerText} />} onPress={() => void handleLogout()} isLoading={loggingOut} style={styles.logout} />
        <Text style={styles.version}>IRS Team App · Staff workspace</Text>
      </View>
    </View>
  );
}

function DetailRow({ icon, label, value }: { icon: React.ComponentProps<typeof Feather>["name"]; label: string; value: string }) {
  return (
    <View style={styles.detailRow}>
      <View style={styles.detailIcon}><Feather name={icon} size={15} color={colors.textMuted} /></View>
      <Text style={styles.detailLabel}>{label}</Text>
      <Text numberOfLines={1} style={styles.detailValue}>{value}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.screenBg },
  content: { flex: 1, padding: 20, gap: 18 },
  profileCard: { alignItems: "center", padding: 22, borderRadius: 20, backgroundColor: colors.white, borderWidth: 1, borderColor: colors.border },
  avatar: { width: 72, height: 72, borderRadius: 24, backgroundColor: colors.brandDark, alignItems: "center", justifyContent: "center" },
  avatarText: { color: colors.white, fontSize: 22, fontFamily: fonts.extrabold },
  name: { marginTop: 13, color: colors.text, fontSize: 19, fontFamily: fonts.extrabold },
  role: { marginTop: 4, color: colors.brandDark, fontSize: 11, fontFamily: fonts.bold, backgroundColor: "#EAF5FB", paddingHorizontal: 11, paddingVertical: 5, borderRadius: 99, overflow: "hidden" },
  divider: { width: "100%", height: 1, backgroundColor: "#EEF2F6", marginVertical: 16 },
  detailRow: { width: "100%", flexDirection: "row", alignItems: "center", gap: 10, paddingVertical: 8 },
  detailIcon: { width: 28, height: 28, borderRadius: 9, backgroundColor: "#F2F6F9", alignItems: "center", justifyContent: "center" },
  detailLabel: { flex: 1, color: colors.textMuted, fontSize: 11, fontFamily: fonts.medium },
  detailValue: { maxWidth: "52%", color: colors.text, fontSize: 11, fontFamily: fonts.bold, textAlign: "right" },
  securityCard: { flexDirection: "row", alignItems: "flex-start", gap: 11, padding: 15, borderRadius: 16, backgroundColor: "#ECF8F0", borderWidth: 1, borderColor: "#CDEBD8" },
  securityIcon: { width: 32, height: 32, borderRadius: 10, backgroundColor: "#D9F1E1", alignItems: "center", justifyContent: "center" },
  securityCopy: { flex: 1 },
  securityTitle: { color: "#225D3D", fontSize: 12, fontFamily: fonts.extrabold },
  securityText: { marginTop: 4, color: "#47715A", fontSize: 11, lineHeight: 17, fontFamily: fonts.medium },
  logout: { minHeight: 50, borderRadius: 14 },
  version: { marginTop: "auto", textAlign: "center", color: colors.placeholder, fontSize: 10, fontFamily: fonts.medium },
});
