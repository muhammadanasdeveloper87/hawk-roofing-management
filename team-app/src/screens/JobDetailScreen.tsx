import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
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
import { ApiError } from "../services/auth";
import {
  addJobNote,
  getJob,
  JobStatus,
  TeamJobDetail,
  updateJob,
} from "../services/team-data";
import { colors, fonts } from "../theme";

type JobDetailScreenProps = {
  reference: string;
  onBack: () => void;
};

const statusOptions: Array<{ value: Exclude<JobStatus, "Cancelled By Worker">; icon: React.ComponentProps<typeof Feather>["name"]; tint: string; ink: string }> = [
  { value: "New", icon: "circle", tint: "#EAF5FF", ink: "#1269A8" },
  { value: "In Progress", icon: "tool", tint: "#FFF5E6", ink: "#A65A06" },
  { value: "Needs Approval", icon: "alert-circle", tint: "#F3EDFF", ink: "#6941A5" },
  { value: "Completed", icon: "check-circle", tint: "#EAF8EF", ink: "#207447" },
];

function isRecord(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === "object" && !Array.isArray(value);
}

function labelize(value: string) {
  return value
    .replace(/([a-z0-9])([A-Z])/g, "$1 $2")
    .replace(/[_-]/g, " ")
    .replace(/\b\w/g, (letter) => letter.toUpperCase());
}

function displayValue(value: unknown): string {
  if (value === null || value === undefined || value === "") return "—";
  if (typeof value === "boolean") return value ? "Yes" : "No";
  if (typeof value === "string" || typeof value === "number") return String(value);
  if (Array.isArray(value)) return value.length ? value.map(displayValue).join(", ") : "—";
  if (isRecord(value)) {
    const preferred = value.label ?? value.name ?? value.value ?? value.status;
    if (preferred !== undefined) return displayValue(preferred);
    const parts = Object.entries(value)
      .filter(([, item]) => item !== null && item !== undefined && item !== "")
      .map(([key, item]) => `${labelize(key)}: ${displayValue(item)}`);
    return parts.join(" · ") || "—";
  }
  return String(value);
}

function formatDate(value?: string | null) {
  if (!value) return "—";
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? value : date.toLocaleString();
}

