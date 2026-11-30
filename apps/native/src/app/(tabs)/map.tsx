import { useQuery } from "convex/react";
import { useRouter } from "expo-router";
import * as Location from "expo-location";
import { useEffect, useState } from "react";
import { ActivityIndicator, StyleSheet, Text, View } from "react-native";
import MapView, { Marker, PROVIDER_DEFAULT } from "react-native-maps";

import { api } from "@/convex/_generated/api";
import { colors, radius, spacing, typography, urgencyColor } from "@karuna/ui";

const FALLBACK_CENTER = { lat: 12.9716, lng: 77.5946 };

export default function MapScreen() {
  const router = useRouter();
  const [center, setCenter] = useState(FALLBACK_CENTER);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== "granted") return;
      const position = await Location.getCurrentPositionAsync({
        accuracy: Location.Accuracy.Balanced,
      });
      if (cancelled) return;
      setCenter({ lat: position.coords.latitude, lng: position.coords.longitude });
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const cases = useQuery(api.cases.nearby, { center, radiusKm: 15, limit: 100 });

  return (
    <View style={styles.screen}>
      <MapView
        provider={PROVIDER_DEFAULT}
        style={StyleSheet.absoluteFill}
        initialRegion={{
          latitude: center.lat,
          longitude: center.lng,
          latitudeDelta: 0.12,
          longitudeDelta: 0.12,
        }}
      >
        {(cases ?? []).map((caseItem) => (
          <Marker
            key={caseItem._id}
            coordinate={{ latitude: caseItem.geo.lat, longitude: caseItem.geo.lng }}
            pinColor={urgencyColor(caseItem.urgency)}
            title={caseItem.title}
            description={
              caseItem.exactLocation ? caseItem.address : "Approximate location"
            }
            onCalloutPress={() => router.push(`/case/${caseItem._id}`)}
          />
        ))}
      </MapView>

      {cases === undefined && (
        <View style={styles.loading}>
          <ActivityIndicator color={colors.brand.primary} />
        </View>
      )}

      <View style={styles.legend}>
        <Text style={styles.legendTitle}>
          {cases?.length ?? 0} cases nearby
        </Text>
        <View style={styles.legendRow}>
          {(["critical", "high", "medium", "low"] as const).map((level) => (
            <View key={level} style={styles.legendItem}>
              <View
                style={[styles.dot, { backgroundColor: urgencyColor(level) }]}
              />
              <Text style={styles.legendLabel}>{level}</Text>
            </View>
          ))}
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  loading: {
    ...StyleSheet.absoluteFill,
    alignItems: "center",
    justifyContent: "center",
  },
  legend: {
    position: "absolute",
    left: spacing.md,
    right: spacing.md,
    bottom: spacing.lg,
    backgroundColor: colors.surface.base,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.surface.border,
    padding: spacing.md,
  },
  legendTitle: { ...typography.heading, color: colors.brand.primary },
  legendRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: spacing.md,
    marginTop: spacing.sm,
  },
  legendItem: { flexDirection: "row", alignItems: "center", gap: spacing.xs },
  dot: { width: 10, height: 10, borderRadius: 5 },
  legendLabel: {
    fontSize: 12,
    color: colors.text.secondary,
    textTransform: "capitalize",
  },
});
