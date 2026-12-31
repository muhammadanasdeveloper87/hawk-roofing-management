import React, { useEffect, useState } from "react";
import { BackHandler, Pressable, StyleSheet, Text, View } from "react-native";
import { SafeAreaView, useSafeAreaInsets } from "react-native-safe-area-context";
import Feather from "@expo/vector-icons/Feather";
import DashboardScreen from "../screens/DashboardScreen";
import JobsScreen from "../screens/JobsScreen";
import SitesScreen from "../screens/SitesScreen";
import ProfileScreen from "../screens/ProfileScreen";
import JobDetailScreen from "../screens/JobDetailScreen";
import { useAuth } from "../context/AuthContext";
import { colors, fonts } from "../theme";

type TabKey = "home" | "jobs" | "sites" | "profile";
const tabs: Array<{ key: TabKey; label: string; icon: React.ComponentProps<typeof Feather>["name"] }> = [
  { key: "home", label: "Home", icon: "home" },
  { key: "jobs", label: "Jobs", icon: "clipboard" },
  { key: "sites", label: "Sites", icon: "map-pin" },
  { key: "profile", label: "Profile", icon: "user" },
];

export default function TeamAppShell() {
  const [activeTab, setActiveTab] = useState<TabKey>("home");
  const [selectedJobReference, setSelectedJobReference] = useState<string | null>(null);
  const { logout } = useAuth();
  const insets = useSafeAreaInsets();

  useEffect(() => {
    if (!selectedJobReference) return;
    const subscription = BackHandler.addEventListener("hardwareBackPress", () => {
      setActiveTab("jobs");
      setSelectedJobReference(null);
      return true;
    });
    return () => subscription.remove();
  }, [selectedJobReference]);

  const openJob = (reference: string) => setSelectedJobReference(reference);

  return (
    <SafeAreaView edges={["top"]} style={styles.safeArea}>
      <View style={styles.topBar}>
        <View style={styles.brandMark}><Feather name="home" size={17} color={colors.white} /></View>
        <View style={styles.brandCopy}><Text style={styles.brandTitle}>IRS TEAM</Text><Text style={styles.brandSub}>FIELD OPERATIONS</Text></View>
        <View style={styles.secureMark}><Feather name="shield-check" size={15} color={colors.brandDark} /><Text style={styles.secureText}>Secure</Text></View>
      </View>

      <View style={styles.body}>
        {selectedJobReference ? (
          <JobDetailScreen
            reference={selectedJobReference}
            onBack={() => {
              setActiveTab("jobs");
              setSelectedJobReference(null);
            }}
          />
        ) : (
          <>
            {activeTab === "home" ? <DashboardScreen onOpenJobs={() => setActiveTab("jobs")} onOpenSites={() => setActiveTab("sites")} onOpenJob={openJob} /> : null}
            {activeTab === "jobs" ? <JobsScreen onOpenJob={openJob} /> : null}
            {activeTab === "sites" ? <SitesScreen /> : null}
            {activeTab === "profile" ? <ProfileScreen onLogout={logout} /> : null}
          </>
        )}
      </View>

      {!selectedJobReference ? <View style={[styles.tabBar, { paddingBottom: Math.max(insets.bottom, 8) }]}>
        {tabs.map((tab) => {
          const active = activeTab === tab.key;
          return (
            <Pressable
              key={tab.key}
              onPress={() => setActiveTab(tab.key)}
              accessibilityRole="tab"
              accessibilityState={{ selected: active }}
              accessibilityLabel={`${tab.label} tab`}
              style={styles.tab}
            >
              <View style={[styles.tabIcon, active && styles.tabIconActive]}><Feather name={tab.icon} size={18} color={active ? colors.brandDark : colors.textMuted} /></View>
              <Text style={[styles.tabLabel, active && styles.tabLabelActive]}>{tab.label}</Text>
            </Pressable>
          );
        })}
      </View> : null}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: colors.white },
  topBar: { height: 62, paddingHorizontal: 20, flexDirection: "row", alignItems: "center", gap: 10, borderBottomWidth: 1, borderBottomColor: colors.border, backgroundColor: colors.white },
  brandMark: { width: 36, height: 36, borderRadius: 12, backgroundColor: colors.brandDark, alignItems: "center", justifyContent: "center" },
  brandCopy: { flex: 1 },
  brandTitle: { color: colors.text, fontSize: 12, letterSpacing: 1.1, fontFamily: fonts.extrabold },
  brandSub: { marginTop: 2, color: colors.textMuted, fontSize: 8, letterSpacing: 1.1, fontFamily: fonts.bold },
  secureMark: { flexDirection: "row", alignItems: "center", gap: 5, backgroundColor: "#EAF8EF", borderRadius: 99, paddingHorizontal: 9, paddingVertical: 6 },
  secureText: { color: "#26764A", fontSize: 10, fontFamily: fonts.bold },
  body: { flex: 1, backgroundColor: colors.screenBg },
  tabBar: { flexDirection: "row", alignItems: "center", justifyContent: "space-around", paddingTop: 8, backgroundColor: colors.white, borderTopWidth: 1, borderTopColor: colors.border },
  tab: { flex: 1, minHeight: 52, alignItems: "center", justifyContent: "center", gap: 3 },
  tabIcon: { width: 36, height: 28, borderRadius: 10, alignItems: "center", justifyContent: "center" },
  tabIconActive: { backgroundColor: "#E8F5FC" },
  tabLabel: { color: colors.textMuted, fontSize: 9, fontFamily: fonts.medium },
  tabLabelActive: { color: colors.brandDark, fontFamily: fonts.extrabold },
});
