import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  ActivityIndicator,
  FlatList,
  Modal,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import Feather from "@expo/vector-icons/Feather";
import AppLoading from "../components/AppLoading";
import JobCard from "../components/JobCard";
import ScreenHeading from "../components/ScreenHeading";
import {
  getBuildings,
  getHvacUnits,
  getJobs,
  getRoofSections,
  JobStatus,
  TeamBuilding,
  TeamHvacUnit,
  TeamJob,
  TeamRoofSection,
} from "../services/team-data";
import { colors, fonts } from "../theme";

const PAGE_SIZE = 20;
const statuses: Array<"All" | JobStatus> = [
  "All",
  "New",
  "In Progress",
  "Needs Approval",
  "Completed",
  "Cancelled By Worker",
];
const jobTypes = ["All", "Leak", "Roofing PM", "HVAC PM", "Custom Assignment"] as const;
type JobTypeFilter = (typeof jobTypes)[number];
type AssignmentFilter = "All" | "all-team" | "assigned";
type SectionOption = { id: string; label: string; buildingId: string; buildingName: string; kind: "roof" | "hvac" };
type FilterState = {
  status: "All" | JobStatus;
  type: JobTypeFilter;
  buildingId: string;
  sectionId: string;
  assignment: AssignmentFilter;
};

const emptyFilters: FilterState = {
  status: "All",
  type: "All",
  buildingId: "",
  sectionId: "",
  assignment: "All",
};

