import { setupConvexAuth } from "@convex-dev/auth/server";
import { setupEmailMagicLink } from "@convex-dev/auth/methods/email-magic-link/server";
import { setupGoogle } from "@convex-dev/auth/methods/google/server";

import { components, internal } from "./_generated/api";
import { env } from "./_generated/server";

const SITE_URL = env.SITE_URL ?? "http://localhost:3000";

/**
 * The origin the mobile app returns to after OAuth. Convex Auth rejects custom
 * URL schemes, so the app uses an https universal link instead. This must match
 * `EXPO_PUBLIC_WEB_URL` in apps/native, otherwise the start call is refused.
 */
const APP_WEB_URL = env.APP_WEB_URL ?? SITE_URL;

const allowedRedirectOrigins = Array.from(
  new Set([SITE_URL, APP_WEB_URL, "http://localhost:3000"]),
);

const auth = setupConvexAuth({ component: components.auth });

export const { signOut, refreshSession, isAuthenticated } = auth;

export const { startSignInWithGoogle, completeSignInWithGoogle } = setupGoogle(auth, {
  component: components.authGoogle,
  allowedRedirectOrigins,
}).attachUserCallbacks({
  createUser: internal.users.createUserFromGoogle,
});

export const { sendEmailMagicLink, signInWithEmailMagicLink } = setupEmailMagicLink(auth, {
  component: components.authEmail,
  emailSender: {
    kind: "resend",
    sendEmail: components.resend.lib.sendEmail,
    apiKey: env.RESEND_API_KEY,
    from: `${env.SENDER_NAME ?? "Karuna"} <${env.SENDER_EMAIL}>`,
  },
  url: `${SITE_URL}/auth/verify`,
}).attachUserCallbacks({
  createUser: internal.users.createUserFromEmail,
});
