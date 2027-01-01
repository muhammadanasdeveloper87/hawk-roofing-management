import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
  Image,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import Feather from "@expo/vector-icons/Feather";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import AppLoading from "../components/AppLoading";
import { useAuth } from "../context/AuthContext";
import {
  DashboardTrade,
  getHomeSummary,
  TeamHomeActivity,
  TeamHomeSummary,
} from "../services/team-data";
import { colors, fonts } from "../theme";

type DashboardScreenProps = {
  onOpenJobs: () => void;
  onOpenAlerts: () => void;
  onOpenJob: (reference: string) => void;
  trade: DashboardTrade;
  onTradeChange: (trade: DashboardTrade) => void;
};

type DashboardStat = {
  key: string;
  label: string;
  value: number;
  icon: "fire-fill" | React.ComponentProps<typeof Feather>["name"];
  tone: "blue" | "amber" | "green" | "violet";
};

const tradeOptions: Array<{ value: DashboardTrade; label: string; icon: React.ComponentProps<typeof Feather>["name"] }> = [
  { value: "ROOFING", label: "Roofing", icon: "user" },
  { value: "HVAC", label: "HVAC", icon: "users" },
];

export default function DashboardScreen({ onOpenJobs, onOpenAlerts, onOpenJob, trade, onTradeChange }: DashboardScreenProps) {
  const { user } = useAuth();
  const insets = useSafeAreaInsets();
  const [summary, setSummary] = useState<TeamHomeSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [tradeLoading, setTradeLoading] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");

  const load = useCallback(async (refresh = false) => {
    if (refresh) setRefreshing(true);
    else setTradeLoading(true);
    setError("");
    try {
      const response = await getHomeSummary(trade);
      setSummary(response);
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : "Unable to load your dashboard.");
    } finally {
      setLoading(false);
      setTradeLoading(false);
      setRefreshing(false);
    }
  }, [trade]);

  useEffect(() => {
    void load();
  }, [load]);

  const isManager = user?.role === "MANAGER";
  const displayName = user?.name?.trim() || (isManager ? "Manager" : "Team member");
  const initials = displayName.split(/\s+/).filter(Boolean).slice(0, 2).map((part) => part[0]).join("").toUpperCase();

  const currentSummary = summary?.trade === trade ? summary : null;

  const stats = useMemo<DashboardStat[]>(() => {
    if (isManager) {
      const counts = currentSummary && currentSummary.role === "MANAGER"
        ? currentSummary.counts
        : { allJobs: 0, inProgress: 0, needsApproval: 0 };
      return [
        { key: "allJobs", label: "All Jobs", value: counts.allJobs, icon: "clipboard", tone: "blue" },
        { key: "inProgress", label: "In Progress", value: counts.inProgress, icon: "clock", tone: "amber" },
        { key: "needsApproval", label: "Needs Approval", value: counts.needsApproval, icon: "alert-circle", tone: "violet" },
      ];
    }

    const counts = currentSummary && currentSummary.role === "WORKER"
      ? currentSummary.counts
      : { toDo: 0, inProgress: 0, done: 0, totalAssignments: 0 };
    return [
      { key: "toDo", label: "To Do", value: counts.toDo, icon: "fire-fill", tone: "blue" },
      { key: "inProgress", label: "In Progress", value: counts.inProgress, icon: "clock", tone: "amber" },
      { key: "done", label: "Done", value: counts.done, icon: "users", tone: "green" },
    ];
  }, [currentSummary, isManager]);

  const progress = useMemo(() => {
    if (isManager) {
      const counts = currentSummary && currentSummary.role === "MANAGER" ? currentSummary.counts : null;
      return { current: counts?.inProgress ?? 0, total: counts?.allJobs ?? 0 };
    }
    const counts = currentSummary && currentSummary.role === "WORKER" ? currentSummary.counts : null;
    return {
      current: counts?.inProgress ?? 0,
      total: counts?.totalAssignments ?? 0,
    };
  }, [currentSummary, isManager]);

  const progressRatio = progress.total > 0 ? Math.min(1, progress.current / progress.total) : 0;
  const recentActivity = currentSummary?.recentActivity ?? [];

  if (loading) return <AppLoading message="Preparing your workspace…" />;

  return (
    <View style={styles.screen}>
      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.scrollContent}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => void load(true)}
            tintColor="#FFFFFF"
            colors={[colors.brandDark]}
            progressBackgroundColor="#FFFFFF"
          />
        }
        showsVerticalScrollIndicator={false}
      >
        <LinearGradient
          colors={["#0A92D6", "#0680C0", "#0270AD"]}
          start={{ x: 0, y: 0 }}
          end={{ x: 0, y: 1 }}
          style={[styles.hero, { height: Math.max(190, 262 - insets.top) }]}
        >
          <View style={styles.profileRow}>
            <View style={styles.identity}>
              <View style={styles.avatar}>
                <Text style={styles.avatarText}>{initials || "T"}</Text>
              </View>
              <View style={styles.greetingCopy}>
                <Text style={styles.greeting}>Welcome Back !</Text>
                <Text numberOfLines={1} style={styles.userName}>{displayName}</Text>
              </View>
            </View>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Open alerts"
              onPress={onOpenAlerts}
              style={({ pressed }) => [styles.notificationButton, pressed && styles.pressed]}
            >
              <Feather name="bell" size={21} color="#FFFFFF" />
              <View style={styles.notificationBadge} />
            </Pressable>
          </View>

          <View style={styles.tradeSelector} accessibilityRole="tablist">
            {tradeOptions.map((option) => {
              const active = trade === option.value;
              return (
                <Pressable
                  key={option.value}
                  accessibilityRole="tab"
                  accessibilityState={{ selected: active }}
                  onPress={() => onTradeChange(option.value)}
                  style={[styles.tradeTab, active && styles.tradeTabActive]}
                >
                  <Feather name={option.icon} size={15} color={active ? colors.brandDark : "#E7F5FC"} />
                  <Text style={[styles.tradeTabText, active && styles.tradeTabTextActive]}>{option.label}</Text>
                </Pressable>
              );
            })}
          </View>
        </LinearGradient>

        <View style={styles.content}>
          <View style={[styles.summaryCard, tradeLoading && styles.loadingCard]}>
            <View style={styles.summaryTitleBlock}>
              <Text style={styles.sectionTitle}>{isManager ? "Team Work Summary" : "My Work Summary"}</Text>
              <Text style={styles.sectionSubtitle}>Today’s jobs & team activity</Text>
            </View>
            <View style={styles.statsRow}>
              {stats.map((stat) => <StatCard key={stat.key} stat={stat} />)}
            </View>
          </View>

          <View style={styles.progressCard}>
            <View style={styles.progressTopRow}>
              <View style={styles.progressCopy}>
                <Text style={styles.progressTitle}>Today’s progress</Text>
                <Text style={styles.progressSubtitle}>{progress.current} of {progress.total} {isManager ? "jobs" : "assignments"} moving</Text>
              </View>
              <View style={styles.livePill}>
                <Feather name="check" size={12} color="#1BA66B" />
                <Text style={styles.liveText}>On track</Text>
              </View>
            </View>
            <View style={styles.progressTrack}>
              <View style={[styles.progressFill, { width: `${progressRatio * 100}%` }]} />
            </View>
          </View>

          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>Recent activity</Text>
            <Pressable onPress={onOpenJobs} accessibilityRole="button" style={({ pressed }) => pressed && styles.pressed}>
              <Text style={styles.seeAll}>See all</Text>
            </Pressable>
          </View>

          {error ? <ErrorBanner message={error} onRetry={() => void load()} /> : null}
          {tradeLoading ? <View style={styles.tradeLoading}><Text style={styles.tradeLoadingText}>Updating {trade === "ROOFING" ? "Roofing" : "HVAC"} activity…</Text></View> : null}
          {recentActivity.length ? (
            recentActivity.slice(0, 6).map((activity) => (
              <ActivityCard key={activity.id} activity={activity} onPress={() => onOpenJob(activity.reference)} />
            ))
          ) : (
            <View style={styles.emptyState}>
              <View style={styles.emptyIcon}><Feather name="activity" size={21} color="#6F8BA0" /></View>
              <Text style={styles.emptyTitle}>No recent activity</Text>
              <Text style={styles.emptyText}>Updates for jobs you can access will appear here.</Text>
            </View>
          )}
        </View>
      </ScrollView>
    </View>
  );
}