export default function JobsScreen({ onOpenJob }: { onOpenJob: (reference: string) => void }) {
  const [jobs, setJobs] = useState<TeamJob[]>([]);
  const [meta, setMeta] = useState({ page: 1, limit: PAGE_SIZE, total: 0, totalPages: 0 });
  const [filters, setFilters] = useState<FilterState>(emptyFilters);
  const [draftFilters, setDraftFilters] = useState<FilterState>(emptyFilters);
  const [filterOpen, setFilterOpen] = useState(false);
  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");
  const [buildings, setBuildings] = useState<TeamBuilding[]>([]);
  const [roofSections, setRoofSections] = useState<TeamRoofSection[]>([]);
  const [hvacUnits, setHvacUnits] = useState<TeamHvacUnit[]>([]);
  const requestVersion = useRef(0);
  const loadingMoreRef = useRef(false);

  useEffect(() => {
    const timer = setTimeout(() => setSearch(searchInput.trim()), 350);
    return () => clearTimeout(timer);
  }, [searchInput]);

  useEffect(() => {
    let active = true;
    Promise.all([getBuildings(), getRoofSections(), getHvacUnits()])
      .then(([buildingResponse, sectionResponse, unitResponse]) => {
        if (!active) return;
        setBuildings(buildingResponse.data);
        setRoofSections(sectionResponse.data);
        setHvacUnits(unitResponse.data);
      })
      .catch(() => {
        // Lookup data enhances filters; the job list remains usable if one lookup fails.
      });
    return () => { active = false; };
  }, []);

  const loadFirstPage = useCallback(async (refresh = false) => {
    const currentRequest = ++requestVersion.current;
    if (refresh) setRefreshing(true);
    else setLoading(true);
    setError("");
    try {
      const response = await getJobs({
        page: 1,
        limit: PAGE_SIZE,
        search,
        status: filters.status === "All" ? undefined : filters.status,
        type: filters.type === "All" ? undefined : filters.type,
        buildingId: filters.buildingId || undefined,
        sectionId: filters.sectionId || undefined,
        assignment: filters.assignment === "All" ? undefined : filters.assignment,
      });
      if (currentRequest !== requestVersion.current) return;
      setJobs(response.data);
      setMeta(response.meta);
    } catch (loadError) {
      if (currentRequest !== requestVersion.current) return;
      setError(loadError instanceof Error ? loadError.message : "Unable to load jobs.");
    } finally {
      if (currentRequest === requestVersion.current) {
        setLoading(false);
        setRefreshing(false);
      }
    }
  }, [filters, search]);

  useEffect(() => {
    void loadFirstPage();
  }, [loadFirstPage]);

  const loadMore = useCallback(async () => {
    if (loading || refreshing || loadingMoreRef.current || meta.page >= meta.totalPages || !meta.totalPages) return;
    loadingMoreRef.current = true;
    setLoadingMore(true);
    const currentRequest = requestVersion.current;
    try {
      const response = await getJobs({
        page: meta.page + 1,
        limit: PAGE_SIZE,
        search,
        status: filters.status === "All" ? undefined : filters.status,
        type: filters.type === "All" ? undefined : filters.type,
        buildingId: filters.buildingId || undefined,
        sectionId: filters.sectionId || undefined,
        assignment: filters.assignment === "All" ? undefined : filters.assignment,
      });
      if (currentRequest !== requestVersion.current) return;
      setJobs((current) => {
        const known = new Set(current.map((job) => job.id));
        return [...current, ...response.data.filter((job) => !known.has(job.id))];
      });
      setMeta(response.meta);
    } catch (loadError) {
      if (currentRequest === requestVersion.current) {
        setError(loadError instanceof Error ? loadError.message : "Unable to load more jobs.");
      }
    } finally {
      loadingMoreRef.current = false;
      setLoadingMore(false);
    }
  }, [filters, loading, meta.page, meta.totalPages, refreshing, search]);

  const sectionOptions = useMemo<SectionOption[]>(() => [
    ...roofSections.map((section) => ({
      id: section.id,
      label: section.label,
      buildingId: section.building.id,
      buildingName: section.building.name,
      kind: "roof" as const,
    })),
    ...hvacUnits.map((unit) => ({
      id: unit.id,
      label: unit.name,
      buildingId: unit.building.id,
      buildingName: unit.building.name,
      kind: "hvac" as const,
    })),
  ], [hvacUnits, roofSections]);

  const visibleSectionOptions = useMemo(() => sectionOptions.filter((option) => {
    if (draftFilters.buildingId && option.buildingId !== draftFilters.buildingId) return false;
    if (draftFilters.type === "Roofing PM" || draftFilters.type === "Leak") return option.kind === "roof";
    if (draftFilters.type === "HVAC PM") return option.kind === "hvac";
    return true;
  }), [draftFilters.buildingId, draftFilters.type, sectionOptions]);

  const activeFilterCount = [
    filters.status !== "All",
    filters.type !== "All",
    Boolean(filters.buildingId),
    Boolean(filters.sectionId),
    filters.assignment !== "All",
  ].filter(Boolean).length;

  const openFilters = () => {
    setDraftFilters(filters);
    setFilterOpen(true);
  };

  const applyFilters = () => {
    const selectedSection = visibleSectionOptions.some((option) => option.id === draftFilters.sectionId);
    setFilters({ ...draftFilters, sectionId: selectedSection ? draftFilters.sectionId : "" });
    setFilterOpen(false);
  };

  const resetFilters = () => setDraftFilters(emptyFilters);

  const removeFilter = (key: keyof FilterState) => {
    setFilters((current) => ({ ...current, [key]: key === "status" ? "All" : key === "type" || key === "assignment" ? "All" : "" } as FilterState));
  };

  if (loading && jobs.length === 0) return <AppLoading message="Loading jobs…" />;

  return (
    <View style={styles.screen}>
      <FlatList
        data={jobs}
        keyExtractor={(job) => job.id}
        renderItem={({ item }) => <JobCard job={item} onPress={() => onOpenJob(item.reference)} />}
        contentContainerStyle={styles.listContent}
        ItemSeparatorComponent={() => <View style={styles.separator} />}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => void loadFirstPage(true)} tintColor={colors.brand} />}
        onEndReached={() => void loadMore()}
        onEndReachedThreshold={0.4}
        ListHeaderComponent={
          <View style={styles.headerContent}>
            <View style={styles.headingRow}>
              <View style={{ flex: 1 }}>
                <ScreenHeading title="Jobs" subtitle={`${meta.total.toLocaleString()} jobs available to your account.`} icon="clipboard" />
              </View>
              <Pressable accessibilityRole="button" accessibilityLabel={`Filters${activeFilterCount ? `, ${activeFilterCount} active` : ""}`} onPress={openFilters} style={({ pressed }) => [styles.filterButton, pressed && styles.pressed]}>
                <Feather name="sliders" size={17} color={colors.brandDark} />
                <Text style={styles.filterButtonText}>Filters</Text>
                {activeFilterCount > 0 ? <View style={styles.filterCount}><Text style={styles.filterCountText}>{activeFilterCount}</Text></View> : null}
              </Pressable>
            </View>
            <View style={styles.searchBox}>
              <Feather name="search" size={17} color={colors.textMuted} />
              <TextInput
                value={searchInput}
                onChangeText={setSearchInput}
                placeholder="Search reference or building"
                placeholderTextColor={colors.placeholder}
                style={styles.searchInput}
                returnKeyType="search"
                autoCapitalize="none"
                autoCorrect={false}
                clearButtonMode="while-editing"
              />
              {searchInput ? <Pressable onPress={() => { setSearchInput(""); setSearch(""); }} accessibilityLabel="Clear search"><Feather name="x-circle" size={17} color={colors.textMuted} /></Pressable> : null}
            </View>
            {activeFilterCount > 0 ? (
              <View style={styles.appliedFiltersRow}>
                <Text style={styles.appliedLabel}>Applied</Text>
                {filters.status !== "All" ? <AppliedFilter label={filters.status} onRemove={() => removeFilter("status")} /> : null}
                {filters.type !== "All" ? <AppliedFilter label={filters.type} onRemove={() => removeFilter("type")} /> : null}
                {filters.buildingId ? <AppliedFilter label={buildings.find((building) => building.id === filters.buildingId)?.name ?? "Building"} onRemove={() => removeFilter("buildingId")} /> : null}
                {filters.sectionId ? <AppliedFilter label={sectionOptions.find((option) => option.id === filters.sectionId)?.label ?? "Section"} onRemove={() => removeFilter("sectionId")} /> : null}
                {filters.assignment !== "All" ? <AppliedFilter label={filters.assignment === "all-team" ? "All Team" : "Assigned"} onRemove={() => removeFilter("assignment")} /> : null}
              </View>
            ) : null}
            <View style={styles.resultRow}>
              <Text style={styles.resultCount}>{jobs.length} of {meta.total.toLocaleString()} {meta.total === 1 ? "job" : "jobs"}</Text>
              {search || activeFilterCount > 0 ? <Pressable onPress={() => { setSearchInput(""); setSearch(""); setFilters(emptyFilters); }}><Text style={styles.clearAll}>Clear all</Text></Pressable> : null}
            </View>
            {error ? <ErrorBanner message={error} onRetry={() => void loadFirstPage(true)} /> : null}
          </View>
        }
        ListEmptyComponent={
          <View style={styles.empty}>
            <View style={styles.emptyIcon}><Feather name={search || activeFilterCount ? "search" : "inbox"} size={23} color={colors.brandDark} /></View>
            <Text style={styles.emptyTitle}>{search || activeFilterCount ? "No matching jobs" : "No jobs yet"}</Text>
            <Text style={styles.emptyText}>{search || activeFilterCount ? "Try changing your search or removing one or more filters." : "Jobs available to your account will appear here."}</Text>
            {search || activeFilterCount ? <Pressable onPress={() => { setSearchInput(""); setSearch(""); setFilters(emptyFilters); }} style={styles.emptyAction}><Text style={styles.emptyActionText}>Clear search and filters</Text></Pressable> : null}
          </View>
        }
        ListFooterComponent={loadingMore ? <View style={styles.loadingMore}><ActivityIndicator color={colors.brandDark} /><Text style={styles.loadingMoreText}>Loading more jobs…</Text></View> : meta.page < meta.totalPages ? <View style={styles.footerSpace} /> : undefined}
        showsVerticalScrollIndicator={false}
      />

      <Modal transparent visible={filterOpen} animationType="slide" onRequestClose={() => setFilterOpen(false)}>
        <View style={styles.modalRoot}>
          <Pressable style={styles.modalBackdrop} onPress={() => setFilterOpen(false)} />
          <View style={styles.filterSheet}>
            <View style={styles.sheetHandle} />
            <View style={styles.sheetHeader}>
              <View style={{ flex: 1 }}>
                <Text style={styles.sheetTitle}>Filter jobs</Text>
                <Text style={styles.sheetSubtitle}>Combine filters to narrow your job list.</Text>
              </View>
              <Pressable onPress={() => setFilterOpen(false)} style={styles.closeButton} accessibilityLabel="Close filters"><Feather name="x" size={19} color="#536575" /></Pressable>
            </View>
            <ScrollView style={styles.filterScroll} contentContainerStyle={styles.filterScrollContent} showsVerticalScrollIndicator={false}>
              <FilterGroup title="Status">
                {statuses.map((value) => <ChoiceChip key={value} label={value} selected={draftFilters.status === value} onPress={() => setDraftFilters((current) => ({ ...current, status: value }))} />)}
              </FilterGroup>
              <FilterGroup title="Job type">
                {jobTypes.map((value) => <ChoiceChip key={value} label={value === "All" ? "All types" : value} selected={draftFilters.type === value} onPress={() => setDraftFilters((current) => ({ ...current, type: value, sectionId: "" }))} />)}
              </FilterGroup>
              <FilterGroup title="Assignment">
                <ChoiceChip label="All assignments" selected={draftFilters.assignment === "All"} onPress={() => setDraftFilters((current) => ({ ...current, assignment: "All" }))} />
                <ChoiceChip label="All Team" selected={draftFilters.assignment === "all-team"} onPress={() => setDraftFilters((current) => ({ ...current, assignment: "all-team" }))} />
                <ChoiceChip label="Assigned workers" selected={draftFilters.assignment === "assigned"} onPress={() => setDraftFilters((current) => ({ ...current, assignment: "assigned" }))} />
              </FilterGroup>
              <FilterGroup title="Building">
                <ChoiceChip label="All buildings" selected={!draftFilters.buildingId} onPress={() => setDraftFilters((current) => ({ ...current, buildingId: "", sectionId: "" }))} />
                {buildings.map((building) => <ChoiceChip key={building.id} label={building.name} selected={draftFilters.buildingId === building.id} onPress={() => setDraftFilters((current) => ({ ...current, buildingId: building.id, sectionId: "" }))} />)}
              </FilterGroup>
              <FilterGroup title={draftFilters.type === "HVAC PM" ? "HVAC unit" : "Roof section / HVAC unit"}>
                <ChoiceChip label="All sections" selected={!draftFilters.sectionId} onPress={() => setDraftFilters((current) => ({ ...current, sectionId: "" }))} />
                {visibleSectionOptions.map((option) => (
                  <ChoiceChip
                    key={option.id}
                    label={`${option.buildingName} · ${option.label}`}
                    selected={draftFilters.sectionId === option.id}
                    onPress={() => setDraftFilters((current) => ({ ...current, sectionId: option.id }))}
                  />
                ))}
                {visibleSectionOptions.length === 0 ? <Text style={styles.lookupEmpty}>No active sections or units found for this selection.</Text> : null}
              </FilterGroup>
            </ScrollView>
            <View style={styles.sheetActions}>
              <Pressable onPress={resetFilters} style={styles.resetButton}><Text style={styles.resetButtonText}>Reset</Text></Pressable>
              <Pressable onPress={applyFilters} style={styles.applyButton}><Text style={styles.applyButtonText}>Apply filters</Text><Feather name="arrow-right" size={16} color={colors.white} /></Pressable>
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
}

