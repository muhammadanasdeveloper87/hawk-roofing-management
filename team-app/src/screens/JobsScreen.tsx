import React, { useCallback, useEffect, useMemo, useState } from "react";
import { FlatList, Pressable, RefreshControl, StyleSheet, Text, TextInput, View } from "react-native";
import Feather from "@expo/vector-icons/Feather";
import AppLoading from "../components/AppLoading";
import JobCard from "../components/JobCard";
import ScreenHeading from "../components/ScreenHeading";
import { getJobs, JobStatus, TeamJob } from "../services/team-data";
import { colors, fonts } from "../theme";

const filters: Array<{ label: string; value: "All" | JobStatus }> = [
  { label: "All", value: "All" },
  { label: "New", value: "New" },
  { label: "In progress", value: "In Progress" },
  { label: "Approval", value: "Needs Approval" },
  { label: "Completed", value: "Completed" },
  { label: "Cancelled", value: "Cancelled By Worker" },
];

export default function JobsScreen({ onOpenJob }: { onOpenJob: (reference: string) => void }) {
  const [jobs, setJobs] = useState<TeamJob[]>([]);
  const [filter, setFilter] = useState<(typeof filters)[number]["value"]>("All");
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");

  const load = useCallback(async (refresh = false) => {
    refresh ? setRefreshing(true) : setLoading(true);
    setError("");
    try {
      const response = await getJobs();
      setJobs(response.data);
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : "Unable to load jobs.");
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);
  useEffect(() => { void load(); }, [load]);

  const visibleJobs = useMemo(() => {
    const normalizedSearch = search.trim().toLowerCase();
    return jobs.filter((job) => {
      const matchesFilter = filter === "All" || job.status === filter;
      const matchesSearch = !normalizedSearch || [job.reference, job.type, job.projectName, job.location].some((value) => value?.toLowerCase().includes(normalizedSearch));
      return matchesFilter && matchesSearch;
    });
  }, [jobs, filter, search]);

  if (loading) return <AppLoading message="Loading jobs…" />;

  return (
    <View style={styles.screen}>
      <FlatList
        data={visibleJobs}
        keyExtractor={(job) => job.id}
        renderItem={({ item }) => <JobCard job={item} onPress={() => onOpenJob(item.reference)} />}
        contentContainerStyle={styles.listContent}
        ItemSeparatorComponent={() => <View style={{ height: 10 }} />}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => void load(true)} tintColor={colors.brand} />}
        ListHeaderComponent={
          <View style={styles.headerContent}>
            <ScreenHeading eyebrow="Your workload" title="Jobs" subtitle={`${jobs.length} jobs currently visible to your account.`} icon="clipboard" />
            <View style={styles.searchBox}><Feather name="search" size={17} color={colors.textMuted} /><TextInput value={search} onChangeText={setSearch} placeholder="Search reference, site or job type" placeholderTextColor={colors.placeholder} style={styles.searchInput} returnKeyType="search" autoCapitalize="none" /></View>
            <FlatList horizontal data={filters} keyExtractor={(item) => item.value} showsHorizontalScrollIndicator={false} contentContainerStyle={styles.filterRow} renderItem={({ item }) => {
              const active = filter === item.value;
              return (
                <Pressable key={item.value} onPress={() => setFilter(item.value)} accessibilityRole="button" accessibilityState={{ selected: active }} style={[styles.filterChip, active && styles.filterChipActive]}>
                  <Text style={[styles.filterText, active && styles.filterTextActive]}>{item.label}</Text>
                </Pressable>
              );
            }} />
            {error ? <View style={styles.error}><Feather name="alert-circle" size={15} color={colors.dangerText} /><Text style={styles.errorText}>{error}</Text><Text onPress={() => void load()} style={styles.retry}>Retry</Text></View> : null}
            <Text style={styles.resultCount}>{visibleJobs.length} {visibleJobs.length === 1 ? "job" : "jobs"}</Text>
          </View>
        }
        ListEmptyComponent={<View style={styles.empty}><Feather name="inbox" size={24} color={colors.placeholder} /><Text style={styles.emptyTitle}>No matching jobs</Text><Text style={styles.emptyText}>Try a different filter or search term.</Text></View>}
        showsVerticalScrollIndicator={false}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.screenBg },
  listContent: { paddingHorizontal: 20, paddingBottom: 24 },
  headerContent: { paddingTop: 20, paddingBottom: 14, gap: 16 },
  searchBox: { minHeight: 48, borderWidth: 1, borderColor: colors.border, borderRadius: 14, backgroundColor: colors.white, paddingHorizontal: 14, flexDirection: "row", alignItems: "center", gap: 9 },
  searchInput: { flex: 1, color: colors.text, fontSize: 13, fontFamily: fonts.medium, paddingVertical: 10 },
  filterRow: { gap: 8, paddingRight: 10 },
  filterChip: { paddingHorizontal: 13, paddingVertical: 9, borderRadius: 999, backgroundColor: colors.white, borderWidth: 1, borderColor: colors.border },
  filterChipActive: { backgroundColor: colors.brandDark, borderColor: colors.brandDark },
  filterText: { color: colors.textMuted, fontSize: 11, fontFamily: fonts.bold },
  filterTextActive: { color: colors.white },
  error: { backgroundColor: "#FFF1F2", padding: 11, borderRadius: 12, flexDirection: "row", alignItems: "center", gap: 8 },
  errorText: { flex: 1, color: colors.dangerText, fontSize: 11, fontFamily: fonts.medium },
  retry: { color: colors.brandDark, fontSize: 11, fontFamily: fonts.extrabold, padding: 4 },
  resultCount: { color: colors.textMuted, fontSize: 11, fontFamily: fonts.bold },
  empty: { marginTop: 4, minHeight: 180, borderRadius: 18, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.white, alignItems: "center", justifyContent: "center", gap: 8, padding: 20 },
  emptyTitle: { color: colors.text, fontSize: 14, fontFamily: fonts.bold },
  emptyText: { color: colors.textMuted, fontSize: 12, fontFamily: fonts.medium, textAlign: "center" },
});