function StatCard({ stat }: { stat: DashboardStat }) {
  const tones = {
    blue: { background: "#E4F2FB", icon: "#1488B8", text: "#087FB5" },
    amber: { background: "#FFF1D6", icon: "#D99A2B", text: "#E5A12E" },
    green: { background: "#DAF5E7", icon: "#18A36A", text: "#16A36B" },
    violet: { background: "#F1ECFC", icon: "#7960B7", text: "#66509A" },
  };
  const tone = tones[stat.tone];
  const numericValue = typeof stat.value === "number" && Number.isFinite(stat.value)
    ? Math.max(0, stat.value)
    : 0;
  return (
    <View style={[styles.statCard, { backgroundColor: tone.background }]}>
      <View style={styles.statLabelRow}>
        {stat.icon === "fire-fill" ? (
          <Image source={require("../../assets/todo-figma-icon.png")} style={styles.statIcon} resizeMode="stretch" />
        ) : stat.icon === "clock" ? (
          <Image source={require("../../assets/progress-figma-icon.png")} style={styles.statIcon} resizeMode="stretch" />
        ) : stat.icon === "users" ? (
          <Image source={require("../../assets/done-figma-icon.png")} style={styles.statIcon} resizeMode="stretch" />
        ) : (
          <Feather name={stat.icon} size={14} color={tone.icon} />
        )}
        <Text numberOfLines={1} style={[styles.statLabel, { color: tone.text }]}>{stat.label}</Text>
      </View>
      <Text style={[styles.statValue, { color: tone.text }]}>{numericValue.toLocaleString()}</Text>
    </View>
  );
}