function formatBytes(bytes: number) {
  if (!Number.isFinite(bytes) || bytes <= 0) return "—";
  return bytes < 1024 * 1024 ? `${Math.round(bytes / 1024)} KB` : `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function getTypeRows(job: TeamJobDetail) {
  if (job.type === "Leak") {
    const details = job.leakDetails ?? {};
    const roofSection = isRecord(details.roofSection) ? details.roofSection : null;
    const reporterName = [details.reporterFirstName, details.reporterLastName].filter(Boolean).join(" ");
    return [
      { label: "Reporter", value: reporterName || job.reporter || "—" },
      { label: "Reporter phone", value: details.reporterPhone },
      { label: "Reporter email", value: details.reporterEmail },
      { label: "Severity", value: details.severity },
      { label: "Roof section", value: roofSection?.label ?? roofSection?.name },
    ].filter((row) => row.value !== null && row.value !== undefined && row.value !== "");
  }

  if (job.type === "Roofing PM") {
    const details = job.roofingPmDetails ?? {};
    return [
      { label: "Inspection date", value: details.inspectionDate },
      { label: "Weather", value: details.weather },
      { label: "Roof conditions", value: details.roofConditions },
      { label: "Flashing", value: details.flashingConditions },
      { label: "Walls", value: details.wallConditions },
      { label: "Coping", value: details.copingConditions },
      { label: "Drains", value: details.drainConditions },
      { label: "Repairs made", value: details.repairsMade },
      { label: "Repairs count", value: details.repairsCount },
      { label: "Comments", value: details.comments },
    ].filter((row) => row.value !== null && row.value !== undefined && row.value !== "");
  }

  if (job.type === "HVAC PM") {
    const details = job.hvacPmVisit ?? {};
    const unit = isRecord(details.hvacUnit) ? details.hvacUnit : null;
    return [
      { label: "Visit date", value: details.visitDate },
      { label: "HVAC unit", value: unit?.name },
      { label: "Checklist", value: details.checklist },
      { label: "Comments", value: details.comments },
    ].filter((row) => row.value !== null && row.value !== undefined && row.value !== "");
  }

  if (job.type === "Custom Assignment") {
    const details = job.customDetails ?? {};
    return [
      { label: "Title", value: details.title ?? job.projectName },
      { label: "Description", value: details.description ?? job.description },
    ].filter((row) => row.value !== null && row.value !== undefined && row.value !== "");
  }

  return [];
}

export default function JobDetailScreen({ reference, onBack }: JobDetailScreenProps) {
  const [job, setJob] = useState<TeamJobDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [loadError, setLoadError] = useState("");
  const [accessRevoked, setAccessRevoked] = useState(false);
  const [noteDraft, setNoteDraft] = useState("");
  const [savingNote, setSavingNote] = useState(false);
  const [savingStatus, setSavingStatus] = useState<JobStatus | null>(null);
  const [actionError, setActionError] = useState("");
  const [actionMessage, setActionMessage] = useState("");

  const load = useCallback(async (refresh = false) => {
    if (refresh) setRefreshing(true);
    else setLoading(true);
    setLoadError("");
    setAccessRevoked(false);
    try {
      const result = await getJob(reference);
      setJob(result);
    } catch (error) {
      const message = error instanceof Error ? error.message : "Unable to load this job.";
      setLoadError(message);
      setAccessRevoked(error instanceof ApiError && error.status === 403 && /no longer have access|access this job/i.test(message));
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [reference]);

  useEffect(() => { void load(); }, [load]);

  const typeRows = useMemo(() => job ? getTypeRows(job) : [], [job]);
  const reportPhotos = useMemo(
    () => job?.type === "Leak" ? job.photos.filter((photo) => photo.category === "REPORT") : [],
    [job],
  );
  const workPhotos = useMemo(
    () => job?.type === "Leak" ? job.photos.filter((photo) => photo.category !== "REPORT") : job?.photos ?? [],
    [job],
  );
  const existingWorkNote = useMemo(() => {
    const stored = job?.workNote?.trim() ?? "";
    if (!stored || !job?.notes.length) return stored;
    const appendedNotes = [...job.notes].reverse().map((note) => note.text).join("\n\n");
    return appendedNotes && stored.endsWith(appendedNotes)
      ? stored.slice(0, stored.length - appendedNotes.length).trim()
      : "";
  }, [job]);

  const changeStatus = async (status: Exclude<JobStatus, "Cancelled By Worker">) => {
    if (!job || job.status === status || savingStatus) return;
    setSavingStatus(status);
    setActionError("");
    setActionMessage("");
    try {
      const updated = await updateJob(job.reference, { status });
      setJob(updated);
      setActionMessage(`Status updated to ${status}.`);
    } catch (error) {
      const message = error instanceof Error ? error.message : "Unable to update the job status.";
      setActionError(message);
      if (error instanceof ApiError && error.status === 403 && /no longer have access|access this job/i.test(message)) {
        setAccessRevoked(true);
      }
    } finally {
      setSavingStatus(null);
    }
  };

  const saveNote = async () => {
    if (!job || !noteDraft.trim() || savingNote) return;
    setSavingNote(true);
    setActionError("");
    setActionMessage("");
    try {
      const updated = await addJobNote(job.reference, noteDraft.trim());
      setJob(updated);
      setNoteDraft("");
      setActionMessage("Work note saved to the job history.");
    } catch (error) {
      const message = error instanceof Error ? error.message : "Unable to save this work note.";
      setActionError(message);
      if (error instanceof ApiError && error.status === 403 && /no longer have access|access this job/i.test(message)) {
        setAccessRevoked(true);
      }
    } finally {
      setSavingNote(false);
    }
  };

  if (loading) return <AppLoading message="Opening job details…" />;

  if (accessRevoked || (!job && loadError)) {
    return (
      <View style={styles.blockedScreen}>
        <View style={styles.blockedIcon}><Feather name={accessRevoked ? "lock" : "alert-circle"} size={25} color={colors.dangerText} /></View>
        <Text style={styles.blockedTitle}>{accessRevoked ? "Job access changed" : "Unable to open this job"}</Text>
        <Text style={styles.blockedText}>{loadError || actionError || "This job is no longer available to your account."}</Text>
        <Pressable onPress={onBack} style={styles.primaryButton}><Text style={styles.primaryButtonText}>Back to jobs</Text></Pressable>
        {!accessRevoked ? <Pressable onPress={() => void load()} style={styles.retryButton}><Text style={styles.retryButtonText}>Try again</Text></Pressable> : null}
      </View>
    );
  }

  if (!job) return null;

  const assignment = job.isAllTeam
    ? "All Team"
    : job.assigned.map((person) => person.name).filter(Boolean).join(", ") || "No assigned Workers";

  return (
    <KeyboardAvoidingView style={styles.screen} behavior={Platform.OS === "ios" ? "padding" : undefined}>
      <ScrollView
        contentContainerStyle={styles.content}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => void load(true)} tintColor={colors.brand} />}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <Pressable onPress={onBack} style={styles.backButton} accessibilityRole="button" accessibilityLabel="Back to jobs">
          <Feather name="arrow-left" size={17} color={colors.brandDark} />
          <Text style={styles.backText}>Back to jobs</Text>
        </Pressable>

        <View style={styles.heroCard}>
          <View style={styles.heroTop}>
            <View style={styles.referencePill}><Text style={styles.referenceText}>{job.reference}</Text></View>
            <Text style={styles.typeText}>{job.type}</Text>
          </View>
          <Text style={styles.title}>{job.projectName || job.type}</Text>
          <View style={styles.heroMeta}><Feather name="map-pin" size={14} color={colors.textMuted} /><Text style={styles.heroMetaText}>{job.location || "Location not provided"}</Text></View>
          <View style={styles.heroBottom}>
            <StatusPill status={job.status} />
            <Text style={styles.updatedText}>Updated {job.updated}</Text>
          </View>
        </View>

        {actionError ? <Notice tone="error" message={actionError} /> : null}
        {actionMessage ? <Notice tone="success" message={actionMessage} /> : null}

        <Section title="Update status" icon="activity" subtitle="Set the current job status. Each change is recorded in the job diary.">
          <View style={styles.statusGrid}>
            {statusOptions.map((option) => {
              const active = job.status === option.value;
              const busy = savingStatus === option.value;
              return (
                <Pressable
                  key={option.value}
                  disabled={Boolean(savingStatus) || active}
                  onPress={() => void changeStatus(option.value)}
                  style={[styles.statusAction, active && { backgroundColor: option.tint, borderColor: option.ink }, (Boolean(savingStatus) && !busy) && styles.disabledAction]}
                  accessibilityRole="button"
                  accessibilityState={{ selected: active, disabled: Boolean(savingStatus) || active }}
                >
                  {busy ? <ActivityIndicator color={option.ink} size="small" /> : <Feather name={option.icon} size={16} color={option.ink} />}
                  <Text style={[styles.statusActionText, { color: option.ink }]}>{busy ? "Saving…" : option.value}</Text>
                  {active ? <Feather name="check" size={14} color={option.ink} /> : null}
                </Pressable>
              );
            })}
          </View>
        </Section>

        <Section title="Job overview" icon="clipboard">
          <InfoRow label="Client" value={job.client || "—"} />
          <InfoRow label="Site" value={job.building?.name || job.location || "—"} />
          <InfoRow label="Address" value={job.building?.address || "—"} />
          <InfoRow label="Manager" value={job.manager?.name || "Not assigned"} />
          <InfoRow label="Assigned Workers" value={assignment} />
          <InfoRow label="Reported" value={job.date?.replace(/^Reported\s*/i, "") || "—"} />
          <InfoRow label="Reported by" value={job.reporter || job.createdByName || "—"} last />
        </Section>

        {job.description ? <Section title="Description" icon="file-text"><Text style={styles.bodyText}>{job.description}</Text></Section> : null}

        {typeRows.length ? (
          <Section title={`${job.type} details`} icon="clipboard">
            {typeRows.map((row, index) => <InfoRow key={row.label} label={row.label} value={displayValue(row.value)} last={index === typeRows.length - 1} />)}
          </Section>
        ) : null}

        <Section title="Work accomplished" icon="edit-3" subtitle="Add a progress note. The original report remains unchanged.">
          {existingWorkNote ? <View style={styles.legacyWorkNote}><Text style={styles.legacyWorkNoteLabel}>Previously recorded</Text><Text style={styles.bodyText}>{existingWorkNote}</Text></View> : null}
          <TextInput
            value={noteDraft}
            onChangeText={setNoteDraft}
            placeholder="Describe work completed, findings or next steps…"
            placeholderTextColor={colors.placeholder}
            style={styles.noteInput}
            multiline
            textAlignVertical="top"
            maxLength={4000}
            editable={!savingNote}
            accessibilityLabel="Work accomplished note"
          />
          <View style={styles.noteFooter}>
            <Text style={styles.characterCount}>{noteDraft.length}/4000</Text>
            <Pressable onPress={() => void saveNote()} disabled={!noteDraft.trim() || savingNote} style={[styles.primaryButton, (!noteDraft.trim() || savingNote) && styles.disabledButton]}>
              {savingNote ? <ActivityIndicator color={colors.white} size="small" /> : <Feather name="send" size={15} color={colors.white} />}
              <Text style={styles.primaryButtonText}>{savingNote ? "Saving…" : "Save note"}</Text>
            </Pressable>
          </View>
          {job.notes.length ? (
            <View style={styles.noteList}>
              {job.notes.map((note) => (
                <View key={note.id} style={styles.noteCard}>
                  <View style={styles.noteCardHeader}><Text style={styles.noteAuthor}>{note.author}</Text><Text style={styles.noteDate}>{formatDate(note.createdAt)}</Text></View>
                  <Text style={styles.bodyText}>{note.text}</Text>
                  {note.editedAt ? <Text style={styles.editedText}>Edited {formatDate(note.editedAt)}</Text> : null}
                </View>
              ))}
            </View>
          ) : <EmptyText text="No work notes have been added yet." />}
        </Section>

        <Section title="Photos and documents" icon="paperclip" subtitle="Original report photos are read-only for Managers and Workers. Work uploads are listed separately.">
          {job.type === "Leak" ? <Text style={styles.subsectionLabel}>Original report photos ({reportPhotos.length})</Text> : null}
          {job.type === "Leak" && reportPhotos.length ? reportPhotos.map((photo) => <FileRow key={photo.id} name={photo.filename} detail={`Original report · ${formatBytes(photo.size)}`} icon="image" />) : null}
          {job.type === "Leak" && !reportPhotos.length ? <EmptyText text="No original report photos." /> : null}
          <Text style={[styles.subsectionLabel, job.type === "Leak" && styles.subsectionSpaced]}>{job.type === "Leak" ? "Work photos" : "Job photos"} ({workPhotos.length})</Text>
          {workPhotos.length ? workPhotos.map((photo) => <FileRow key={photo.id} name={photo.filename} detail={`Work photo · ${formatBytes(photo.size)}`} icon="image" />) : <EmptyText text="No work photos uploaded." />}
          <Text style={[styles.subsectionLabel, styles.subsectionSpaced]}>Documents ({job.attachments.length})</Text>
          {job.attachments.length ? job.attachments.map((file) => <FileRow key={file.id} name={file.filename} detail={`${file.uploadedByName || "Team upload"} · ${formatBytes(file.size)}`} icon="file-text" />) : <EmptyText text="No work documents uploaded." />}
        </Section>

        <Section title="Recent activity" icon="clock">
          {job.diary.length ? job.diary.slice(0, 12).map((entry) => (
            <View key={entry.id} style={styles.activityRow}>
              <View style={styles.activityDot} />
              <View style={styles.activityCopy}>
                <Text style={styles.activityText}>{entry.text}</Text>
                <Text style={styles.activityMeta}>{entry.author} · {formatDate(entry.time)}</Text>
              </View>
            </View>
          )) : <EmptyText text="No activity has been recorded yet." />}
        </Section>

        {job.completedAt ? <View style={styles.completionCard}><Feather name="check-circle" size={17} color="#247C4C" /><Text style={styles.completionText}>Completed by {job.completedByName || "team member"} · {formatDate(job.completedAt)}</Text></View> : null}
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

function Section({ title, icon, subtitle, children }: { title: string; icon: React.ComponentProps<typeof Feather>["name"]; subtitle?: string; children: React.ReactNode }) {
  return (
    <View style={styles.section}>
      <View style={styles.sectionHeading}>
        <View style={styles.sectionIcon}><Feather name={icon} size={16} color={colors.brandDark} /></View>
        <View style={styles.sectionHeadingCopy}><Text style={styles.sectionTitle}>{title}</Text>{subtitle ? <Text style={styles.sectionSubtitle}>{subtitle}</Text> : null}</View>
      </View>
      <View style={styles.sectionBody}>{children}</View>
    </View>
  );
}

function InfoRow({ label, value, last = false }: { label: string; value: string; last?: boolean }) {
  return (
    <View style={[styles.infoRow, last && styles.infoRowLast]}>
      <Text style={styles.infoLabel}>{label}</Text>
      <Text style={styles.infoValue}>{value}</Text>
    </View>
  );
}

function FileRow({ name, detail, icon }: { name: string; detail: string; icon: React.ComponentProps<typeof Feather>["name"] }) {
  return (
    <View style={styles.fileRow}>
      <View style={styles.fileIcon}><Feather name={icon} size={15} color={colors.brandDark} /></View>
      <View style={styles.fileCopy}><Text numberOfLines={1} style={styles.fileName}>{name}</Text><Text style={styles.fileDetail}>{detail}</Text></View>
    </View>
  );
}

function StatusPill({ status }: { status: JobStatus }) {
  const item = statusOptions.find((option) => option.value === status);
  const tint = item?.tint ?? "#F1F3F5";
  const ink = item?.ink ?? "#586574";
  return <View style={[styles.statusPill, { backgroundColor: tint }]}><View style={[styles.statusDot, { backgroundColor: ink }]} /><Text style={[styles.statusPillText, { color: ink }]}>{status}</Text></View>;
}

function Notice({ tone, message }: { tone: "success" | "error"; message: string }) {
  const success = tone === "success";
  return <View style={[styles.notice, success ? styles.successNotice : styles.errorNotice]}><Feather name={success ? "check-circle" : "alert-circle"} size={15} color={success ? "#247C4C" : colors.dangerText} /><Text style={[styles.noticeText, { color: success ? "#247C4C" : colors.dangerText }]}>{message}</Text></View>;
}

function EmptyText({ text }: { text: string }) {
  return <Text style={styles.emptyText}>{text}</Text>;
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.screenBg },
  content: { padding: 18, paddingBottom: 34, gap: 14 },
  backButton: { alignSelf: "flex-start", flexDirection: "row", alignItems: "center", gap: 7, paddingVertical: 7, paddingRight: 12 },
  backText: { color: colors.brandDark, fontSize: 12, fontFamily: fonts.bold },
  heroCard: { padding: 18, borderRadius: 20, backgroundColor: colors.white, borderWidth: 1, borderColor: colors.border, gap: 9 },
  heroTop: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 10 },
  referencePill: { paddingHorizontal: 10, paddingVertical: 6, borderRadius: 8, backgroundColor: "#E8F5FC" },
  referenceText: { color: colors.brandDark, fontSize: 11, fontFamily: fonts.extrabold, letterSpacing: 0.4 },
  typeText: { color: colors.textMuted, fontSize: 11, fontFamily: fonts.bold },
  title: { color: colors.text, fontSize: 21, lineHeight: 28, fontFamily: fonts.extrabold },
  heroMeta: { flexDirection: "row", alignItems: "center", gap: 7 },
  heroMetaText: { flex: 1, color: colors.textMuted, fontSize: 12, fontFamily: fonts.medium },
  heroBottom: { paddingTop: 9, marginTop: 2, borderTopWidth: 1, borderTopColor: "#F0F3F7", flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 8 },
  updatedText: { color: colors.textMuted, fontSize: 10, fontFamily: fonts.medium },
  statusPill: { alignSelf: "flex-start", flexDirection: "row", alignItems: "center", gap: 6, borderRadius: 999, paddingHorizontal: 10, paddingVertical: 6 },
  statusDot: { width: 6, height: 6, borderRadius: 3 },
  statusPillText: { fontSize: 10, fontFamily: fonts.bold },
  section: { padding: 16, borderRadius: 18, backgroundColor: colors.white, borderWidth: 1, borderColor: colors.border, gap: 14 },
  sectionHeading: { flexDirection: "row", alignItems: "center", gap: 10 },
  sectionIcon: { width: 34, height: 34, borderRadius: 11, backgroundColor: "#E8F5FC", alignItems: "center", justifyContent: "center" },
  sectionHeadingCopy: { flex: 1 },
  sectionTitle: { color: colors.text, fontSize: 14, fontFamily: fonts.extrabold },
  sectionSubtitle: { marginTop: 3, color: colors.textMuted, fontSize: 10, lineHeight: 15, fontFamily: fonts.medium },
  sectionBody: { gap: 0 },
  statusGrid: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  statusAction: { minHeight: 44, width: "48%", flexGrow: 1, borderRadius: 12, borderWidth: 1, borderColor: colors.border, paddingHorizontal: 10, paddingVertical: 9, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 7 },
  statusActionText: { fontSize: 10, fontFamily: fonts.bold, flexShrink: 1 },
  disabledAction: { opacity: 0.45 },
  infoRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "flex-start", gap: 14, paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: "#F0F3F7" },
  infoRowLast: { borderBottomWidth: 0, paddingBottom: 0 },
  infoLabel: { flex: 0.85, color: colors.textMuted, fontSize: 11, lineHeight: 16, fontFamily: fonts.medium },
  infoValue: { flex: 1.15, color: colors.text, textAlign: "right", fontSize: 11, lineHeight: 16, fontFamily: fonts.bold },
  bodyText: { color: colors.text, fontSize: 12, lineHeight: 19, fontFamily: fonts.medium },
  legacyWorkNote: { padding: 12, borderRadius: 12, backgroundColor: "#F4F8FB", gap: 5 },
  legacyWorkNoteLabel: { color: colors.textMuted, fontSize: 10, fontFamily: fonts.extrabold, letterSpacing: 0.4, textTransform: "uppercase" },
  noteInput: { minHeight: 108, borderRadius: 13, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.inputBg, padding: 12, color: colors.text, fontSize: 12, lineHeight: 18, fontFamily: fonts.medium },
  noteFooter: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 10, paddingTop: 9 },
  characterCount: { color: colors.textMuted, fontSize: 10, fontFamily: fonts.medium },
  primaryButton: { minHeight: 40, borderRadius: 11, backgroundColor: colors.brandDark, paddingHorizontal: 14, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 7 },
  primaryButtonText: { color: colors.white, fontSize: 11, fontFamily: fonts.extrabold },
  disabledButton: { opacity: 0.45 },
  noteList: { marginTop: 14, gap: 9 },
  noteCard: { padding: 12, borderRadius: 12, backgroundColor: "#F7FAFC", borderWidth: 1, borderColor: "#EAF0F5", gap: 7 },
  noteCardHeader: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 8 },
  noteAuthor: { flex: 1, color: colors.text, fontSize: 10, fontFamily: fonts.extrabold },
  noteDate: { color: colors.textMuted, fontSize: 9, fontFamily: fonts.medium },
  editedText: { color: colors.textMuted, fontSize: 9, fontFamily: fonts.medium, fontStyle: "italic" },
  emptyText: { color: colors.textMuted, fontSize: 10, lineHeight: 16, fontFamily: fonts.medium, paddingVertical: 6 },
  subsectionLabel: { color: colors.brandDark, fontSize: 10, fontFamily: fonts.extrabold, paddingVertical: 7 },
  subsectionSpaced: { marginTop: 10, borderTopWidth: 1, borderTopColor: "#F0F3F7", paddingTop: 12 },
  fileRow: { flexDirection: "row", alignItems: "center", gap: 10, paddingVertical: 9, borderBottomWidth: 1, borderBottomColor: "#F4F6F8" },
  fileIcon: { width: 31, height: 31, borderRadius: 10, backgroundColor: "#EAF5FB", alignItems: "center", justifyContent: "center" },
  fileCopy: { flex: 1, gap: 2 },
  fileName: { color: colors.text, fontSize: 11, fontFamily: fonts.bold },
  fileDetail: { color: colors.textMuted, fontSize: 9, fontFamily: fonts.medium },
  activityRow: { flexDirection: "row", alignItems: "flex-start", gap: 10, paddingBottom: 13 },
  activityDot: { width: 8, height: 8, borderRadius: 4, backgroundColor: colors.brand, marginTop: 4 },
  activityCopy: { flex: 1, gap: 4 },
  activityText: { color: colors.text, fontSize: 11, lineHeight: 16, fontFamily: fonts.medium },
  activityMeta: { color: colors.textMuted, fontSize: 9, fontFamily: fonts.medium },
  completionCard: { flexDirection: "row", alignItems: "center", gap: 9, padding: 13, borderRadius: 13, backgroundColor: "#EAF8EF", borderWidth: 1, borderColor: "#CDEBD8" },
  completionText: { flex: 1, color: "#247C4C", fontSize: 10, lineHeight: 15, fontFamily: fonts.bold },
  notice: { borderRadius: 12, padding: 11, flexDirection: "row", alignItems: "flex-start", gap: 8 },
  successNotice: { backgroundColor: "#EAF8EF" },
  errorNotice: { backgroundColor: "#FFF1F2" },
  noticeText: { flex: 1, fontSize: 10, lineHeight: 15, fontFamily: fonts.medium },
  blockedScreen: { flex: 1, justifyContent: "center", alignItems: "center", padding: 28, backgroundColor: colors.screenBg, gap: 11 },
  blockedIcon: { width: 58, height: 58, borderRadius: 20, backgroundColor: "#FFF1F2", alignItems: "center", justifyContent: "center" },
  blockedTitle: { color: colors.text, fontSize: 19, fontFamily: fonts.extrabold, textAlign: "center" },
  blockedText: { color: colors.textMuted, fontSize: 12, lineHeight: 18, fontFamily: fonts.medium, textAlign: "center" },
  retryButton: { paddingVertical: 9, paddingHorizontal: 16 },
  retryButtonText: { color: colors.brandDark, fontSize: 11, fontFamily: fonts.bold },
});
