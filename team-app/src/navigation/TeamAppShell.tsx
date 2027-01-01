import React, { useEffect, useMemo, useState } from "react";
import { Alert, BackHandler, Modal, Pressable, StyleSheet, Text, View } from "react-native";
import { SafeAreaView, useSafeAreaInsets } from "react-native-safe-area-context";
import { StatusBar } from "expo-status-bar";
import Feather from "@expo/vector-icons/Feather";
import DashboardScreen from "../screens/DashboardScreen";
import JobsScreen from "../screens/JobsScreen";
import ProfileScreen from "../screens/ProfileScreen";
import JobDetailScreen from "../screens/JobDetailScreen";
import { useAuth } from "../context/AuthContext";
import { colors, fonts } from "../theme";
import { DashboardTrade } from "../services/team-data";

type TabKey = "home" | "jobs" | "alerts" | "profile";
type NavItemKey = TabKey | "create";
type NavItem = { key: NavItemKey; label: string; icon: React.ComponentProps<typeof Feather>["name"] };

const workerTabs: NavItem[] = [
  { key: "home", label: "Home", icon: "home" },
  { key: "jobs", label: "Jobs", icon: "clipboard" },
  { key: "alerts", label: "Alerts", icon: "bell" },
  { key: "profile", label: "Profile", icon: "user" },
];

const hvacTabs: NavItem[] = [
  { key: "home", label: "Home", icon: "home" },
  { key: "jobs", label: "Jobs", icon: "clipboard" },
  { key: "create", label: "Create", icon: "plus" },
  { key: "alerts", label: "Alerts", icon: "bell" },
  { key: "profile", label: "Profile", icon: "user" },
];

const createOptions = [
  { title: "Leak", detail: "Create a new leak report" },
  { title: "Roofing PM", detail: "Start a roof inspection" },
  { title: "HVAC PM", detail: "Start an HVAC maintenance visit" },
  { title: "Custom Assignment", detail: "Manager-only field task", managerOnly: true },
];

export default function TeamAppShell() {
  const [activeTab, setActiveTab] = useState<TabKey>("home");
  const [selectedJobReference, setSelectedJobReference] = useState<string | null>(null);
  const [createMenuVisible, setCreateMenuVisible] = useState(false);
  const [dashboardTrade, setDashboardTrade] = useState<DashboardTrade>("ROOFING");
  const { logout, user } = useAuth();
  const insets = useSafeAreaInsets();
  const isManager = user?.role === "MANAGER";
  const tabs = useMemo(() => dashboardTrade === "HVAC" ? hvacTabs : workerTabs, [dashboardTrade]);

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

  const openCreateOption = (title: string) => {
    setCreateMenuVisible(false);
    Alert.alert(
      `${title} is coming in its implementation phase`,
      "The dashboard Create menu is connected. The matching creation workflow will be added in the Leak and PM phases.",
    );
  };

  const shellBackground = activeTab === "home" && !selectedJobReference ? "#0A92D6" : colors.screenBg;

  return (
    <SafeAreaView edges={["top"]} style={[styles.safeArea, { backgroundColor: shellBackground }]}>
      <StatusBar style={activeTab === "home" && !selectedJobReference ? "light" : "dark"} />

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
            {activeTab === "home" ? (
              <DashboardScreen
                onOpenJobs={() => setActiveTab("jobs")}
                onOpenAlerts={() => setActiveTab("alerts")}
                onOpenJob={openJob}
                trade={dashboardTrade}
                onTradeChange={setDashboardTrade}
              />
            ) : null}
            {activeTab === "jobs" ? <JobsScreen onOpenJob={openJob} /> : null}
            {activeTab === "alerts" ? <AlertsPlaceholder /> : null}
            {activeTab === "profile" ? <ProfileScreen onLogout={logout} /> : null}
          </>
        )}
      </View>

      {!selectedJobReference ? (
        <View pointerEvents="box-none" style={styles.tabBarDock}>
          <View style={styles.tabBar}>
            {tabs.map((tab) => {
              const active = activeTab === tab.key;
              const isCreate = tab.key === "create";
              return (
                <Pressable
                  key={tab.key}
                  onPress={() => isCreate ? setCreateMenuVisible(true) : setActiveTab(tab.key as TabKey)}
                  accessibilityRole="tab"
                  accessibilityState={{ selected: active }}
                  accessibilityLabel={isCreate ? "Create a job" : `${tab.label} tab`}
                  style={[
                    styles.tab,
                    tab.key === "home" && styles.homeTab,
                    isCreate && styles.createTab,
                  ]}
                >
                  {isCreate ? (
                    <View style={styles.createTabIcon}>
                      <Feather name="plus" size={24} color={colors.white} />
                    </View>
                  ) : (
                    <View style={[
                      styles.tabIcon,
                      tab.key === "home" && styles.homeTabIcon,
                      active && styles.tabIconActive,
                    ]}>
                      <Feather name={tab.icon} size={tab.key === "home" ? 20 : 22} color={active ? colors.white : "#A9B8C4"} />
                    </View>
                  )}
                </Pressable>
              );
            })}
          </View>
        </View>
      ) : null}

      <Modal transparent animationType="slide" visible={createMenuVisible} onRequestClose={() => setCreateMenuVisible(false)}>
        <Pressable style={styles.modalBackdrop} onPress={() => setCreateMenuVisible(false)}>
          <Pressable style={[styles.createSheet, { paddingBottom: Math.max(insets.bottom, 20) }]} onPress={() => undefined}>
            <View style={styles.sheetHandle} />
            <View style={styles.sheetHeader}>
              <View style={{ flex: 1 }}>
                <Text style={styles.sheetTitle}>Create new work</Text>
                <Text style={styles.sheetSubtitle}>Choose the type of job you need to create.</Text>
              </View>
              <Pressable onPress={() => setCreateMenuVisible(false)} accessibilityLabel="Close create menu" style={styles.closeButton}>
                <Feather name="x" size={19} color="#536575" />
              </Pressable>
            </View>
            {createOptions.filter((option) => !option.managerOnly || isManager).map((option) => (
              <Pressable key={option.title} onPress={() => openCreateOption(option.title)} style={({ pressed }) => [styles.createOption, pressed && styles.optionPressed]}>
                <View style={styles.createOptionIcon}>
                  <Feather name={option.title === "Leak" ? "droplet" : option.title === "Roofing PM" ? "home" : option.title === "HVAC PM" ? "wind" : "clipboard"} size={18} color="#0C83BD" />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.createOptionTitle}>{option.title}</Text>
                  <Text style={styles.createOptionDetail}>{option.detail}</Text>
                </View>
                <Feather name="chevron-right" size={17} color="#8A9AA8" />
              </Pressable>
            ))}
          </Pressable>
        </Pressable>
      </Modal>
    </SafeAreaView>
  );
}