function ActivityCard({ activity, onPress }: { activity: TeamHomeActivity; onPress: () => void }) {
  const action = activityTitle(activity);
  const location = [activity.buildingName || activity.projectName, activity.sectionName].filter(Boolean).join(" · ");
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={`${activity.reference}, ${action}, ${location}, by ${activity.author}`}
      style={({ pressed }) => [styles.activityCard, pressed && styles.pressed]}
    >
      <View style={styles.activityPhoto}>
        <Feather name={activity.eventType.toLowerCase().includes("photo") ? "image" : activity.eventType === "STATUS_CHANGED" ? "refresh-cw" : "clipboard"} size={27} color="#0C89B9" />
      </View>
      <View style={styles.activityBody}>
        <View style={styles.activityTitleRow}>
          <Text numberOfLines={2} style={styles.activityTitle}>{activity.reference} {action}</Text>
          <Feather name="chevron-right" size={16} color="#95A6B5" />
        </View>
        <Text numberOfLines={1} style={styles.activityMeta}>{location || activity.type} · {relativeTime(activity.timestamp)}</Text>
        <View style={styles.activityTags}>
          <View style={styles.activityTag}><Text numberOfLines={1} style={styles.activityTagText}>{activity.type}</Text></View>
          <View style={styles.activityTag}><Text numberOfLines={1} style={styles.activityTagText}>{activity.author}</Text></View>
        </View>
      </View>
    </Pressable>
  );
}

function activityTitle(activity: TeamHomeActivity) {
  if (activity.eventType === "STATUS_CHANGED") {
    const match = activity.text.match(/\bto\s+(New|In Progress|Needs Approval|Completed)\b/i);
    if (match) return `moved to ${match[1]}`;
  }
  if (activity.eventType === "CREATED") return "was created";
  if (activity.eventType === "ASSIGNED") return "assignment updated";
  const clean = activity.text.replace(/^\s+|\s+$/g, "");
  return clean.length > 52 ? `${clean.slice(0, 49)}…` : clean;
}

