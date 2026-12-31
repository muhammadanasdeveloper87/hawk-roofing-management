import React, { useCallback, useEffect, useState } from "react";
import { FlatList, RefreshControl, StyleSheet, Text, View } from "react-native";
import Feather from "@expo/vector-icons/Feather";
import AppLoading from "../components/AppLoading";
import ScreenHeading from "../components/ScreenHeading";
import { getBuildings, TeamBuilding } from "../services/team-data";
import { colors, fonts } from "../theme";

const typeLabel: Record<TeamBuilding["type"], string> = { ROOFING: "Roofing", HVAC: "HVAC", BOTH: "Roofing & HVAC" };

export default function SitesScreen() {
  const [sites, setSites] = useState<TeamBuilding[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");

  const load = useCallback(async (refresh = false) => {
    refresh ? setRefreshing(true) : setLoading(true);
    setError("");
    try {
      const response = await getBuildings();
      setSites(response.data);
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : "Unable to load sites.");
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);
  useEffect(() => { void load(); }, [load]);

  if (loading) return <AppLoading message="Loading operational sites…" />;

  return (
    <FlatList
      style={styles.screen}
      data={sites}
      keyExtractor={(site) => site.id}
      contentContainerStyle={styles.content}
      ItemSeparatorComponent={() => <View style={{ height: 10 }} />}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => void load(true)} tintColor={colors.brand} />}
      ListHeaderComponent={<View style={styles.header}><ScreenHeading eyebrow="Locations" title="Sites" subtitle="Active buildings available to your team." icon="map-pin" />{error ? <View style={styles.error}><Text style={styles.errorText}>{error}</Text><Text onPress={() => void load()} style={styles.retry}>Retry</Text></View> : null}<Text style={styles.count}>{sites.length} active {sites.length === 1 ? "site" : "sites"}</Text></View>}
      renderItem={({ item }) => <SiteCard site={item} />}
      ListEmptyComponent={<View style={styles.empty}><Feather name="map" size={24} color={colors.placeholder} /><Text style={styles.emptyTitle}>No active sites</Text><Text style={styles.emptyText}>Sites available to your account will appear here.</Text></View>}
      showsVerticalScrollIndicator={false}
    />
  );
}

function SiteCard({ site }: { site: TeamBuilding }) {
  return (
    <View style={styles.card}>
      <View style={styles.cardTop}>
        <View style={styles.siteIcon}><Feather name="home" size={19} color={colors.brandDark} /></View>
        <View style={styles.siteCopy}><Text style={styles.siteName}>{site.name}</Text><Text numberOfLines={2} style={styles.address}>{site.address || "Address not provided"}</Text></View>
      </View>
      <View style={styles.cardBottom}>
        <View style={styles.typeBadge}><Text style={styles.typeText}>{typeLabel[site.type]}</Text></View>
        <View style={styles.assetCounts}><View style={styles.assetCount}><Feather name="layers" size={12} color={colors.textMuted} /><Text style={styles.assetText}>{site.roofSectionCount} roof sections</Text></View><View style={styles.assetCount}><Feather name="wind" size={12} color={colors.textMuted} /><Text style={styles.assetText}>{site.hvacUnitCount} HVAC units</Text></View></View>
      </View>
      {site.client?.name ? <Text style={styles.clientName}>{site.client.name}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.screenBg },
  content: { paddingHorizontal: 20, paddingTop: 20, paddingBottom: 24 },
  header: { gap: 16, paddingBottom: 14 },
  count: { color: colors.textMuted, fontSize: 11, fontFamily: fonts.bold },
  error: { padding: 12, borderRadius: 12, backgroundColor: "#FFF1F2", flexDirection: "row", alignItems: "center", gap: 8 },
  errorText: { flex: 1, color: colors.dangerText, fontSize: 11, fontFamily: fonts.medium },
  retry: { color: colors.brandDark, fontSize: 11, fontFamily: fonts.extrabold },
  card: { backgroundColor: colors.white, borderWidth: 1, borderColor: colors.border, borderRadius: 18, padding: 16, gap: 12 },
  cardTop: { flexDirection: "row", alignItems: "flex-start", gap: 12 },
  siteIcon: { width: 42, height: 42, borderRadius: 14, backgroundColor: "#E8F5FC", alignItems: "center", justifyContent: "center" },
  siteCopy: { flex: 1 },
  siteName: { color: colors.text, fontSize: 15, fontFamily: fonts.extrabold },
  address: { marginTop: 4, color: colors.textMuted, fontSize: 11, lineHeight: 16, fontFamily: fonts.medium },
  cardBottom: { borderTopWidth: 1, borderTopColor: "#F0F3F7", paddingTop: 11, gap: 10 },
  typeBadge: { alignSelf: "flex-start", backgroundColor: "#EFF6FA", borderRadius: 7, paddingHorizontal: 9, paddingVertical: 5 },
  typeText: { color: "#456174", fontSize: 10, fontFamily: fonts.bold },
  assetCounts: { flexDirection: "row", flexWrap: "wrap", gap: 14 },
  assetCount: { flexDirection: "row", alignItems: "center", gap: 5 },
  assetText: { color: colors.textMuted, fontSize: 10, fontFamily: fonts.medium },
  clientName: { color: colors.textMuted, fontSize: 10, fontFamily: fonts.medium },
  empty: { marginTop: 4, minHeight: 170, backgroundColor: colors.white, borderRadius: 18, borderWidth: 1, borderColor: colors.border, alignItems: "center", justifyContent: "center", padding: 20, gap: 8 },
  emptyTitle: { color: colors.text, fontSize: 14, fontFamily: fonts.bold },
  emptyText: { color: colors.textMuted, fontSize: 12, fontFamily: fonts.medium, textAlign: "center" },
});
