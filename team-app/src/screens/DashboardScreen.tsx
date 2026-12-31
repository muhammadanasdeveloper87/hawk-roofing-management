import React, { useCallback, useEffect, useMemo, useState } from "react";
import { RefreshControl, ScrollView, StyleSheet, Text, View } from "react-native";
import Feather from "@expo/vector-icons/Feather";
import ActionButton from "../components/ActionButton";
import AppLoading from "../components/AppLoading";
import JobCard from "../components/JobCard";
import ScreenHeading from "../components/ScreenHeading";
import { getBuildings, getJobs, TeamBuilding, TeamJob } from "../services/team-data";
import { useAuth } from "../context/AuthContext";
import { colors, fonts } from "../theme";

type DashboardScreenProps = { onOpenJobs: () => void; onOpenSites: () => void; onOpenJob: (reference: string) => void };

export default function DashboardScreen({ onOpenJobs, onOpenSites, onOpenJob }: DashboardScreenProps) {
  const { user } = useAuth();
  const [jobs, setJobs] = useState<TeamJob[]>([]);
  const [buildings, setBuildings] = useState<TeamBuilding[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");

  const load = useCallback(async (isRefresh = false) => {
    if (isRefresh) setRefreshing(true);
    else setLoading(true);
    setError("");
    try {
      const [jobResult, buildingResult] = await Promise.all([getJobs(), getBuildings()]);
      setJobs(jobResult.data);
      setBuildings(buildingResult.data);
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : "Unable to load your dashboard.");
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => { void load(); }, [load]);

  const summary = useMemo(() => ({
    active: jobs.filter((job) => job.status === "New" || job.status === "In Progress" || job.status === "Needs Approval").length,
    inProgress: jobs.filter((job) => job.status === "In Progress").length,
    approvals: jobs.filter((job) => job.status === "Needs Approval").length,
    completed: jobs.filter((job) => job.status === "Completed").length,
  }), [jobs]);

  if (loading) return <AppLoading message="Preparing your workspace…" />;

  return (
    <ScrollView
      style={styles.screen}
      contentContainerStyle={styles.content}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => void load(true)} tintColor={colors.brand} />}
      showsVerticalScrollIndicator={false}
    >
      <ScreenHeading eyebrow="Team workspace" title={`Good day, ${user?.name?.split(" ")[0] || "Team"}`} subtitle="Here is what is happening across your work." icon="home" />

      {error ? <View style={styles.errorBox}><Feather name="wifi-off" size={16} color={colors.dangerText} /><Text style={styles.errorText}>{error}</Text><ActionButton label="Retry" variant="secondary" onPress={() => void load()} style={styles.retry} /></View> : null}

      <View style={styles.summaryHeader}><Text style={styles.sectionTitle}>Work overview</Text><Text style={styles.updated}>Pull down to refresh</Text></View>
      <View style={styles.metricsGrid}>
        <Metric icon="clipboard" label="Active jobs" value={summary.active} tint="#EAF5FF" ink="#1675B8" />
        <Metric icon="tool" label="In progress" value={summary.inProgress} tint="#FFF5E6" ink="#B76A10" />
        <Metric icon="check-circle" label="Completed" value={summary.completed} tint="#EAF8EF" ink="#247C4C" />
        <Metric icon="clock" label="Needs approval" value={summary.approvals} tint="#F3EDFF" ink="#7350A8" />
      </View>

      <View style={styles.quickRow}>
        <View style={styles.quickCopy}><Text style={styles.quickTitle}>Operational sites</Text><Text style={styles.quickSubtitle}>{buildings.length} active {buildings.length === 1 ? "site" : "sites"} available to your team</Text></View>
        <ActionButton label="View sites" variant="secondary" onPress={onOpenSites} style={styles.quickButton} />
      </View>

      <View style={styles.sectionHeader}><Text style={styles.sectionTitle}>Recent jobs</Text><ActionButton label="See all" variant="link" onPress={onOpenJobs} /></View>
      {jobs.length ? jobs.slice(0, 5).map((job) => <JobCard key={job.id} job={job} onPress={() => onOpenJob(job.reference)} />) : <EmptyState title="No jobs to show" message="Jobs assigned to your team will appear here." />}
      <View style={{ height: 18 }} />
    </ScrollView>
  );
}

function Metric({ icon, label, value, tint, ink }: { icon: React.ComponentProps<typeof Feather>["name"]; label: string; value: number; tint: string; ink: string }) {
  return (
    <View style={styles.metric}>
      <View style={[styles.metricIcon, { backgroundColor: tint }]}><Feather name={icon} size={17} color={ink} /></View>
      <Text style={styles.metricValue}>{value}</Text>
      <Text style={styles.metricLabel}>{label}</Text>
    </View>
  );
}

function EmptyState({ title, message }: { title: string; message: string }) {
  return <View style={styles.empty}><Feather name="inbox" size={22} color={colors.placeholder} /><Text style={styles.emptyTitle}>{title}</Text><Text style={styles.emptyText}>{message}</Text></View>;
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.screenBg },
  content: { padding: 20, gap: 18, paddingBottom: 26 },
  errorBox: { backgroundColor: "#FFF1F2", padding: 12, borderRadius: 14, flexDirection: "row", alignItems: "center", gap: 8, flexWrap: "wrap" },
  errorText: { flex: 1, minWidth: 180, color: colors.dangerText, fontSize: 12, lineHeight: 17, fontFamily: fonts.medium },
  retry: { minHeight: 34, paddingVertical: 4 },
  summaryHeader: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  sectionTitle: { color: colors.text, fontSize: 16, fontFamily: fonts.extrabold },
  updated: { color: colors.textMuted, fontSize: 10, fontFamily: fonts.medium },
  metricsGrid: { flexDirection: "row", flexWrap: "wrap", gap: 10 },
  metric: { width: "48%", flexGrow: 1, minHeight: 124, backgroundColor: colors.white, borderRadius: 18, borderWidth: 1, borderColor: colors.border, padding: 15 },
  metricIcon: { width: 34, height: 34, borderRadius: 11, alignItems: "center", justifyContent: "center" },
  metricValue: { marginTop: 10, color: colors.text, fontSize: 25, lineHeight: 30, fontFamily: fonts.extrabold },
  metricLabel: { marginTop: 2, color: colors.textMuted, fontSize: 11, fontFamily: fonts.medium },
  quickRow: { padding: 16, borderRadius: 18, backgroundColor: "#E9F6FC", borderWidth: 1, borderColor: "#CBEAF8", flexDirection: "row", alignItems: "center", gap: 10 },
  quickCopy: { flex: 1 },
  quickTitle: { color: colors.text, fontSize: 14, fontFamily: fonts.extrabold },
  quickSubtitle: { marginTop: 4, color: colors.textMuted, fontSize: 11, lineHeight: 16, fontFamily: fonts.medium },
  quickButton: { minHeight: 38, paddingHorizontal: 13 },
  sectionHeader: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  empty: { minHeight: 150, alignItems: "center", justifyContent: "center", gap: 7, padding: 20, borderRadius: 18, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.white },
  emptyTitle: { color: colors.text, fontSize: 14, fontFamily: fonts.bold },
  emptyText: { color: colors.textMuted, fontSize: 12, fontFamily: fonts.medium, textAlign: "center" },
});
