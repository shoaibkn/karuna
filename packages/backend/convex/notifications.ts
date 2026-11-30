import type { MutationCtx } from "./_generated/server";
import type { Id } from "./_generated/dataModel";

type NotificationInput = {
  userId: Id<"users">;
  kind: string;
  title: string;
  body: string;
  link?: string;
};

/**
 * Writes the in-app notification row. Push delivery is wired separately once
 * the Expo push component is configured with real project credentials; keeping
 * the row write here means nothing is lost if a push fails.
 */
export async function enqueueUserNotification(
  ctx: MutationCtx,
  input: NotificationInput,
): Promise<Id<"notifications">> {
  return await ctx.db.insert("notifications", {
    userId: input.userId,
    kind: input.kind,
    title: input.title,
    body: input.body,
    link: input.link,
  });
}
