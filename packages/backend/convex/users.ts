import { getAuthUserId } from "@convex-dev/auth/server";
import { v } from "convex/values";

import { internalMutation, mutation, query } from "./_generated/server";
import { vGoogleProfile } from "@convex-dev/auth/methods/google/server";
import { requireUser } from "./lib/authz";
import { uniqueHandle } from "./lib/handles";

export const createUserFromGoogle = internalMutation({
  args: {
    method: v.object({
      name: v.literal("google"),
      profile: vGoogleProfile,
    }),
  },
  returns: v.id("users"),
  handler: async (ctx, { method }) => {
    const { profile } = method;
    return await ctx.db.insert("users", {
      name: profile.name,
      email: profile.email,
      image: profile.picture,
      handle: await uniqueHandle(ctx, profile.email ?? profile.id, null),
      locale: "en",
      carePoints: 0,
      role: "member",
    });
  },
});

export const createUserFromEmail = internalMutation({
  args: {
    method: v.object({
      name: v.literal("emailMagicLink"),
      profile: v.object({}),
    }),
  },
  returns: v.id("users"),
  handler: async (ctx) => {
    return await ctx.db.insert("users", {
      locale: "en",
      carePoints: 0,
      role: "member",
    });
  },
});

export const me = query({
  args: {},
  handler: async (ctx) => {
    const userId = await getAuthUserId(ctx);
    if (userId === null) return null;
    return await ctx.db.get(userId);
  },
});

export const getById = query({
  args: { userId: v.id("users") },
  handler: async (ctx, { userId }) => {
    const user = await ctx.db.get(userId);
    if (user === null) return null;
    return {
      _id: user._id,
      name: user.name,
      handle: user.handle,
      image: user.image,
      bio: user.bio,
      carePoints: user.carePoints ?? 0,
    };
  },
});

export const updateProfile = mutation({
  args: {
    name: v.optional(v.string()),
    bio: v.optional(v.string()),
    locale: v.optional(v.union(v.literal("en"), v.literal("hi"))),
    homeCityId: v.optional(v.id("cities")),
  },
  handler: async (ctx, args) => {
    const user = await requireUser(ctx);

    const patch: {
      name?: string;
      bio?: string;
      locale?: "en" | "hi";
      homeCityId?: (typeof args)["homeCityId"];
    } = {};

    if (args.name !== undefined) patch.name = args.name.trim().slice(0, 80);
    if (args.bio !== undefined) patch.bio = args.bio.trim().slice(0, 280);
    if (args.locale !== undefined) patch.locale = args.locale;
    if (args.homeCityId !== undefined) patch.homeCityId = args.homeCityId;

    if (Object.keys(patch).length > 0) await ctx.db.patch(user._id, patch);
  },
});

export const completeOnboarding = mutation({
  args: {
    name: v.string(),
    locale: v.union(v.literal("en"), v.literal("hi")),
    homeCityId: v.optional(v.id("cities")),
  },
  handler: async (ctx, args) => {
    const user = await requireUser(ctx);
    const handle = user.handle ?? (await uniqueHandle(ctx, args.name, user._id));

    await ctx.db.patch(user._id, {
      name: args.name.trim().slice(0, 80),
      handle,
      locale: args.locale,
      homeCityId: args.homeCityId,
      onboardedAt: Date.now(),
    });
  },
});
