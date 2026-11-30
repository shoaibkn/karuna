import type { MutationCtx } from "../_generated/server";
import type { Id } from "../_generated/dataModel";

const MAX_HANDLE_LENGTH = 24;

export function emailToHandle(seed: string): string {
  const base = seed
    .toLowerCase()
    .split("@")[0]!
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, MAX_HANDLE_LENGTH);

  return base.length >= 3 ? base : `karuna-${Math.random().toString(36).slice(2, 8)}`;
}

export async function isHandleAvailable(
  ctx: MutationCtx,
  handle: string,
  excludeUserId: Id<"users"> | null,
): Promise<boolean> {
  const existing = await ctx.db
    .query("users")
    .withIndex("by_handle", (q) => q.eq("handle", handle))
    .first();

  return existing === null || existing._id === excludeUserId;
}

export async function uniqueHandle(
  ctx: MutationCtx,
  seed: string,
  excludeUserId: Id<"users"> | null,
): Promise<string> {
  const base = emailToHandle(seed);

  if (await isHandleAvailable(ctx, base, excludeUserId)) return base;

  for (let suffix = 2; suffix < 100; suffix++) {
    const candidate = `${base.slice(0, MAX_HANDLE_LENGTH - 3)}-${suffix}`;
    if (await isHandleAvailable(ctx, candidate, excludeUserId)) return candidate;
  }

  return `${base.slice(0, MAX_HANDLE_LENGTH - 7)}-${Math.random().toString(36).slice(2, 7)}`;
}
