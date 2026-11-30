import { convexTest } from "convex-test";
import authTesting from "@convex-dev/auth/test";
import { register as registerRateLimiter } from "@convex-dev/rate-limiter/test";

import schema from "./schema";
import type { Id } from "./_generated/dataModel";

const modules = import.meta.glob("./**/*.ts");

type TokenBundle = { accessToken: string };

type AuthComponentApi = {
  public: {
    _internal_dangerous_signIn: (ctx: never, args: never) => Promise<TokenBundle>;
  };
};

/**
 * Test harness with the auth component mounted. Registering the component
 * ourselves keeps its API handle, which is how a test creates a real session
 * rather than faking an identity token.
 */
export function convexTestWithAuth() {
  const t = convexTest(schema, modules);
  const authComponent = t.registerComponent<AuthComponentApi>(
    "auth",
    authTesting.schema,
    authTesting.modules,
  );
  registerRateLimiter(t, "rateLimiter");
  return { t, authComponent };
}

const TEST_TTL = {
  accessTokenTtlSeconds: 3600,
  refreshInactivityTimeoutSeconds: 86_400,
  sessionMaxLifetimeSeconds: 604_800,
};

export { convexTest, modules };

/**
 * Sign in as an existing app user and return the identity `getAuthUserId`
 * resolves. The subject of the access token is the session id, which is what
 * the app's auth helper looks up.
 */
export async function signInAs(
  t: ReturnType<typeof convexTest>,
  authComponent: AuthComponentApi,
  userId: Id<"users">,
): Promise<{ subject: string }> {
  const tokens = await t.run(
    async (ctx) =>
      await (ctx.runMutation as unknown as (
        fn: AuthComponentApi["public"]["_internal_dangerous_signIn"],
        args: unknown,
      ) => Promise<TokenBundle>)(authComponent.public._internal_dangerous_signIn, {
        claims: { method: "emailMagicLink", profile: {} },
        componentPath: "authEmail",
        userId: userId as string,
        ...TEST_TTL,
      }),
  );

  const { decodeJwt } = await import("jose");
  const { sub } = decodeJwt(tokens.accessToken);
  if (typeof sub !== "string") throw new Error("Access token has no subject.");
  return { subject: sub };
}