function relativeTime(timestamp: string) {
  const date = new Date(timestamp);
  if (!Number.isFinite(date.getTime())) return "recently";
  const minutes = Math.max(0, Math.floor((Date.now() - date.getTime()) / 60_000));
  if (minutes < 1) return "just now";
  if (minutes < 60) return `${minutes} min ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours} hr ago`;
  const days = Math.floor(hours / 24);
  if (days < 7) return `${days} day${days === 1 ? "" : "s"} ago`;
  return date.toLocaleDateString(undefined, { month: "short", day: "numeric" });
}

function ErrorBanner({ message, onRetry }: { message: string; onRetry: () => void }) {
  return (
    <View style={styles.errorBanner}>
      <Feather name="wifi-off" size={16} color={colors.dangerText} />
      <Text style={styles.errorText}>{message}</Text>
      <Pressable onPress={onRetry} accessibilityRole="button"><Text style={styles.retryText}>Retry</Text></Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: "#F2F6FA" },
  scroll: { flex: 1 },
  // The floating Figma bottom dock overlays the scroll view. Keep enough
  // trailing space so the final activity item can scroll completely above it.
  scrollContent: { paddingBottom: 144 },
  hero: { paddingHorizontal: 20, paddingTop: 5, borderBottomLeftRadius: 40, borderBottomRightRadius: 40, overflow: "hidden" },
  profileRow: { height: 48, flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  identity: { flexDirection: "row", alignItems: "center", gap: 12, flex: 1 },
  avatar: { width: 48, height: 48, borderRadius: 24, backgroundColor: "#FFFFFF", alignItems: "center", justifyContent: "center", borderWidth: 1, borderColor: "#D9F0FC", boxShadow: "0px 2px 6px rgba(0,56,86,0.12)" },
  avatarText: { color: "#0876B2", fontSize: 15, fontFamily: fonts.extrabold },
  greetingCopy: { flex: 1, gap: 1 },
  greeting: { color: "#D7EFFB", fontSize: 11, lineHeight: 15, fontFamily: fonts.medium },
  userName: { color: colors.white, fontSize: 17, lineHeight: 22, fontFamily: fonts.extrabold },
  notificationButton: { width: 46, height: 46, borderRadius: 23, backgroundColor: "rgba(255,255,255,0.18)", alignItems: "center", justifyContent: "center", marginLeft: 12 },
  notificationBadge: { position: "absolute", width: 8, height: 8, top: 9, right: 9, borderRadius: 4, backgroundColor: "#F04455", borderWidth: 1, borderColor: "#FFFFFF" },
  tradeSelector: { height: 46, marginTop: 25, borderRadius: 23, padding: 3, flexDirection: "row", backgroundColor: "rgba(255,255,255,0.20)", borderWidth: 1, borderColor: "rgba(255,255,255,0.16)" },
  tradeTab: { flex: 1, borderRadius: 20, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 7 },
  tradeTabActive: { backgroundColor: colors.white },
  tradeTabText: { color: "#E7F5FC", fontSize: 13, fontFamily: fonts.semibold },
  tradeTabTextActive: { color: colors.brandDark, fontFamily: fonts.extrabold },
  content: { marginTop: -66, paddingHorizontal: 20, gap: 14, paddingBottom: 6 },
  summaryCard: { minHeight: 168, backgroundColor: colors.white, borderRadius: 24, padding: 16, gap: 14, borderWidth: 0, boxShadow: "0px 8px 22px rgba(18, 64, 91, 0.08)" },
  loadingCard: { opacity: 0.82 },
  summaryTitleBlock: { gap: 2, paddingHorizontal: 0 },
  sectionTitle: { color: "#172A38", fontSize: 16, lineHeight: 21, fontFamily: fonts.extrabold },
  sectionSubtitle: { color: "#81909E", fontSize: 11, lineHeight: 16, fontFamily: fonts.medium },
  statsRow: { flexDirection: "row", gap: 10 },
  statCard: { flex: 1, minWidth: 0, height: 83, borderRadius: 18, paddingHorizontal: 11, paddingVertical: 9, justifyContent: "space-between" },
  statLabelRow: { flexDirection: "row", alignItems: "center", gap: 5, minHeight: 18 },
  statIcon: { width: 15, height: 15 },
  statLabel: { flexShrink: 1, color: "#677887", fontSize: 10, lineHeight: 12, fontFamily: fonts.semibold },
  statValue: { fontSize: 28, lineHeight: 32, fontFamily: fonts.extrabold, paddingLeft: 1 },
  progressCard: { minHeight: 84, borderRadius: 22, paddingHorizontal: 16, paddingVertical: 13, backgroundColor: colors.white, borderWidth: 0, gap: 14, boxShadow: "0px 6px 18px rgba(18,64,91,0.06)" },
  progressTopRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 12 },
  progressCopy: { flex: 1, gap: 2 },
  progressTitle: { color: "#263746", fontSize: 14, lineHeight: 18, fontFamily: fonts.extrabold },
  progressSubtitle: { color: "#81909E", fontSize: 11, lineHeight: 14, fontFamily: fonts.medium },
  livePill: { flexDirection: "row", alignItems: "center", gap: 5, borderRadius: 99, paddingHorizontal: 10, paddingVertical: 5, backgroundColor: "#D9F7EA" },

  liveText: { color: "#168E5B", fontSize: 10, lineHeight: 13, fontFamily: fonts.bold },
  progressTrack: { height: 6, borderRadius: 99, backgroundColor: "#E8EDF4", overflow: "hidden" },
  progressFill: { height: 6, borderRadius: 99, backgroundColor: "#0483C1" },
  sectionHeader: { height: 27, flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingHorizontal: 2, paddingTop: 2 },
  seeAll: { color: "#0A83BE", fontSize: 11, fontFamily: fonts.bold },
  activityCard: { minHeight: 99, borderRadius: 14, backgroundColor: colors.white, borderWidth: 0, flexDirection: "row", alignItems: "center", paddingVertical: 10, paddingHorizontal: 8, gap: 24, boxShadow: "0px 3px 10px rgba(18,64,91,0.035)" },
  activityPhoto: { width: 89, height: 78, borderRadius: 12, backgroundColor: "#D3EDF9", alignItems: "center", justifyContent: "center" },
  activityBody: { flex: 1, minWidth: 0, gap: 5 },
  activityTitleRow: { flexDirection: "row", alignItems: "center", gap: 4 },
  activityTitle: { flex: 1, color: "#263746", fontSize: 12, lineHeight: 16, fontFamily: fonts.bold },
  activityMeta: { color: "#80909E", fontSize: 10, lineHeight: 13, fontFamily: fonts.medium },
  activityTags: { flexDirection: "row", flexWrap: "wrap", gap: 5 },
  activityTag: { maxWidth: "58%", backgroundColor: "#FFFFFF", borderWidth: 1, borderColor: "#1689B8", borderRadius: 10, paddingHorizontal: 6, paddingVertical: 2 },
  activityTagText: { color: "#267B9E", fontSize: 8, lineHeight: 10, fontFamily: fonts.medium },
  emptyState: { minHeight: 150, borderRadius: 16, alignItems: "center", justifyContent: "center", backgroundColor: colors.white, borderWidth: 1, borderColor: "#E8EEF3", paddingHorizontal: 24, gap: 7 },
  emptyIcon: { width: 42, height: 42, borderRadius: 14, backgroundColor: "#EFF5F8", alignItems: "center", justifyContent: "center" },
  emptyTitle: { color: "#334757", fontSize: 13, fontFamily: fonts.bold },
  emptyText: { color: "#8493A0", fontSize: 10, lineHeight: 15, fontFamily: fonts.medium, textAlign: "center" },
  errorBanner: { flexDirection: "row", alignItems: "center", gap: 8, padding: 11, borderRadius: 12, backgroundColor: "#FFF1F2" },
  errorText: { flex: 1, color: colors.dangerText, fontSize: 10, lineHeight: 14, fontFamily: fonts.medium },
  retryText: { color: colors.brandDark, fontSize: 10, fontFamily: fonts.extrabold, padding: 4 },
  tradeLoading: { alignItems: "center", paddingVertical: 3 },
  tradeLoadingText: { color: colors.textMuted, fontSize: 10, fontFamily: fonts.medium },
  pressed: { opacity: 0.88 },
});
