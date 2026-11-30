import { cronJobs } from "convex/server";

import { internal } from "./_generated/api";

const crons = cronJobs();

/**
 * Cases that stayed open for two weeks with nobody accepting help are marked
 * unresolved rather than silently rotting on the map.
 */
crons.daily(
  "close stale cases",
  { hourUTC: 3, minuteUTC: 30 },
  internal.maintenance.closeStaleCases,
);

export default crons;
