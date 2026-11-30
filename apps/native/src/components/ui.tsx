import { Text, View, type ViewProps } from "react-native";

import { colors, radius, spacing, typography } from "@karuna/ui";

export function Card({ style, ...props }: ViewProps) {
  return (
    <View
      {...props}
      style={[
        {
          backgroundColor: colors.surface.base,
          borderRadius: radius.lg,
          borderWidth: 1,
          borderColor: colors.surface.border,
          padding: spacing.md,
        },
        style,
      ]}
    />
  );
}

export function Badge({ label, color }: { label: string; color: string }) {
  return (
    <View
      style={{
        backgroundColor: color,
        borderRadius: radius.pill,
        paddingHorizontal: spacing.sm + 2,
        paddingVertical: 2,
        alignSelf: "flex-start",
      }}
    >
      <Text style={{ color: colors.text.inverse, fontSize: 11, fontWeight: "700" }}>
        {label.toUpperCase()}
      </Text>
    </View>
  );
}

export function EmptyState({ title, body }: { title: string; body: string }) {
  return (
    <View
      style={{
        borderWidth: 1,
        borderStyle: "dashed",
        borderColor: colors.surface.border,
        borderRadius: radius.lg,
        padding: spacing.lg,
        alignItems: "center",
      }}
    >
      <Text style={{ ...typography.heading, color: colors.brand.primary }}>{title}</Text>
      <Text
        style={{
          ...typography.caption,
          color: colors.text.secondary,
          textAlign: "center",
          marginTop: spacing.xs,
        }}
      >
        {body}
      </Text>
    </View>
  );
}
