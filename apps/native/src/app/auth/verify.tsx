import { useSignInWithEmailMagicLink } from "@convex-dev/auth/methods/email-magic-link/react";
import { useLocalSearchParams, useRouter } from "expo-router";
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from "react-native";

import { api } from "@/convex/_generated/api";
import { colors, radius, spacing, typography } from "@karuna/ui";

/**
 * Landing route for the emailed sign-in link on a device
 * (`https://<web>/auth/verify?code=…` via universal link, or
 * `karuna://auth/verify?code=…`).
 *
 * The secret that pairs with the code was written to secure storage when the
 * link was requested from this app, so the exchange has to happen here rather
 * than in the browser the link might otherwise open in.
 */
export default function VerifyScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{ code?: string }>();

  if (typeof params.code !== "string" || params.code.length === 0) {
    return (
      <View style={styles.screen}>
        <Text style={styles.title}>This link is incomplete</Text>
        <Text style={styles.body}>Request a new sign-in link from the app.</Text>
        <Pressable style={styles.button} onPress={() => router.replace("/signin")}>
          <Text style={styles.buttonText}>Back to sign in</Text>
        </Pressable>
      </View>
    );
  }

  return <VerifyWithCode emailCode={params.code} />;
}

function VerifyWithCode({ emailCode }: { emailCode: string }) {
  const router = useRouter();
  const state = useSignInWithEmailMagicLink(api.auth, { emailCode });

  if (state.status === "loading") {
    return (
      <View style={styles.screen}>
        <ActivityIndicator color={colors.brand.primary} />
        <Text style={styles.title}>Signing you in…</Text>
      </View>
    );
  }

  if (state.status === "complete") {
    return (
      <View style={styles.screen}>
        <Text style={styles.title}>You are signed in</Text>
        <Pressable style={styles.button} onPress={() => router.replace("/")}>
          <Text style={styles.buttonText}>Continue</Text>
        </Pressable>
      </View>
    );
  }

  const message =
    state.userError.error === "MISSING_SECRET"
      ? "Open this link on the device where you asked for it, or request a new one in the app."
      : state.userError.error === "INCORRECT_CODE"
        ? "This is not the newest link. Use the latest email we sent."
        : "This link is no longer valid.";

  return (
    <View style={styles.screen}>
      <Text style={styles.title}>Could not sign you in</Text>
      <Text style={styles.body}>{message}</Text>
      <Pressable style={styles.button} onPress={() => router.replace("/signin")}>
        <Text style={styles.buttonText}>Request a new link</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: colors.brand.subtle,
    alignItems: "center",
    justifyContent: "center",
    padding: spacing.lg,
    gap: spacing.md,
  },
  title: { ...typography.title, color: colors.brand.primary, textAlign: "center" },
  body: { ...typography.body, color: colors.text.secondary, textAlign: "center" },
  button: {
    backgroundColor: colors.brand.primary,
    borderRadius: radius.pill,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
  },
  buttonText: { color: "#fff", fontWeight: "700" },
});
