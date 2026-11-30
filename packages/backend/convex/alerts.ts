import { v } from "convex/values";

import { mutation, query } from "./_generated/server";
import { getCurrentUser, requireUser } from "./lib/authz";

export const list = query({
  args: {},
  handler: async (ctx) => {
    return await ctx.db.query("cities").collect();
  },
});

export const byName = query({
  args: { name: v.string() },
  handler: async (ctx, { name }) => {
    return await ctx.db
      .query("cities")
      .withIndex("by_name", (q) => q.eq("name", name))
      .unique();
  },
});

/**
 * The user's notification area. Kept separate from push delivery so the inbox
 * works even when the app has no push permission.
 */
export const inbox = query({
  args: { limit: v.optional(v.number()) },
  handler: async (ctx, { limit }) => {
    const user = await getCurrentUser(ctx);
    if (user === null) return [];

    return await ctx.db
      .query("notifications")
      .withIndex("by_user", (q) => q.eq("userId", user._id))
      .order("desc")
      .take(Math.min(limit ?? 30, 100));
  },
});

export const unreadCount = query({
  args: {},
  handler: async (ctx) => {
    const user = await getCurrentUser(ctx);
    if (user === null) return 0;

    const rows = await ctx.db
      .query("notifications")
      .withIndex("by_user", (q) => q.eq("userId", user._id))
      .collect();

    return rows.filter((row) => row.readAt === undefined).length;
  },
});

export const markAllRead = mutation({
  args: {},
  handler: async (ctx) => {
    const user = await requireUser(ctx);
    const rows = await ctx.db
      .query("notifications")
      .withIndex("by_user", (q) => q.eq("userId", user._id))
      .collect();

    const unread = rows.filter((row) => row.readAt === undefined);
    await Promise.all(unread.map((row) => ctx.db.patch(row._id, { readAt: Date.now() })));
    return unread.length;
  },
});

export const registerPushToken = mutation({
  args: {
    token: v.string(),
    platform: v.union(v.literal("ios"), v.literal("android")),
  },
  handler: async (ctx, args) => {
    const user = await requireUser(ctx);

    const existing = await ctx.db
      .query("pushTokens")
      .withIndex("by_token", (q) => q.eq("token", args.token))
      .unique();

    if (existing !== null) {
      await ctx.db.patch(existing._id, {
        userId: user._id,
        platform: args.platform,
        lastSeenAt: Date.now(),
      });
      return existing._id;
    }

    return await ctx.db.insert("pushTokens", {
      userId: user._id,
      token: args.token,
      platform: args.platform,
      lastSeenAt: Date.now(),
    });
  },
});

export const myAlertSubscription = query({
  args: {},
  handler: async (ctx) => {
    const user = await getCurrentUser(ctx);
    if (user === null) return null;

    return await ctx.db
      .query("alertSubscriptions")
      .withIndex("by_user", (q) => q.eq("userId", user._id))
      .first();
  },
});

export const setAlertSubscription = mutation({
  args: {
    center: v.object({ lat: v.number(), lng: v.number() }),
    radiusKm: v.number(),
    minUrgency: v.union(
      v.literal("critical"),
      v.literal("high"),
      v.literal("medium"),
      v.literal("low"),
    ),
    push: v.boolean(),
    email: v.boolean(),
  },
  handler: async (ctx, args) => {
    const user = await requireUser(ctx);

    const existing = await ctx.db
      .query("alertSubscriptions")
      .withIndex("by_user", (q) => q.eq("userId", user._id))
      .first();

    const payload = {
      center: args.center,
      radiusKm: Math.min(Math.max(args.radiusKm, 1), 50),
      minUrgency: args.minUrgency,
      channels: { push: args.push, email: args.email },
      active: true,
    };

    if (existing !== null) {
      await ctx.db.patch(existing._id, payload);
      return existing._id;
    }

    return await ctx.db.insert("alertSubscriptions", { userId: user._id, ...payload });
  },
});
