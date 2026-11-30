import { defineApp } from "convex/server";
import { v } from "convex/values";

import aggregate from "@convex-dev/aggregate/convex.config.js";
import auth from "@convex-dev/auth/convex.config.js";
import authEmail from "@convex-dev/auth/components/email/convex.config.js";
import authGoogle from "@convex-dev/auth/components/google/convex.config.js";
import expoPushNotifications from "@convex-dev/expo-push-notifications/convex.config.js";
import geospatial from "@convex-dev/geospatial/convex.config.js";
import rateLimiter from "@convex-dev/rate-limiter/convex.config.js";
import resend from "@convex-dev/resend/convex.config.js";

const app = defineApp({
  env: {
    AUTH_GOOGLE_CLIENT_ID: v.string(),
    AUTH_GOOGLE_CLIENT_SECRET: v.string(),
    RESEND_API_KEY: v.string(),
    SENDER_EMAIL: v.string(),
    SENDER_NAME: v.optional(v.string()),
    SITE_URL: v.optional(v.string()),
    APP_WEB_URL: v.optional(v.string()),
  },
});

app.use(auth);
app.use(authEmail);

app.use(authGoogle, {
  httpPrefix: "/oauth/google",
  env: {
    CLIENT_ID: app.env.AUTH_GOOGLE_CLIENT_ID,
    CLIENT_SECRET: app.env.AUTH_GOOGLE_CLIENT_SECRET,
  },
});

app.use(resend);
app.use(geospatial);
app.use(expoPushNotifications);
app.use(rateLimiter);
app.use(aggregate, { name: "aggregateCases" });
app.use(aggregate, { name: "aggregateReactions" });

export default app;
