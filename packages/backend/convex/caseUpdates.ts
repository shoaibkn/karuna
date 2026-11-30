import { ConvexError, v } from "convex/values";

import { mutation, query } from "./_generated/server";
import { getCurrentUser, requireUser } from "./lib/authz";
import { rateLimiter } from "./lib/rateLimits";

export const add = mutation({
  args: {
    caseId: v.id("cases"),
    kind: v.union(
      v.literal("note"),
      v.literal("photo"),
      v.literal("vet_visit"),
      v.literal("expense"),
      v.literal("release"),
      v.literal("adoption"),
    ),
    body: v.optional(v.string()),
    photoIds: v.optional(v.array(v.id("_storage"))),
  },
  handler: async (ctx, args) => {
    const user = await requireUser(ctx);
    const caseDoc = await ctx.db.get(args.caseId);
    if (caseDoc === null) {
      throw new ConvexError({ code: "NOT_FOUND", message: "Case not found." });
    }

    const { ok } = await rateLimiter.limit(ctx, "caseUpdate", { key: user._id });
    if (!ok) {
      throw new ConvexError({ code: "RATE_LIMITED", message: "Too many updates. Slow down." });
    }

    const hasBody = (args.body ?? "").trim().length > 0;
    const hasPhotos = (args.photoIds ?? []).length > 0;
    if (!hasBody && !hasPhotos) {
      throw new ConvexError({ code: "INVALID", message: "Add a note or a photo." });
    }

    return await ctx.db.insert("caseUpdates", {
      caseId: args.caseId,
      authorId: user._id,
      kind: args.kind,
      body: hasBody ? args.body!.trim().slice(0, 2000) : undefined,
      photoIds: hasPhotos ? args.photoIds : undefined,
    });
  },
});

export const listForCase = query({
  args: { caseId: v.id("cases"), limit: v.optional(v.number()) },
  handler: async (ctx, { caseId, limit }) => {
    const user = await getCurrentUser(ctx);

    const updates = await ctx.db
      .query("caseUpdates")
      .withIndex("by_case", (q) => q.eq("caseId", caseId))
      .order("desc")
      .take(Math.min(limit ?? 50, 100));

    return await Promise.all(
      updates.map(async (update) => {
        const author = await ctx.db.get(update.authorId);
        const isSelf = user !== null && update.authorId === user._id;
        return {
          ...update,
          author: isSelf
            ? { _id: author?._id, name: author?.name, handle: author?.handle }
            : { _id: author?._id, name: author?.name, handle: author?.handle },
        };
      }),
    );
  },
});
