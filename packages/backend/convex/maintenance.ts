import { internalMutation } from "./_generated/server";
import { reindexCase } from "./lib/caseIndex";

const FOURTEEN_DAYS_MS = 14 * 24 * 60 * 60 * 1000;

export const closeStaleCases = internalMutation({
  args: {},
  handler: async (ctx) => {
    const cutoff = Date.now() - FOURTEEN_DAYS_MS;

    const openCases = await ctx.db
      .query("cases")
      .withIndex("by_status_and_urgency")
      .collect();

    const stale = openCases.filter(
      (c) => c.status === "open" && c._creationTime < cutoff,
    );

    for (const staleCase of stale) {
      await ctx.db.patch(staleCase._id, {
        status: "closed_unresolved",
        resolvedAt: Date.now(),
      });
      const updated = await ctx.db.get(staleCase._id);
      if (updated !== null) await reindexCase(ctx, updated);
    }

    return stale.length;
  },
});