function FilterGroup({ title, children }: { title: string; children: React.ReactNode }) {
  return <View style={styles.filterGroup}><Text style={styles.filterGroupTitle}>{title}</Text><View style={styles.choiceWrap}>{children}</View></View>;
}

function ChoiceChip({ label, selected, onPress }: { label: string; selected: boolean; onPress: () => void }) {
  return (
    <Pressable accessibilityRole="button" accessibilityState={{ selected }} onPress={onPress} style={[styles.choiceChip, selected && styles.choiceChipSelected]}>
      <Text style={[styles.choiceText, selected && styles.choiceTextSelected]}>{label}</Text>
      {selected ? <Feather name="check" size={12} color={colors.white} /> : null}
    </Pressable>
  );
}

function AppliedFilter({ label, onRemove }: { label: string; onRemove: () => void }) {
  return <Pressable onPress={onRemove} style={styles.appliedFilter}><Text numberOfLines={1} style={styles.appliedFilterText}>{label}</Text><Feather name="x" size={11} color="#0C78A9" /></Pressable>;
}

function ErrorBanner({ message, onRetry }: { message: string; onRetry: () => void }) {
  return (
    <View style={styles.error}>
      <Feather name="alert-circle" size={15} color={colors.dangerText} />
      <Text style={styles.errorText}>{message}</Text>
      <Pressable onPress={onRetry} accessibilityRole="button"><Text style={styles.retry}>Retry</Text></Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.screenBg },
  listContent: { paddingHorizontal: 20, paddingTop: 18, paddingBottom: 160, flexGrow: 1 },
  headerContent: { gap: 14, paddingBottom: 14 },
  headingRow: { flexDirection: "row", alignItems: "center", gap: 10 },
  filterButton: { minHeight: 42, flexDirection: "row", alignItems: "center", gap: 7, paddingHorizontal: 12, borderRadius: 13, backgroundColor: colors.white, borderWidth: 1, borderColor: colors.border },
  filterButtonText: { color: colors.brandDark, fontSize: 11, fontFamily: fonts.bold },
  filterCount: { minWidth: 18, height: 18, borderRadius: 9, paddingHorizontal: 4, backgroundColor: colors.brandDark, alignItems: "center", justifyContent: "center" },
  filterCountText: { color: colors.white, fontSize: 9, fontFamily: fonts.extrabold },
  searchBox: { minHeight: 49, borderWidth: 1, borderColor: colors.border, borderRadius: 15, backgroundColor: colors.white, paddingHorizontal: 14, flexDirection: "row", alignItems: "center", gap: 9 },
  searchInput: { flex: 1, color: colors.text, fontSize: 13, fontFamily: fonts.medium, paddingVertical: 10 },
  appliedFiltersRow: { flexDirection: "row", flexWrap: "wrap", alignItems: "center", gap: 6 },
  appliedLabel: { color: colors.textMuted, fontSize: 10, fontFamily: fonts.bold, marginRight: 2 },
  appliedFilter: { maxWidth: 145, minHeight: 25, flexDirection: "row", alignItems: "center", gap: 5, borderRadius: 99, paddingHorizontal: 8, backgroundColor: "#E4F3FA", borderWidth: 1, borderColor: "#C7E6F4" },
  appliedFilterText: { color: "#0C78A9", fontSize: 9, fontFamily: fonts.semibold, flexShrink: 1 },
  resultRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  resultCount: { color: colors.textMuted, fontSize: 11, fontFamily: fonts.bold },
  clearAll: { color: colors.brandDark, fontSize: 11, fontFamily: fonts.bold },
  separator: { height: 10 },
  pressed: { opacity: 0.82 },
  error: { backgroundColor: "#FFF1F2", padding: 11, borderRadius: 12, flexDirection: "row", alignItems: "center", gap: 8 },
  errorText: { flex: 1, color: colors.dangerText, fontSize: 11, lineHeight: 15, fontFamily: fonts.medium },
  retry: { color: colors.brandDark, fontSize: 11, fontFamily: fonts.extrabold, padding: 4 },
  empty: { flex: 1, minHeight: 220, borderRadius: 20, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.white, alignItems: "center", justifyContent: "center", gap: 9, padding: 22, marginTop: 4 },
  emptyIcon: { width: 50, height: 50, borderRadius: 17, backgroundColor: "#E5F4FB", alignItems: "center", justifyContent: "center" },
  emptyTitle: { color: colors.text, fontSize: 15, fontFamily: fonts.extrabold },
  emptyText: { color: colors.textMuted, fontSize: 11, lineHeight: 16, fontFamily: fonts.medium, textAlign: "center" },
  emptyAction: { marginTop: 4, paddingHorizontal: 14, paddingVertical: 9, borderRadius: 99, backgroundColor: "#E7F4FB" },
  emptyActionText: { color: colors.brandDark, fontSize: 10, fontFamily: fonts.bold },
  loadingMore: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8, paddingVertical: 18 },
  loadingMoreText: { color: colors.textMuted, fontSize: 10, fontFamily: fonts.medium },
  footerSpace: { height: 20 },
  modalRoot: { flex: 1, justifyContent: "flex-end" },
  modalBackdrop: { ...StyleSheet.absoluteFill, backgroundColor: "rgba(11, 25, 38, 0.46)" },
  filterSheet: { maxHeight: "88%", borderTopLeftRadius: 28, borderTopRightRadius: 28, backgroundColor: colors.white, paddingTop: 10, paddingHorizontal: 20, paddingBottom: 18, gap: 12 },
  sheetHandle: { width: 42, height: 5, borderRadius: 99, backgroundColor: "#D6E0E8", alignSelf: "center" },
  sheetHeader: { flexDirection: "row", alignItems: "center", gap: 12, paddingBottom: 2 },
  sheetTitle: { color: colors.text, fontSize: 20, fontFamily: fonts.extrabold },
  sheetSubtitle: { color: colors.textMuted, fontSize: 11, marginTop: 3, fontFamily: fonts.medium },
  closeButton: { width: 36, height: 36, borderRadius: 18, backgroundColor: "#F0F5F8", alignItems: "center", justifyContent: "center" },
  filterScroll: { flexGrow: 0 },
  filterScrollContent: { paddingBottom: 12, gap: 17 },
  filterGroup: { gap: 9 },
  filterGroupTitle: { color: "#253A49", fontSize: 12, fontFamily: fonts.extrabold },
  choiceWrap: { flexDirection: "row", flexWrap: "wrap", gap: 7 },
  choiceChip: { minHeight: 32, maxWidth: "100%", flexDirection: "row", alignItems: "center", gap: 5, paddingHorizontal: 10, paddingVertical: 7, borderRadius: 99, backgroundColor: "#F2F6F9", borderWidth: 1, borderColor: "#E5ECF1" },
  choiceChipSelected: { backgroundColor: colors.brandDark, borderColor: colors.brandDark },
  choiceText: { color: "#607383", fontSize: 10, fontFamily: fonts.semibold },
  choiceTextSelected: { color: colors.white, fontFamily: fonts.bold },
  lookupEmpty: { color: colors.textMuted, fontSize: 10, fontFamily: fonts.medium, paddingVertical: 5 },
  sheetActions: { flexDirection: "row", gap: 10, paddingTop: 8, borderTopWidth: 1, borderTopColor: "#EDF1F4" },
  resetButton: { minHeight: 48, minWidth: 92, alignItems: "center", justifyContent: "center", borderRadius: 15, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.white },
  resetButtonText: { color: colors.textMuted, fontSize: 12, fontFamily: fonts.bold },
  applyButton: { minHeight: 48, flex: 1, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8, borderRadius: 15, backgroundColor: colors.brandDark },
  applyButtonText: { color: colors.white, fontSize: 12, fontFamily: fonts.extrabold },
});
