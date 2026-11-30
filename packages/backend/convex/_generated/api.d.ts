/* eslint-disable */
/**
 * Generated `api` utility.
 *
 * THIS CODE IS AUTOMATICALLY GENERATED.
 *
 * To regenerate, run `npx convex dev`.
 * @module
 */

import type * as alerts from "../alerts.js";
import type * as auth from "../auth.js";
import type * as caseCommitments from "../caseCommitments.js";
import type * as caseUpdates from "../caseUpdates.js";
import type * as cases from "../cases.js";
import type * as community from "../community.js";
import type * as crons from "../crons.js";
import type * as lib_authz from "../lib/authz.js";
import type * as lib_caseIndex from "../lib/caseIndex.js";
import type * as lib_handles from "../lib/handles.js";
import type * as lib_rateLimits from "../lib/rateLimits.js";
import type * as maintenance from "../maintenance.js";
import type * as moderation from "../moderation.js";
import type * as notifications from "../notifications.js";
import type * as organizations from "../organizations.js";
import type * as seed from "../seed.js";
import type * as users from "../users.js";

import type {
  ApiFromModules,
  FilterApi,
  FunctionReference,
} from "convex/server";

declare const fullApi: ApiFromModules<{
  alerts: typeof alerts;
  auth: typeof auth;
  caseCommitments: typeof caseCommitments;
  caseUpdates: typeof caseUpdates;
  cases: typeof cases;
  community: typeof community;
  crons: typeof crons;
  "lib/authz": typeof lib_authz;
  "lib/caseIndex": typeof lib_caseIndex;
  "lib/handles": typeof lib_handles;
  "lib/rateLimits": typeof lib_rateLimits;
  maintenance: typeof maintenance;
  moderation: typeof moderation;
  notifications: typeof notifications;
  organizations: typeof organizations;
  seed: typeof seed;
  users: typeof users;
}>;

/**
 * A utility for referencing Convex functions in your app's public API.
 *
 * Usage:
 * ```js
 * const myFunctionReference = api.myModule.myFunction;
 * ```
 */
export declare const api: FilterApi<
  typeof fullApi,
  FunctionReference<any, "public">
>;

/**
 * A utility for referencing Convex functions in your app's internal API.
 *
 * Usage:
 * ```js
 * const myFunctionReference = internal.myModule.myFunction;
 * ```
 */
export declare const internal: FilterApi<
  typeof fullApi,
  FunctionReference<any, "internal">
>;

export declare const components: {
  auth: import("@convex-dev/auth/_generated/component.js").ComponentApi<"auth">;
  authEmail: import("@convex-dev/auth/components/email/_generated/component.js").ComponentApi<"authEmail">;
  authGoogle: import("@convex-dev/auth/components/google/_generated/component.js").ComponentApi<"authGoogle">;
  resend: import("@convex-dev/resend/_generated/component.js").ComponentApi<"resend">;
  geospatial: import("@convex-dev/geospatial/_generated/component.js").ComponentApi<"geospatial">;
  pushNotifications: import("@convex-dev/expo-push-notifications/_generated/component.js").ComponentApi<"pushNotifications">;
  rateLimiter: import("@convex-dev/rate-limiter/_generated/component.js").ComponentApi<"rateLimiter">;
  aggregateCases: import("@convex-dev/aggregate/_generated/component.js").ComponentApi<"aggregateCases">;
  aggregateReactions: import("@convex-dev/aggregate/_generated/component.js").ComponentApi<"aggregateReactions">;
};
