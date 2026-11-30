import { v } from "convex/values";

import { mutation, query } from "./_generated/server";
import { requireUser } from "./lib/authz";
import { rateLimiter } from "./lib/rateLimits";

const species = v.union(
  v.literal("dog"),
  v.literal("cat"),
  v.literal("cow"),
  v.literal("bird"),
  v.literal("other"),
);

export const generateUploadUrl = mutation({
  args: {},
  handler: async (ctx) => {
    await requireUser(ctx);
    return await ctx.storage.generateUploadUrl();
  },
});

/** Resolves a stored photo id to a served URL. Storage ids are unguessable. */
export const photoUrl = query({
  args: { storageId: v.id("_storage") },
  handler: async (ctx, { storageId }) => {
    return await ctx.storage.getUrl(storageId);
  },
});

export const publishedTips = query({
  args: { species: v.optional(species), locale: v.optional(v.string()) },
  handler: async (ctx, args) => {
    const tips = await ctx.db.query("tips").collect();
    return tips.filter(
      (tip) =>
        tip.publishedAt !== undefined &&
        (args.species === undefined || tip.species === args.species) &&
        (args.locale === undefined || tip.locale === args.locale),
    );
  },
});

export const tipBySlug = query({
  args: { slug: v.string() },
  handler: async (ctx, { slug }) => {
    return await ctx.db
      .query("tips")
      .withIndex("by_slug", (q) => q.eq("slug", slug))
      .unique();
  },
});

export const createPost = mutation({
  args: {
    kind: v.union(
      v.literal("update"),
      v.literal("story"),
      v.literal("alert"),
      v.literal("thanks"),
    ),
    body: v.string(),
    photoIds: v.optional(v.array(v.id("_storage"))),
    caseId: v.optional(v.id("cases")),
    animalId: v.optional(v.id("animals")),
    cityId: v.optional(v.id("cities")),
  },
  handler: async (ctx, args) => {
    const user = await requireUser(ctx);

    const { ok } = await rateLimiter.limit(ctx, "postCreate", { key: user._id });
    if (!ok) {
      throw new Error("You have posted a lot recently. Please wait before posting again.");
    }

    return await ctx.db.insert("posts", {
      authorId: user._id,
      kind: args.kind,
      body: args.body.trim().slice(0, 5000),
      photoIds: args.photoIds,
      caseId: args.caseId,
      animalId: args.animalId,
      cityId: args.cityId,
      visibility: "public",
    });
  },
});

export const feed = query({
  args: { limit: v.optional(v.number()) },
  handler: async (ctx, { limit }) => {
    const posts = await ctx.db.query("posts").order("desc").take(Math.min(limit ?? 30, 100));

    return await Promise.all(
      posts.map(async (post) => {
        const author = await ctx.db.get(post.authorId);
        return {
          ...post,
          author: { _id: author?._id, name: author?.name, handle: author?.handle, image: author?.image },
        };
      }),
    );
  },
});
