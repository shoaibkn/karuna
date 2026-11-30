import { useSignInWithGoogle } from "@convex-dev/auth/methods/google/react";
import { useRouter, useLocalSearchParams } from "expo-router";
import { useEffect, useRef, useState } from "react";
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from "react-native";

import { api } from "@/convex/_generated/api";
import { colors, radius, spacing, typography } from "@karuna/ui";

/**
 * Fallback landing route for `karuna://auth/callback?code=…`.
 *
 * The primary path completes the flow inside `runMobileOAuth`, where the
 * in-app browser hands the callback URL straight back. This route catches the
 * case where the browser did not close by itself (Android without verified
 * App Links) and the web callback page sent the user back through the app
 * scheme.
 */
export default function AuthCallbackScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{ code?: string; error?: string }>();
  const { signIn } = useSignInWithGoogle(api.auth);

  const code = typeof params.code === "string" && params.code.length > 0 ? params.code : null;
  const hasErrorParam = params.error !== undefined;

  // Derived up front so the effect only ever sets state from an async result.
  const [state, setState] = useState<"working" | "done" | "failed">(
    hasErrorParam || code === null ? "failed" : "working",
  );
  const handled = useRef(false);

  useEffect(() => {
    if (handled.current || code === null || hasErrorParam) return;
    handled.current = true;

    (async () => {
      const result = await signIn({ code });
      setState(result.status === "complete" ? "done" : "failed");
    })();
  }, [code, hasErrorParam, signIn]);

  useEffect(() => {
    if (state === "done") {
      const timer = setTimeout(() => router.replace("/"), 600);
      return () => clearTimeout(timer);
    }
    return undefined;
  }, [state, router]);

  return (
    <View style={styles.screen}>
      {state === "working" && <ActivityIndicator color={colors.brand.primary} />}
      <Text style={styles.title}>
        {state === "working"
          ? "Finishing sign-in…"
          : state === "done"
            ? "You are signed in"
            : "Could not finish sign-in"}
      </Text>
      {state === "failed" && (
        <>
          <Text style={styles.body}>
            The sign-in link is no longer valid. Request a new one and try again.
          </Text>
          <Pressable style={styles.button} onPress={() => router.replace("/signin")}>
            <Text style={styles.buttonText}>Back to sign in</Text>
          </Pressable>
        </>
      )}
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
  body: {
    ...typography.body,
    color: colors.text.secondary,
    textAlign: "center",
  },
  button: {
    backgroundColor: colors.brand.primary,
    borderRadius: radius.pill,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
  },
  buttonText: { color: "#fff", fontWeight: "700" },
});