function AlertsPlaceholder() {
  return (
    <View style={styles.placeholderScreen}>
      <View style={styles.placeholderIcon}><Feather name="bell" size={24} color="#0B82BD" /></View>
      <Text style={styles.placeholderTitle}>Alerts</Text>
      <Text style={styles.placeholderText}>The notification centre and live updates are scheduled for Phase 10.</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1 },
  body: { flex: 1, backgroundColor: colors.screenBg },
  // Figma dock: 390px canvas, 20px side margins, 350x68 dark capsule,
  // centered vertically inside a 120px bottom navigation region.
  tabBarDock: {
    position: "absolute",
    left: 0,
    right: 0,
    bottom: 0,
    height: 120,
    paddingHorizontal: 20,
    paddingTop: 28,
    paddingBottom: 24,
    backgroundColor: "transparent",
    zIndex: 20,
  },
  tabBar: {
    height: 68,
    width: "100%",
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 12,
    backgroundColor: "#141F2B",
    borderRadius: 34,
    boxShadow: "0px 8px 20px rgba(15, 32, 45, 0.22)",
    elevation: 10,
  },
  tab: { width: 44, height: 44, alignItems: "center", justifyContent: "center" },
  homeTab: { width: 50 },
  createTab: { width: 54, height: 54 },
  tabIcon: { width: 44, height: 44, borderRadius: 22, alignItems: "center", justifyContent: "center", overflow: "hidden" },
  homeTabIcon: { width: 44, height: 44, borderRadius: 22 },
  tabIconActive: { backgroundColor: "#007DBB" },
  createTabIcon: { width: 50, height: 50, borderRadius: 25, backgroundColor: "#007DBB", alignItems: "center", justifyContent: "center", boxShadow: "0px 5px 12px rgba(0, 105, 160, 0.28)", elevation: 5 },
  placeholderScreen: { flex: 1, alignItems: "center", justifyContent: "center", padding: 28, backgroundColor: colors.screenBg },
  placeholderIcon: { width: 58, height: 58, borderRadius: 19, backgroundColor: "#E8F5FC", alignItems: "center", justifyContent: "center", marginBottom: 14 },
  placeholderTitle: { color: colors.text, fontSize: 20, fontFamily: fonts.extrabold },
  placeholderText: { maxWidth: 270, marginTop: 7, textAlign: "center", color: colors.textMuted, fontSize: 12, lineHeight: 18, fontFamily: fonts.medium },
  modalBackdrop: { flex: 1, backgroundColor: "rgba(12, 27, 39, 0.40)", justifyContent: "flex-end" },
  createSheet: { backgroundColor: colors.white, borderTopLeftRadius: 26, borderTopRightRadius: 26, paddingHorizontal: 20, paddingTop: 11, gap: 9 },
  sheetHandle: { width: 42, height: 5, borderRadius: 99, backgroundColor: "#D9E1E8", alignSelf: "center", marginBottom: 5 },
  sheetHeader: { flexDirection: "row", alignItems: "center", gap: 10, paddingBottom: 8 },
  sheetTitle: { color: "#1A2C3A", fontSize: 19, fontFamily: fonts.extrabold },
  sheetSubtitle: { color: "#7B8B99", fontSize: 11, marginTop: 3, fontFamily: fonts.medium },
  closeButton: { width: 34, height: 34, borderRadius: 11, backgroundColor: "#F2F6F8", alignItems: "center", justifyContent: "center" },
  createOption: { minHeight: 65, flexDirection: "row", alignItems: "center", gap: 12, paddingHorizontal: 12, borderWidth: 1, borderColor: "#E8EEF3", borderRadius: 15, backgroundColor: "#FFFFFF" },
  createOptionIcon: { width: 39, height: 39, borderRadius: 12, alignItems: "center", justifyContent: "center", backgroundColor: "#EAF5FB" },
  createOptionTitle: { color: "#253A49", fontSize: 13, fontFamily: fonts.bold },
  createOptionDetail: { color: "#83919D", fontSize: 10, marginTop: 3, fontFamily: fonts.medium },
  optionPressed: { opacity: 0.78 },
});
