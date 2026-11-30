import { v } from "convex/values";
import { ConvexError } from "convex/values";

import { mutation, query } from "./_generated/server";
import { canSeeExactLocation, getCurrentUser, requireUser } from "./lib/authz";
import { rateLimiter } from "./lib/rateLimits";
import { indexCase, reindexCase, toPublicCase } from "./lib/caseIndex";
import { fuzzGeo } from "@karuna/shared";

const geoPoint = v.object({ lat: v.number(), lng: v.number() });

const species = v.union(
  v.literal("dog"),
  v.literal("cat"),
  v.literal("cow"),
  v.literal("bird"),
  v.literal("other"),
);

const urgency = v.union(
  v.literal("critical"),
  v.literal("high"),
  v.literal("medium"),
  v.literal("low"),
);

const caseStatus = v.union(
  v.literal("open"),
  v.literal("assigned"),
  v.literal("in_progress"),
  v.literal("rescued"),
  v.literal("closed_unresolved"),
  v.literal("closed_duplicate"),
);

export const create = mutation({
  args: {
    title: v.string(),
    description: v.string(),
    species,
    condition: v.union(
      v.literal("injured"),
      v.literal("sick"),
      v.literal("starving"),
      v.literal("abandoned"),
      v.literal("trapped"),
      v.literal("abuse"),
    ),
    urgency,
    photoIds: v.array(v.id("_storage")),
    geo: geoPoint,
    address: v.string(),
    cityId: v.optional(v.id("cities")),
    landmark: v.optional(v.string()),
    anonymous: v.boolean(),
  },
  handler: async (ctx, args) => {
    const user = await requireUser(ctx);

    const { ok, retryAfter } = await rateLimiter.limit(ctx, "caseReport", { key: user._id });
    if (!ok) {
      throw new ConvexError({
        code: "RATE_LIMITED",
        message: `Too many reports. Try again in ${Math.ceil((retryAfter ?? 0) / 60000)} minutes.`,
      });
    }

    if (args.photoIds.length === 0) {
      throw new ConvexError({ code: "INVALID", message: "At least one photo is required." });
    }
    if (args.photoIds.length > 6) {
      throw new ConvexError({ code: "INVALID", message: "Up to 6 photos are allowed." });
    }
    if (args.geo.lat < -90 || args.geo.lat > 90 || args.geo.lng < -180 || args.geo.lng > 180) {
      throw new ConvexError({ code: "INVALID", message: "Invalid coordinates." });
    }

    const caseId = await ctx.db.insert("cases", {
      title: args.title.trim().slice(0, 120),
      description: args.description.trim().slice(0, 2000),
      species: args.species,
      condition: args.condition,
      urgency: args.urgency,
      photoIds: args.photoIds,
      geo: args.geo,
      geoFuzzed: fuzzGeo(args.geo),
      address: args.address.trim().slice(0, 240),
      cityId: args.cityId,
      landmark: args.landmark?.trim().slice(0, 160),
      reporterId: user._id,
      anonymous: args.anonymous,
      status: "open",
    });

    const created = await ctx.db.get(caseId);
    if (created !== null) await indexCase(ctx, created);

    return caseId;
  },
});

export const getById = query({
  args: { caseId: v.id("cases") },
  handler: async (ctx, { caseId }) => {
    const caseDoc = await ctx.db.get(caseId);
    if (caseDoc === null) return null;

    const user = await getCurrentUser(ctx);
    const exact = await canSeeExactLocation(ctx, caseDoc, user);
    const reporter = await ctx.db.get(caseDoc.reporterId);

    return {
      ...toPublicCase(caseDoc, exact),
      reporter: caseDoc.anonymous && !exact ? null : reporter,
      commitments: await ctx.db
        .query("caseCommitments")
        .withIndex("by_case", (q) => q.eq("caseId", caseId))
        .collect(),
      updates: await ctx.db
        .query("caseUpdates")
        .withIndex("by_case", (q) => q.eq("caseId", caseId))
        .order("desc")
        .take(50),
      assignedOrg: caseDoc.assignedOrgId ? await ctx.db.get(caseDoc.assignedOrgId) : null,
    };
  },
});

/**
 * Bounding-box query for the web map. Results are capped so a city-wide
 * viewport cannot pull the whole table.
 */
export const inViewport = query({
  args: {
    ne: geoPoint,
    sw: geoPoint,
    status: v.optional(caseStatus),
    urgency: v.optional(urgency),
    species: v.optional(species),
    limit: v.optional(v.number()),
  },
  handler: async (ctx, args) => {
    const limit = Math.min(args.limit ?? 200, 300);
    const user = await getCurrentUser(ctx);

    const rows = await ctx.db
      .query("cases")
      .withIndex("by_status_and_urgency", (q) =>
        args.status ? q.eq("status", args.status) : q,
      )
      .collect();

    const inBox = rows.filter(
      (c) =>
        c.geo.lat <= args.ne.lat &&
        c.geo.lat >= args.sw.lat &&
        c.geo.lng <= args.ne.lng &&
        c.geo.lng >= args.sw.lng &&
        (args.urgency === undefined || c.urgency === args.urgency) &&
        (args.species === undefined || c.species === args.species),
    );

    const truncated = inBox.length > limit;

    const visible = await Promise.all(
      inBox.slice(0, limit).map(async (c) => {
        const exact = await canSeeExactLocation(ctx, c, user);
        return toPublicCase(c, exact);
      }),
    );

    return { cases: visible, truncated };
  },
});

