import { useMutation, useQuery } from "convex/react";
import { Ionicons } from "@expo/vector-icons";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Linking,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";

import { api } from "@/convex/_generated/api";
import type { Id } from "@/convex/_generated/dataModel";
import {
  COMMITMENT_META,
  CONDITION_META,
  SPECIES_META,
  URGENCY_META,
  type CommitmentKind,
} from "@karuna/shared";
import { colors, radius, spacing, statusColor, typography, urgencyColor } from "@karuna/ui";

const HELPLINE = "tel:1962";

export default function CaseDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const caseId = id as Id<"cases">;

  const caseData = useQuery(api.cases.getById, { caseId });
  const commitments = useQuery(api.caseCommitments.listForCase, { caseId });
  const updates = useQuery(api.caseUpdates.listForCase, { caseId });
  const offer = useMutation(api.caseCommitments.offer);
  const setStatus = useMutation(api.cases.setStatus);

  const [busy, setBusy] = useState(false);

  if (caseData === undefined) {
    return (
      <View style={styles.center}>
        <ActivityIndicator color={colors.brand.primary} />
      </View>
    );
  }

  if (caseData === null) {
    return (
      <View style={styles.center}>
        <Text style={styles.title}>Case not found</Text>
        <Pressable onPress={() => router.back()}>
          <Text style={styles.link}>Go back</Text>
        </Pressable>
      </View>
    );
  }

  const canManageStatus = caseData.exactLocation;

  async function commit(kind: CommitmentKind) {
    setBusy(true);
    try {
      await offer({ caseId, kind });
    } catch {
      Alert.alert(
        "Could not record your offer",
        "Sign in first, or you may already have offered to help with this case.",
      );
    } finally {
      setBusy(false);
    }
  }

  return (
    <ScrollView style={{ backgroundColor: colors.brand.subtle }} contentContainerStyle={styles.screen}>
      <View style={styles.badgeRow}>
        <View style={[styles.pill, { backgroundColor: urgencyColor(caseData.urgency) }]}>
          <Text style={styles.pillText}>{URGENCY_META[caseData.urgency].label}</Text>
        </View>
        <View
          style={[
            styles.pill,
            { backgroundColor: statusColor(caseData.status as never) },
          ]}
        >
          <Text style={styles.pillText}>{caseData.status.replace(/_/g, " ")}</Text>
        </View>
        {!caseData.exactLocation && (
          <View style={[styles.pill, { backgroundColor: colors.surface.sunken }]}>
            <Text style={[styles.pillText, { color: colors.text.secondary }]}>
              Approximate
            </Text>
          </View>
        )}
      </View>

      <Text style={styles.title}>{caseData.title}</Text>
      <Text style={styles.meta}>
        {SPECIES_META[caseData.species].label} ·{" "}
        {CONDITION_META[caseData.condition].label} ·{" "}
        {caseData.landmark ?? caseData.address}
      </Text>
      <Text style={styles.body}>{caseData.description}</Text>

      {caseData.urgency === "critical" && (
        <Pressable style={styles.helpline} onPress={() => void Linking.openURL(HELPLINE)}>
          <Ionicons name="call" size={18} color="#fff" />
          <Text style={styles.helplineText}>Call the animal helpline (1962)</Text>
        </Pressable>
      )}

      <Pressable
        onPress={() =>
          router.push(
            `https://www.openstreetmap.org/?mlat=${caseData.geo.lat}&mlon=${caseData.geo.lng}#map=17/${caseData.geo.lat}/${caseData.geo.lng}`,
          )
        }
        style={styles.mapLink}
      >
        <Ionicons name="location-outline" size={16} color={colors.brand.primary} />
        <Text style={styles.mapLinkText}>
          {caseData.exactLocation ? "Open exact location" : "Open approximate location"}
        </Text>
      </Pressable>

      <Text style={styles.sectionTitle}>I can help</Text>
      <View style={styles.chipRow}>
        {(Object.keys(COMMITMENT_META) as CommitmentKind[]).map((kind) => (
          <Pressable
            key={kind}
            disabled={busy}
            onPress={() => void commit(kind)}
            style={({ pressed }) => [styles.chip, pressed && { opacity: 0.7 }]}
          >
            <Text style={styles.chipText}>{COMMITMENT_META[kind].label}</Text>
          </Pressable>
        ))}
      </View>

      <Text style={styles.sectionTitle}>Helping ({commitments?.length ?? 0})</Text>
      {(commitments ?? []).map((commitment) => (
        <View key={commitment._id} style={styles.commitRow}>
          <Text style={styles.commitText}>
            {COMMITMENT_META[commitment.kind].label}
            {commitment.note ? ` — ${commitment.note}` : ""}
          </Text>
          <Text style={styles.commitStatus}>{commitment.status}</Text>
        </View>
      ))}
      {(commitments ?? []).length === 0 && (
        <Text style={styles.muted}>Nobody has offered yet. You could be the first.</Text>
      )}

      <Text style={styles.sectionTitle}>Updates</Text>
      {(updates ?? []).map((update) => (
        <View key={update._id} style={styles.updateRow}>
          <View style={styles.updateDot} />
          <View style={{ flex: 1 }}>
            <Text style={styles.commitText}>
              {update.body ??
                `Status changed${update.statusTo ? ` to ${update.statusTo.replace(/_/g, " ")}` : ""}`}
            </Text>
            <Text style={styles.muted}>
              {update.author?.name ?? "Someone"} ·{" "}
              {new Date(update._creationTime).toLocaleString()}
            </Text>
          </View>
        </View>
      ))}
      {(updates ?? []).length === 0 && <Text style={styles.muted}>No updates yet.</Text>}

      {canManageStatus && (
        <>
          <Text style={styles.sectionTitle}>Update status</Text>
          <View style={styles.chipRow}>
            {(["in_progress", "rescued", "closed_unresolved"] as const).map((next) => (
              <Pressable
                key={next}
                style={styles.chip}
                onPress={async () => {
                  try {
                    await setStatus({ caseId, status: next });
                  } catch {
                    Alert.alert("Could not update", "You may not have rights to change this case.");
                  }
                }}
              >
                <Text style={styles.chipText}>{next.replace(/_/g, " ")}</Text>
              </Pressable>
            ))}
          </View>
        </>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: { padding: spacing.md, gap: spacing.sm },
  center: { flex: 1, alignItems: "center", justifyContent: "center", gap: spacing.sm },
  badgeRow: { flexDirection: "row", gap: spacing.xs, flexWrap: "wrap" },
  pill: { borderRadius: radius.pill, paddingHorizontal: spacing.sm + 2, paddingVertical: 3 },
  pillText: {
    color: "#fff",
    fontSize: 11,
    fontWeight: "700",
    textTransform: "capitalize",
  },
  title: { ...typography.title, color: colors.brand.primary, marginTop: spacing.xs },
  meta: { ...typography.caption, color: colors.text.secondary },
  body: { ...typography.body, color: colors.text.primary, marginTop: spacing.sm },
  helpline: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
    backgroundColor: colors.urgency.critical,
    borderRadius: radius.md,
    padding: spacing.md,
    marginTop: spacing.sm,
  },
  helplineText: { color: "#fff", fontWeight: "700" },
  mapLink: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.xs,
    marginTop: spacing.sm,
  },
  mapLinkText: { ...typography.caption, color: colors.brand.primary, fontWeight: "600" },
  sectionTitle: {
    ...typography.heading,
    color: colors.brand.primary,
    marginTop: spacing.lg,
  },
  chipRow: { flexDirection: "row", flexWrap: "wrap", gap: spacing.sm },
  chip: {
    borderWidth: 1,
    borderColor: colors.surface.border,
    backgroundColor: colors.surface.base,
    borderRadius: radius.pill,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
  },
  chipText: {
    ...typography.caption,
    color: colors.text.primary,
    fontWeight: "600",
    textTransform: "capitalize",
  },
  commitRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    backgroundColor: colors.surface.base,
    borderWidth: 1,
    borderColor: colors.surface.border,
    borderRadius: radius.md,
    padding: spacing.md,
  },
  commitText: { ...typography.caption, color: colors.text.primary, flex: 1 },
  commitStatus: {
    ...typography.caption,
    color: colors.text.secondary,
    textTransform: "uppercase",
    fontSize: 11,
    fontWeight: "700",
  },
  updateRow: { flexDirection: "row", gap: spacing.sm, paddingVertical: spacing.xs },
  updateDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: colors.brand.accent,
    marginTop: 6,
  },
  muted: { ...typography.caption, color: colors.text.secondary },
  link: { ...typography.body, color: colors.brand.primary, fontWeight: "700" },
});
