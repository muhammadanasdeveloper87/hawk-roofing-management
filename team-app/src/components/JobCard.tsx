import React from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import Feather from "@expo/vector-icons/Feather";
import { JobStatus, TeamJob } from "../services/team-data";
import { colors, fonts } from "../theme";

const statusStyles: Record<JobStatus, { background: string; color: string; dot: string }> = {
  New: { background: "#EAF5FF", color: "#1269A8", dot: "#2388D1" },
  "In Progress": { background: "#FFF5E6", color: "#A65A06", dot: "#E39B30" },
  "Needs Approval": { background: "#F3EDFF", color: "#6941A5", dot: "#8C63C7" },
  Completed: { background: "#EAF8EF", color: "#207447", dot: "#2E9B60" },
  "Cancelled By Worker": { background: "#F1F3F5", color: "#586574", dot: "#8793A1" },
};

export default function JobCard({ job, onPress }: { job: TeamJob; onPress?: () => void }) {
  const status = statusStyles[job.status] ?? statusStyles.New;
  return (
    <Pressable onPress={onPress} disabled={!onPress} accessibilityRole={onPress ? "button" : undefined} style={({ pressed }) => [styles.card, pressed && styles.pressed]}>
      <View style={styles.topRow}>
        <Text style={styles.reference}>{job.reference}</Text>
        <View style={[styles.status, { backgroundColor: status.background }]}>
          <View style={[styles.statusDot, { backgroundColor: status.dot }]} />
          <Text style={[styles.statusText, { color: status.color }]}>{job.status}</Text>
        </View>
      </View>
      <Text numberOfLines={1} style={styles.name}>{job.projectName || job.type}</Text>
      <View style={styles.metaRow}>
        <Feather name="map-pin" size={13} color={colors.textMuted} />
        <Text numberOfLines={1} style={styles.location}>{job.location || "Location not provided"}</Text>
      </View>
      <View style={styles.bottomRow}>
        <View style={styles.typePill}><Text style={styles.typeText}>{job.type}</Text></View>
        <View style={styles.assignment}>
          <Feather name="users" size={13} color={colors.textMuted} />
          <Text numberOfLines={1} style={styles.assignmentText}>{job.isAllTeam ? "All Team" : job.assigned.map((person) => person.name).join(", ") || "Unassigned"}</Text>
        </View>
        {onPress ? <Feather name="chevron-right" size={17} color={colors.placeholder} /> : null}
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: { backgroundColor: colors.white, borderRadius: 18, borderWidth: 1, borderColor: colors.border, padding: 16, gap: 10 },
  pressed: { opacity: 0.9, transform: [{ scale: 0.995 }] },
  topRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 10 },
  reference: { color: colors.brandDark, fontSize: 11, letterSpacing: 0.5, fontFamily: fonts.extrabold },
  status: { flexDirection: "row", alignItems: "center", gap: 6, borderRadius: 99, paddingHorizontal: 9, paddingVertical: 5 },
  statusDot: { width: 6, height: 6, borderRadius: 3 },
  statusText: { fontSize: 10, fontFamily: fonts.bold },
  name: { color: colors.text, fontSize: 15, fontFamily: fonts.extrabold },
  metaRow: { flexDirection: "row", alignItems: "center", gap: 6 },
  location: { flex: 1, color: colors.textMuted, fontSize: 12, fontFamily: fonts.medium },
  bottomRow: { flexDirection: "row", alignItems: "center", gap: 9, borderTopWidth: 1, borderTopColor: "#F0F3F7", paddingTop: 10 },
  typePill: { backgroundColor: "#F1F6FA", borderRadius: 7, paddingHorizontal: 8, paddingVertical: 5 },
  typeText: { color: "#496276", fontSize: 10, fontFamily: fonts.bold },
  assignment: { flex: 1, flexDirection: "row", alignItems: "center", gap: 5 },
  assignmentText: { flex: 1, color: colors.textMuted, fontSize: 10, fontFamily: fonts.medium },
});
