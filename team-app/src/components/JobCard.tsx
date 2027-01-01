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
  const location = job.building?.name || job.location || "Location not provided";
  const sectionName = job.sectionName?.trim();
  const assignmentLabel = job.isAllTeam
    ? "All Team"
    : job.assigned?.map((person) => person.name).filter(Boolean).join(", ") || "Unassigned";

  return (
    <Pressable onPress={onPress} disabled={!onPress} accessibilityRole={onPress ? "button" : undefined} accessibilityLabel={`${job.reference}, ${job.type}, ${job.status}, ${location}${sectionName ? `, ${sectionName}` : ""}`} style={({ pressed }) => [styles.card, pressed && styles.pressed]}>
      <View style={styles.topRow}>
        <View style={styles.referenceRow}>
          <Feather name="hash" size={12} color={colors.brandDark} />
          <Text style={styles.reference}>{job.reference}</Text>
        </View>
        <View style={[styles.status, { backgroundColor: status.background }]}>
          <View style={[styles.statusDot, { backgroundColor: status.dot }]} />
          <Text style={[styles.statusText, { color: status.color }]}>{job.status}</Text>
        </View>
      </View>

      <Text numberOfLines={1} style={styles.name}>{job.projectName || job.type}</Text>

      <View style={styles.metaRow}>
        <Feather name="map-pin" size={13} color={colors.textMuted} />
        <Text numberOfLines={1} style={styles.location}>{location}</Text>
      </View>
      {sectionName ? (
        <View style={styles.metaRow}>
          <Feather name="layers" size={13} color={colors.textMuted} />
          <Text numberOfLines={1} style={styles.section}>{sectionName}</Text>
        </View>
      ) : null}

      <View style={styles.bottomRow}>
        <View style={styles.typePill}><Text numberOfLines={1} style={styles.typeText}>{job.type}</Text></View>
        <View style={styles.assignment}>
          <Feather name="users" size={13} color={colors.textMuted} />
          <Text numberOfLines={1} style={styles.assignmentText}>{assignmentLabel}</Text>
        </View>
        {onPress ? <Feather name="chevron-right" size={17} color={colors.placeholder} /> : null}
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: { backgroundColor: colors.white, borderRadius: 18, borderWidth: 1, borderColor: colors.border, padding: 15, gap: 9 },
  pressed: { opacity: 0.9, transform: [{ scale: 0.995 }] },
  topRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 10 },
  referenceRow: { flexDirection: "row", alignItems: "center", gap: 3 },
  reference: { color: colors.brandDark, fontSize: 11, letterSpacing: 0.35, fontFamily: fonts.extrabold },
  status: { flexDirection: "row", alignItems: "center", gap: 6, borderRadius: 99, paddingHorizontal: 9, paddingVertical: 5 },
  statusDot: { width: 6, height: 6, borderRadius: 3 },
  statusText: { fontSize: 10, fontFamily: fonts.bold },
  name: { color: colors.text, fontSize: 14, lineHeight: 19, fontFamily: fonts.extrabold },
  metaRow: { flexDirection: "row", alignItems: "center", gap: 6 },
  location: { flex: 1, color: colors.textMuted, fontSize: 11, fontFamily: fonts.medium },
  section: { flex: 1, color: "#536D7E", fontSize: 10, fontFamily: fonts.semibold },
  bottomRow: { flexDirection: "row", alignItems: "center", gap: 9, borderTopWidth: 1, borderTopColor: "#F0F3F7", paddingTop: 9, marginTop: 1 },
  typePill: { maxWidth: 115, backgroundColor: "#F1F6FA", borderRadius: 7, paddingHorizontal: 8, paddingVertical: 5 },
  typeText: { color: "#496276", fontSize: 9, fontFamily: fonts.bold },
  assignment: { flex: 1, flexDirection: "row", alignItems: "center", gap: 5 },
  assignmentText: { flex: 1, color: colors.textMuted, fontSize: 9, fontFamily: fonts.medium },
});