/** "Near me" list, ordered by creation time. Distance is computed client-side. */
export const nearby = query({
  args: {
    center: geoPoint,
    radiusKm: v.number(),
    status: v.optional(caseStatus),
    urgency: v.optional(urgency),
    species: v.optional(species),
    limit: v.optional(v.number()),
  },
  handler: async (ctx, args) => {
    const limit = Math.min(args.limit ?? 50, 100);
    const user = await getCurrentUser(ctx);

    const latDelta = args.radiusKm / 110.574;
    const lngDelta =
      args.radiusKm / (110.574 * Math.cos((args.center.lat * Math.PI) / 180) || 1);

    const rows = await ctx.db.query("cases").withIndex("by_status_and_urgency").collect();

    const filtered = rows.filter(
      (c) =>
        Math.abs(c.geo.lat - args.center.lat) <= latDelta &&
        Math.abs(c.geo.lng - args.center.lng) <= lngDelta &&
        (args.status === undefined || c.status === args.status) &&
        (args.urgency === undefined || c.urgency === args.urgency) &&
        (args.species === undefined || c.species === args.species),
    );

    return await Promise.all(
      filtered.slice(0, limit).map(async (c) => {
        const exact = await canSeeExactLocation(ctx, c, user);
        return toPublicCase(c, exact);
      }),
    );
  },
});

export const mine = query({
  args: {},
  handler: async (ctx) => {
    const user = await getCurrentUser(ctx);
    if (user === null) return [];
    return await ctx.db
      .query("cases")
      .withIndex("by_reporter", (q) => q.eq("reporterId", user._id))
      .order("desc")
      .collect();
  },
});

export const assignToOrg = mutation({
  args: { caseId: v.id("cases"), orgId: v.id("organizations") },
  handler: async (ctx, args) => {
    const user = await requireUser(ctx);
    const caseDoc = await ctx.db.get(args.caseId);
    if (caseDoc === null) {
      throw new ConvexError({ code: "NOT_FOUND", message: "Case not found." });
    }

    const membership = await ctx.db
      .query("orgMembers")
      .withIndex("by_org_and_user", (q) =>
        q.eq("orgId", args.orgId).eq("userId", user._id),
      )
      .unique();

    const isStaff = user.role === "moderator" || user.role === "admin";
    const canAssign =
      isStaff ||
      (membership !== null &&
        membership.status === "active" &&
        (membership.role === "owner" ||
          membership.role === "admin" ||
          membership.role === "responder"));

    if (!canAssign) {
      throw new ConvexError({ code: "FORBIDDEN", message: "You cannot assign this case." });
    }

    await ctx.db.patch(args.caseId, {
      assignedOrgId: args.orgId,
      assignedUserId: user._id,
      status: "assigned",
    });

    await ctx.db.insert("caseUpdates", {
      caseId: args.caseId,
      authorId: user._id,
      kind: "status_change",
      statusFrom: caseDoc.status,
      statusTo: "assigned",
      body: "Assigned to an organization.",
    });

    const updated = await ctx.db.get(args.caseId);
    if (updated !== null) await reindexCase(ctx, updated);
  },
});

export const setStatus = mutation({
  args: {
    caseId: v.id("cases"),
    status: caseStatus,
    note: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const user = await requireUser(ctx);
    const caseDoc = await ctx.db.get(args.caseId);
    if (caseDoc === null) {
      throw new ConvexError({ code: "NOT_FOUND", message: "Case not found." });
    }

    const isReporter = caseDoc.reporterId === user._id;
    const isAssignee = caseDoc.assignedUserId === user._id;
    const isStaff = user.role === "moderator" || user.role === "admin";

    let isOrgResponder = false;
    if (caseDoc.assignedOrgId !== undefined) {
      const membership = await ctx.db
        .query("orgMembers")
        .withIndex("by_org_and_user", (q) =>
          q.eq("orgId", caseDoc.assignedOrgId!).eq("userId", user._id),
        )
        .unique();
      isOrgResponder =
        membership !== null &&
        membership.status === "active" &&
        membership.role !== "member";
    }

    if (!isReporter && !isAssignee && !isStaff && !isOrgResponder) {
      throw new ConvexError({ code: "FORBIDDEN", message: "You cannot update this case." });
    }

    const terminal = ["rescued", "closed_unresolved", "closed_duplicate"].includes(args.status);

    await ctx.db.patch(args.caseId, {
      status: args.status,
      resolvedAt: terminal ? Date.now() : undefined,
    });

    await ctx.db.insert("caseUpdates", {
      caseId: args.caseId,
      authorId: user._id,
      kind: "status_change",
      statusFrom: caseDoc.status,
      statusTo: args.status,
      body: args.note?.trim().slice(0, 1000),
    });

    const updated = await ctx.db.get(args.caseId);
    if (updated !== null) await reindexCase(ctx, updated);
  },
});
