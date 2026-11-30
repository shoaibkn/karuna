import { useSendEmailMagicLink } from "@convex-dev/auth/methods/email-magic-link/react";
import { useSignInWithGoogle } from "@convex-dev/auth/methods/google/react";
import { useRouter } from "expo-router";
import { useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";

import { api } from "@/convex/_generated/api";
import { runMobileOAuth, OAUTH_CALLBACK_URL } from "@/lib/oauth";
import { colors, radius, spacing, typography } from "@karuna/ui";

export default function SignInScreen() {
  const router = useRouter();
  const { sendMagicLink, pending } = useSendEmailMagicLink(api.auth);
  const { signIn: signInWithGoogle } = useSignInWithGoogle(api.auth);

  const [email, setEmail] = useState("");
  const [sentTo, setSentTo] = useState<string | null>(null);
  const [googleBusy, setGoogleBusy] = useState(false);

  return (
    <View style={styles.screen}>
      <Text style={styles.eyebrow}>KARUNA</Text>
      <Text style={styles.title}>Sign in</Text>
      <Text style={styles.subtitle}>
        Report an animal, follow a rescue, or offer to help.
      </Text>

      <Pressable
        disabled={googleBusy}
        style={[styles.primaryButton, googleBusy && { opacity: 0.6 }]}
        onPress={async () => {
          setGoogleBusy(true);
          const result = await runMobileOAuth(
            () => signInWithGoogle({ redirectTo: OAUTH_CALLBACK_URL }),
            (args) => signInWithGoogle(args),
          );
          setGoogleBusy(false);

          if (result.status === "complete") {
            router.back();
            return;
          }
          if (result.status === "error") {
            Alert.alert("Google sign-in failed", result.message);
          }
        }}
      >
        {googleBusy ? (
          <ActivityIndicator color="#fff" />
        ) : (
          <Text style={styles.primaryButtonText}>Continue with Google</Text>
        )}
      </Pressable>

      <View style={styles.dividerRow}>
        <View style={styles.divider} />
        <Text style={styles.dividerText}>or</Text>
        <View style={styles.divider} />
      </View>

      {sentTo === null ? (
        <>
          <Text style={styles.label}>Email address</Text>
          <TextInput
            value={email}
            onChangeText={setEmail}
            placeholder="you@example.com"
            autoCapitalize="none"
            keyboardType="email-address"
            style={styles.input}
            placeholderTextColor="#A8A49A"
          />
          <Pressable
            disabled={pending || email.length < 5}
            style={[
              styles.outlineButton,
              (pending || email.length < 5) && { opacity: 0.5 },
            ]}
            onPress={async () => {
              const result = await sendMagicLink({ email });
              if (result.success) {
                setSentTo(email);
                return;
              }
              Alert.alert(
                "Could not send the link",
                result.userError.error === "INVALID_EMAIL"
                  ? "That email address does not look valid."
                  : "Too many attempts. Please wait and try again.",
              );
            }}
          >
            <Text style={styles.outlineButtonText}>
              {pending ? "Sending…" : "Email me a sign-in link"}
            </Text>
          </Pressable>
        </>
      ) : (
        <View style={styles.sentCard}>
          <Text style={styles.sentTitle}>Check your inbox</Text>
          <Text style={styles.subtitle}>
            We sent a link to {sentTo}. Open it on this phone to finish signing in.
          </Text>
          <Pressable onPress={() => router.back()}>
            <Text style={styles.link}>Done</Text>
          </Pressable>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: colors.brand.subtle,
    padding: spacing.lg,
    paddingTop: spacing.xxl + spacing.lg,
  },
  eyebrow: {
    fontSize: 11,
    fontWeight: "700",
    letterSpacing: 1.5,
    color: colors.brand.accent,
  },
  title: {
    ...typography.display,
    color: colors.brand.primary,
    marginTop: spacing.sm,
  },
  subtitle: {
    ...typography.body,
    color: colors.text.secondary,
    marginTop: spacing.sm,
  },
  primaryButton: {
    backgroundColor: colors.brand.primary,
    borderRadius: radius.pill,
    paddingVertical: spacing.md,
    alignItems: "center",
    marginTop: spacing.xl,
  },
  primaryButtonText: { color: "#fff", fontWeight: "700", fontSize: 15 },
  dividerRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
    marginVertical: spacing.lg,
  },
  divider: { flex: 1, height: 1, backgroundColor: colors.surface.border },
  dividerText: { ...typography.caption, color: colors.text.secondary },
  label: { ...typography.caption, color: colors.text.secondary, marginBottom: 4 },
  input: {
    backgroundColor: colors.surface.base,
    borderWidth: 1,
    borderColor: colors.surface.border,
    borderRadius: radius.md,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.md - 2,
    ...typography.body,
    color: colors.text.primary,
  },
  outlineButton: {
    borderWidth: 1,
    borderColor: colors.brand.primary,
    borderRadius: radius.pill,
    paddingVertical: spacing.md,
    alignItems: "center",
    marginTop: spacing.md,
  },
  outlineButtonText: { color: colors.brand.primary, fontWeight: "700", fontSize: 15 },
  sentCard: {
    backgroundColor: colors.surface.base,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.surface.border,
    padding: spacing.md,
  },
  sentTitle: { ...typography.heading, color: colors.brand.primary },
  link: {
    ...typography.body,
    color: colors.brand.primary,
    fontWeight: "700",
    marginTop: spacing.md,
  },
});
