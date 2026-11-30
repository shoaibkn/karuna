import type { OauthStartResult } from "@convex-dev/auth/methods/oauth/react";
import * as WebBrowser from "expo-web-browser";

/**
 * The https origin the OAuth flow returns to. Convex Auth refuses custom
 * schemes for `redirectTo`, so this must be a real https domain registered for
 * universal links (iOS) and App Links (Android). Both are configured from
 * `EXPO_PUBLIC_WEB_URL` in app.json, so the value here and the native config
 * can never drift.
 */
export const WEB_URL = process.env.EXPO_PUBLIC_WEB_URL ?? "https://karuna.app";

export const OAUTH_CALLBACK_PATH = "/auth/callback";
export const OAUTH_CALLBACK_URL = `${WEB_URL}${OAUTH_CALLBACK_PATH}`;

export function extractOAuthCode(url: string): string | null {
  try {
    return new URL(url).searchParams.get("code");
  } catch {
    return null;
  }
}

export type MobileOAuthResult =
  | { status: "complete" }
  | { status: "cancelled" }
  | { status: "error"; message: string };

/**
 * Run a Convex Auth OAuth flow on a device.
 *
 * Convex Auth detects React Native and hands back a redirect URL instead of
 * navigating. The URL opens in an in-app browser; when the browser reaches the
 * https callback, `openAuthSessionAsync` closes it and returns the URL, whose
 * `code` is exchanged for a session.
 */
export async function runMobileOAuth(
  start: () => Promise<OauthStartResult>,
  complete: (args: { code: string }) => Promise<{ status: "complete" } | { status: "error"; userError: unknown }>,
): Promise<MobileOAuthResult> {
  const started = await start();

  if (started.status === "error") {
    return {
      status: "error",
      message:
        started.userError.cause instanceof Error
          ? started.userError.cause.message
          : "Could not start Google sign-in.",
    };
  }

  const browser = await WebBrowser.openAuthSessionAsync(
    started.redirect.toString(),
    OAUTH_CALLBACK_URL,
  );

  if (browser.type !== "success") {
    return { status: "cancelled" };
  }

  const code = extractOAuthCode(browser.url);
  if (code === null) {
    return { status: "error", message: "Google did not return a sign-in code." };
  }

  const completed = await complete({ code });
  if (completed.status === "complete") {
    return { status: "complete" };
  }

  return { status: "error", message: "Could not complete sign-in. Please try again." };
}
